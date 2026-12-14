import { btn, icon, bar, fmt, time, pad } from './ui.js'
export const offices = [
  [
    'The Great Sock Reunification',
    'pairs',
    'Oddly enough, both feet have retained counsel.',
    'Left looms',
    'Right looms',
    'Favour left',
    'Equal footings',
    'Favour right',
    'Both looms feed one drawer. A left and a right make a pair. Surplus socks wait for their partner.',
    'A married pair of socks',
    'They have taken separate surnames.',
    'layers',
  ],
  [
    'The Department of Things That Haven’t Been Lost Yet',
    'interventions',
    'Please confiscate my keys before I put them somewhere sensible.',
    'Seers',
    'Couriers',
    'Predict',
    'Patrol',
    'Intercept',
    'Each prediction can prevent one loss. Seers can keep only 120 predictions per level on file. Couriers can use new predictions immediately.',
    'An unlost key',
    'You knew exactly where to find it.',
    'key-round',
  ],
  [
    'The International Exchange of Misplaced Identities',
    'passports',
    'The ambassador and his dentist would like their schedules back.',
    'Witnesses',
    'Notaries',
    'Embassy',
    'Borders',
    'Consulate',
    'Trade three witness statements for two seals at the embassy, two for two at the border or one for three at the consulate. Each complete set restores one passport. Unused evidence carries over.',
    'Passport for Nobody',
    'Valid in every country except the one on the cover.',
    'id-card',
  ],
  [
    'The Emergency Recall of Thursday',
    'days',
    'Wednesday has been asked to stay late.',
    'Clockmakers',
    'Timekeepers',
    'Short day',
    'Standard day',
    'Long day',
    'Pack hours into whole days. Short days need 16 hours and two permits. Standard days use 24 and one. Long days use 36 and one permit for two days. Leftovers carry over.',
    'A pocket Thursday',
    'Do not unfold near a weekend.',
    'calendar-days',
  ],
  [
    'The Bureau of Bureaucratic Redundancy Bureau',
    'copies',
    'Make a copy for the copy of the records office.',
    'Originals',
    'Duplicates',
    'Original first',
    'Triplicate',
    'Copy first',
    'Equal levels triple output in Triplicate. Otherwise choose a lead desk for double its rate plus half the other. In Triplicate, unmatched levels only earn the slower rate.',
    'Certified original copy',
    'The original was destroyed to prevent duplication.',
    'copy',
  ],
]
export const fresh = () => ({ active: -1, runs: Array(5).fill(0), files: Array(5).fill(null) })
const blank = () => ({ levels: [1, 1], mode: 1, stock: [0, 0], funds: 12, done: 0, age: 0 })
export const featured = (now) => Math.floor(now / 259200000) % 5
export function restore(s) {
  if (s.special === undefined) s.special = fresh()
  const a = s.special,
    num = (x) => Number.isFinite(x) && x >= 0,
    int = (x, max) => num(x) && Number.isInteger(x) && x <= max,
    list = (x, n, f) => Array.isArray(x) && x.length === n && x.every(f)
  if (
    !(a.active === -1 || int(a.active, 4)) ||
    !list(a.runs, 5, (x) => int(x, 1e9)) ||
    !list(
      a.files,
      5,
      (x) =>
        x === null ||
        (list(x.levels, 2, (n) => int(n, 10) && n >= 1) &&
          int(x.mode, 2) &&
          list(x.stock, 2, num) &&
          [x.done, x.funds, x.age].every(num)),
    ) ||
    (a.active >= 0 && !a.files[a.active])
  )
    throw Error('Invalid special assignment')
}
export const goal = (a, i) =>
  [18000, 17000, 11000, 13500, 54000][i] * [1, 2, 4][Math.min(a.runs[i], 2)]
const rank = (a, i) => ['Bronze', 'Silver', 'Gold'][Math.min(a.runs[i], 2)]
const cost = (f, k) => Math.floor(12 * 1.85 ** (f.levels[k] - 1))
export const ready = (a) => a.active >= 0 && a.files[a.active].done >= goal(a, a.active)
function recipe(i, f) {
  const [x, y] = f.levels.map((n) => n ** 1.38),
    m = f.mode
  switch (i) {
    case 0:
      return [x * [1.8, 1, 0.4][m], y * [0.4, 1, 1.8][m], 1, 1, 1]
    case 1:
      return [1.6 * x * [2, 1, 0.4][m], y * [0.25, 1, 2][m], 1, 1, 1]
    case 2:
      return [x * 2, y * 1.5, [3, 2, 1][m], [2, 2, 3][m], 1]
    case 3:
      return [x * 18, y, [16, 24, 36][m], [2, 1, 1][m], m === 2 ? 2 : 1]
    case 4:
      return [
        m === 1 ? (x === y ? 3 * x : Math.min(x, y)) : m === 0 ? 2 * x + y / 2 : 2 * y + x / 2,
        0,
        1,
        0,
        1,
      ]
  }
}
export function eta(a, i = a.active, f = a.files[i], target = goal(a, i)) {
  const [x, y, c, d, n] = recipe(i, f),
    batches = i === 1 ? target - f.done : Math.ceil((target - f.done) / n)
  return Math.max(0, (batches * c - f.stock[0]) / x, d ? (batches * d - f.stock[1]) / y : 0)
}
export function shift(a, seconds) {
  const i = a.active
  if (i < 0 || ready(a)) return
  const f = a.files[i],
    dt = Math.min(seconds, eta(a)),
    [x, y, c, d, n] = recipe(i, f)
  const left = f.stock[0] + x * dt,
    right = f.stock[1] + y * dt
  const units = Math.min(left / c, d ? right / d : Infinity),
    made = i === 1 ? units : Math.floor(units + 1e-8)
  f.stock = [Math.max(0, left - c * made), i === 1 ? 0 : Math.max(0, right - d * made)]
  if (i === 1) f.stock[0] = Math.min(f.stock[0], 120 * f.levels[0])
  f.funds += dt / 10
  f.age += dt
  f.done = Math.min(goal(a, i), f.done + made * n)
  if (goal(a, i) - f.done < 1e-7) f.done = goal(a, i)
}
export function change(s, v, i) {
  const a = s.special,
    k = a.active,
    f = a.files[k]
  if (v === 'start' && offices[i]) {
    a.active = i
    a.files[i] ??= blank()
    return true
  }
  if (!f) return false
  if (v === 'claim' && ready(a)) {
    a.runs[k]++
    a.files[k] = null
    a.active = -1
    s.bank += 900
    return true
  }
  if (ready(a)) return false
  if (v === 'mode' && [0, 1, 2].includes(i)) {
    f.mode = i
    return true
  }
  if (v === 'buy' && [0, 1].includes(i) && f.levels[i] < 10 && f.funds >= cost(f, i)) {
    f.funds -= cost(f, i)
    f.levels[i]++
    return true
  }
  return false
}
const button = (code, title, main = false, attr = '') =>
  btn('special-' + code, title, (main ? 'primary' : 'sub') + ' wide spread', attr)
