// The director's trail is optional. Each decision can be revisited without
// destroying inventory or committing the next career to the same strategy.
import { btn, icon } from './ui.js'
const leads = [
  [
    'The last receipt',
    'Margaret found a lunch receipt for a bowl of soup and fourteen years of service. The till is still running.',
    [
      'Trace the carbon copy',
      '25% more draft capacity.',
      'The carbon copy is older than the restaurant.',
    ],
    [
      'Interview the cashier',
      '25% more history capacity.',
      'She remembers him paying with a Tuesday.',
    ],
  ],
  [
    'A table by the window',
    'The window overlooks every office in the Bureau. Someone has written HELP on the glass, followed by YOURSELF TO BREAD.',
    [
      'Send a clerk',
      '25% more tomorrow capacity.',
      'The bread basket contains the municipal office key.',
    ],
    ['Keep watch from the desk', '25% faster desk returns.', 'At noon, the key turns by itself.'],
  ],
  [
    'The lunch hour',
    'The owner will return the director as soon as we replace his lunch hour. Payroll can recover it from the night shift or the contract office.',
    [
      'Audit nights',
      '50% more Lost Time while away.',
      'A night porter kept the missing hour in a thermos.',
    ],
    [
      'Audit contracts',
      'Double contract speed.',
      'Flight 404 landed an hour early. Nobody noticed.',
    ],
  ],
  [
    'Table service',
    'The glove has located a door behind the kitchen. It opens only when the office is properly staffed. Personnel has submitted two definitions of “properly.”',
    [
      'Equal representation',
      '40% more press capacity with staff levels within one.',
      'The door accepts a petition signed by all three desks.',
    ],
    [
      'Special committee',
      '30% more press capacity with seven or more clerks at a single stage.',
      'The door is outvoted, seven to one.',
    ],
  ],
]
export const trail = (t) => t.trail ?? [0, 0, 0, 0]
export const available = (t) => Math.min(4, Math.floor(t.published / 8))
export function valid(t) {
  const a = trail(t)
  return (
    Array.isArray(a) &&
    a.length === 4 &&
    a.every((v, i) => v === 0 || (i < available(t) && [1, 2].includes(v)))
  )
}
export const choice = (s, i) => (s.seals ? s.service.future.trail?.[i] || 0 : 0)
export function choose(s, i, v) {
  const t = s.service.future
  if (!s.seals || !(i >= 0 && i < available(t)) || !Number.isInteger(i) || ![1, 2].includes(v))
    return false
  t.trail = trail(t)
  t.trail[i] = v
  return true
}
export function factor(s, staff, i) {
  const a = choice(s, 0),
    k = choice(s, 3)
  const staffed =
    k === 1 ? Math.max(...staff) - Math.min(...staff) <= 1 : k === 2 && Math.max(...staff) >= 7
  const specialist = i === 2 ? choice(s, 1) === 1 : a === i + 1
  return (specialist ? 1.25 : 1) * (staffed ? (k === 1 ? 1.4 : 1.3) : 1)
}
export function link(t) {
  const n = available(t)
  if (!n) return ''
  const left = n - trail(t).filter(Boolean).length
  return btn(
    'office-trail',
    icon('file-search', 17) +
      ' Missing director · ' +
      (left ? left + ' open' : t.published >= 48 ? 'Epilogue' : 'Review'),
    'wide sub',
  )
}
export function show(s, dialog, current) {
  const t = s.service.future,
    a = trail(t),
    n = available(t)
  if (!n) return
  const i =
    current >= 0 && current < n ? current : Math.min(n - 1, a.indexOf(0) < 0 ? 3 : a.indexOf(0))
  const [title, text, ...paths] = leads[i]
  const ending = t.published >= 48 && a.every(Boolean)
  dialog(
    'The missing director',
    `<div class="inkset">${a.map((v, j) => btn('office-trail-' + j, j + 1 + (v ? ' ✓' : ''), i === j ? 'primary' : 'sub', j >= n ? 'disabled' : '')).join('')}</div>` +
      `<div class="fileblock"><h3>${title}</h3><p>${text}</p>${paths.map(([name, benefit], k) => btn('office-lead-' + i + '-' + (k + 1), '<span>' + name + '<small>' + benefit + '</small></span>' + (a[i] === k + 1 ? icon('check') : ''), 'wide sub spread', 'aria-pressed="' + (a[i] === k + 1) + '"')).join('')}</div>` +
      (a[i] ? '<p class="filenote">' + paths[a[i] - 1][2] + '</p>' : '') +
      (ending
        ? `<div class="fileblock chosen"><small>Case closed · ${a[3] === 1 ? 'Lunch for everyone' : 'Executive lunch'}</small><p>${a[0] === 1 ? 'The carbon copy turns out to be the original menu.' : 'The cashier finally gives him his change. It is Wednesday.'} ${a[1] === 1 ? 'A clerk unlocks the kitchen.' : 'We open the kitchen from the other side.'} ${a[2] === 1 ? 'The thermos whistles.' : 'The arrivals board chimes.'}</p><p>${a[3] === 1 ? 'The director hands us the ladle. There is enough for everyone. Margaret books it as a staff meeting.' : 'The committee appoints the glove director. Its first official act is to grant its predecessor the rest of the afternoon off.'}</p></div>`
        : '<p class="fine">' +
          (n < 4 ? 'Next lead at ' + (n + 1) * 8 + ' publications. ' : '') +
          'Follow all four leads and publish 48 days for the epilogue.</p>') +
      '<p class="fine">One choice per lead. Switch freely. Press balance includes staffing bonuses.</p>' +
      btn('office-future', 'Back to production', 'wide sub'),
    'Missing Tomorrows · Lead ' + (i + 1),
  )
}