export function link(s) {
  const a = s.special,
    i = a.active
  return btn(
    'special-open',
    icon('calendar-days', 18) +
      '<span>' +
      (i < 0 ? 'Special assignments' : offices[i][0]) +
      '</span><b>' +
      (i < 0
        ? a.runs.filter(Boolean).length + '/5 keepsakes'
        : ready(a)
          ? 'File now'
          : fmt((100 * a.files[i].done) / goal(a, i)) + '%') +
      '</b>',
    'wide spread sub specialLink',
  )
}
function list(s, dialog) {
  const a = s.special,
    j = featured(s.at)
  dialog(
    'Special assignments',
    '<p class="fine">One runs at a time alongside contracts. Switching pauses the previous file. Come back anytime, even after retirement. The featured office changes every three days.</p>' +
      Array.from({ length: 5 }, (_, k) => (j + k) % 5)
        .map((i) => {
          const f = a.files[i],
            o = offices[i]
          return `<div class="fileblock ${i === j ? 'chosen' : ''}"><small>${i === j ? 'Featured · ' : ''}File S-${pad(i + 1)} · ${rank(a, i)}</small><h3>${o[0]}</h3><p>${o[2]}</p>${a.runs[i] ? '<b>' + icon(o[11], 16) + ' ' + o[9] + ' · ' + ['', 'Bronze', 'Silver', 'Gold'][Math.min(3, a.runs[i])] + '</b><p>' + o[10] + '</p>' : ''}${button('start-' + i, (f ? (a.active === i ? 'Open' : 'Resume') + ' · ' + fmt(f.done) + ' / ' + fmt(goal(a, i)) : a.runs[i] ? 'Replay' : 'Start') + icon('arrow-right', 18), i === j)}</div>`
        })
        .join(''),
    'Contracts · No deadlines',
  )
}
export function show(s, v, dialog) {
  const a = s.special,
    i = a.active
  if (v === 'list' || i < 0) return list(s, dialog)
  const f = a.files[i],
    o = offices[i],
    target = goal(a, i)
  const body = `<div class="fileLedger"><small>${rank(a, i)} · ${o[1]}</small><div class="spread"><b>${fmt(Math.floor(f.done))} / ${fmt(target)}</b><span>${ready(a) ? 'Complete' : time(Math.ceil(eta(a)))}</span></div>${bar(f.done, target)}</div>`
  if (ready(a))
    return dialog(
      o[0],
      body +
        `<div class="fileblock chosen">${icon(o[11], 36)}<h3>${o[9]}</h3><p>${o[10]}</p></div>` +
        button('claim', 'File · +15m Lost Time', true),
      'Assignment complete',
    )
  const stock = ['Left · Right', 'Predictions held', 'Statements · Seals', 'Hours · Permits', ''][i]
  dialog(
    o[0],
    '<div id="assignment">' +
      body +
      `<p class="fine">${o[8]}</p>` +
      (stock
        ? `<div class="archiveRow"><span>${stock}</span><b>${f.stock
            .slice(0, i === 1 ? 1 : 2)
            .map((n) => fmt(Math.floor(n)))
            .join(' · ')}</b></div>`
        : '') +
      `<div class="modes">${[0, 1, 2].map((m) => btn('special-mode-' + m, `<span>${o[5 + m]}<small>${time(Math.ceil(eta(a, i, { ...f, mode: m })))}</small></span>`, m === f.mode ? 'primary' : 'sub', 'aria-pressed="' + (m === f.mode) + '"')).join('')}</div>` +
      `<div class="spread"><b>${Math.floor(f.funds)} funding</b><small>+1 every 10s</small></div>` +
      [0, 1]
        .map((k) => {
          const levels = [...f.levels]
          levels[k]++
          const price = cost(f, k),
            max = levels[k] > 10
          return button(
            'buy-' + k,
            '<span>' +
              o[k + 3] +
              ' · ' +
              f.levels[k] +
              (max
                ? ''
                : '<small>After upgrade · ' +
                  time(Math.ceil(eta(a, i, { ...f, levels }))) +
                  '</small>') +
              '</span><b>' +
              (max ? 'Max' : price) +
              '</b>',
            false,
            max || f.funds < price ? 'disabled' : '',
          )
        })
        .join('') +
      button('list', 'Switch office or view keepsakes') +
      '<p class="fine">Earn 15m Lost Time at completion. Runs on office time, including offline.</p></div>',
    'Special assignment · S-' + pad(i + 1),
  )
}
