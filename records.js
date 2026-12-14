import { btn, icon, time, money, fmt, pad, bar } from './ui.js'
import * as p from './personnel.js'
import { posts, totalWins } from './sim.js'
import { count } from './exhibits.js'
import { endings } from './precedents.js'
const back = () => btn('records', icon('chevron-left', 16) + ' Personnel file', 'link')
const row = (id, ico, title, n = '') =>
  btn(
    id,
    icon(ico, 18) + '<span>' + title + '</span><b>' + n + '</b>' + icon('chevron-right', 16),
    'recordLink',
  )
const line = (title, n) =>
  '<div class="archiveRow"><span>' + title + '</span><b>' + n + '</b></div>'
const groups = [
  'On duty',
  'Career',
  'Extra credit',
  'Departments',
  'After retirement',
  'Classified',
]
function stats(s) {
  const f = s.personnel
  const max = Math.max(1, ...f.chart.map((a) => a[2]))
  const bars = f.chart
    .map(
      ([, post, n], i) =>
        `<rect x="${(36 - f.chart.length + i) * 10}" y="${80 - (78 * n) / max}" width="8" height="${Math.max(1, (78 * n) / max)}" fill="${post === s.post ? '#f5c263' : '#a2c9bc'}"><title>${posts[post][0]} · ${fmt(60 * n)}/min</title></rect>`,
    )
    .join('')
  return (
    `<div class="fileLedger"><small>Returns / min · recent samples</small><svg viewBox="0 0 360 82" role="img" aria-label="Recent peak ${fmt(max * 60)} per minute">${bars}</svg><div class="spread"><span>Gold · current office</span><b>${fmt(f.chart.at(-1)?.[2] * 60 || 0)} now</b></div></div>` +
    line('Lifetime returns', fmt(Math.floor(s.lifetime))) +
    line('Stamps', fmt(s.taps)) +
    line('Contracts filed', fmt(s.contracts)) +
    line('Cases solved', fmt(totalWins(s))) +
    line('Stars', fmt(s.stars.flat().reduce((x, y) => x + y, 0))) +
    '<p class="fine">Tracked since 5.2</p>' +
    line('Best rate / min', fmt(f.peak * 60)) +
    line('Fees earned', money(f.fees)) +
    line('Worked away', time(f.away)) +
    line('Field teams sent', fmt(f.teams)) +
    '<p><b>Fastest postings</b></p><p class="fine">Office time to meet all quotas. Recorded on transfer for postings tracked from the start.</p>' +
    posts
      .map(([name], i) => line(name, f.fast[i] == null ? '—' : time(Math.ceil(f.fast[i]))))
      .join('')
  )
}
export function show(s, v, w, dialog) {
  p.review(s)
  const f = s.personnel,
    n = f.earned.length,
    all = p.awards(s),
    i = Number(w) || 0
  const open = (title, html) => dialog(title, html + back(), 'Personnel · ' + pad(s.careers + 1))
  if (v === 'mail') {
    const read = f.read
    f.read = f.letters.length
    return open(
      'Correspondence',
      f.letters
        .map((id, j) => {
          const [sender, title, body] = p.letter(id)
          return `<details class="dispatch" ${j >= read || j === f.read - 1 ? 'open' : ''}><summary><small>${j >= read ? 'New · ' : ''}${sender}</small>${title}</summary><p>${body}</p></details>`
        })
        .reverse()
        .join(''),
    )
  }
  if (v === 'stats') return open('Service record', stats(s))
  if (v === 'history')
    return open(
      'Previous careers',
      '<p class="fine">Last twelve retirements · ' +
        s.careers +
        ' on file</p>' +
        (s.book.history
          .map(
            ([post, end, , award, id, done]) =>
              `<div class="fileblock"><small>Career ${pad(id)} · ${fmt(award)} merit</small><br><b>${posts[post][0]}</b><p>${fmt(done)} returns · ${endings[end] || 'Early retirement'}</p></div>`,
          )
          .join('') || '<p>Your first retirement will go here.</p>'),
    )
  if (v === 'awards') {
    const subset = (g) => all.filter((r) => r.group === g),
      has = (r) => f.earned.includes(r.id)
    return open(
      'Commendations · ' + n + '/' + all.length,
      bar(n, all.length) +
        `<p class="fine">Earn new stationery at 12 and 40. Classified citations stay sealed until earned.</p>` +
        (w === undefined
          ? groups
              .map((title, g) =>
                row(
                  'records-awards-' + g,
                  'award',
                  title,
                  subset(g).filter(has).length + '/' + subset(g).length,
                ),
              )
              .join('')
          : btn('records-awards', icon('chevron-left', 16) + ' All citations', 'link') +
            '<h3>' +
            groups[i] +
            '</h3>' +
            subset(i)
              .map(
                (r) =>
                  `<div class="archiveRow">${icon(has(r) ? 'badge-check' : 'lock', 18)}<span>${!has(r) && i === 5 ? 'Sealed citation' : '<b>' + r.name + '</b><br>' + r.hint}</span></div>`,
              )
              .join('')),
    )
  }
  if (v === 'ink' && n >= [0, 12, 40][i]) f.ink = i
  const title = [
    'In charge of the drawer',
    'Custodian of the other drawer',
    'Acting head of whereabouts',
    'Deputy keeper of improbabilities',
    'Chief inspector of loose ends',
    'Perpetual guardian of the unaccounted for',
  ][[3, 12, 25, 60, 100].filter((x) => n >= x).length]
  const latest = all.find((r) => r.id === f.earned.at(-1))
  dialog(
    'Personnel file',
    `<div class="fileLedger idcard">${icon('fingerprint', 50)}<div><small>${posts[s.post][1]} · Career ${pad(s.careers + 1)}</small><strong>${title}</strong></div></div>` +
      row(
        'records-mail',
        'mail',
        'Correspondence',
        p.unread(s) ? p.unread(s) + ' new' : f.letters.length,
      ) +
      row('records-awards', 'award', 'Commendations', n + '/' + all.length) +
      (latest ? '<div class="citation">Latest · ' + latest.name + '</div>' : '') +
      row(
        'records-stats',
        'chart-no-axes-combined',
        'Service record',
        fmt(Math.floor(s.lifetime)),
      ) +
      row('records-history', 'archive', 'Previous careers', s.careers) +
      row('exhibits-0', 'package', 'Recovered objects', count(s) + '/8') +
      (n >= 12
        ? '<p><b>Stamp ink</b></p><div class="inkset">' +
          ['Amber', 'Cobalt', 'Claret']
            .map((name, k) =>
              btn(
                'records-ink-' + k,
                name + (k === f.ink ? ' ✓' : ''),
                'sub',
                n < [0, 12, 40][k] ? 'disabled' : 'aria-pressed="' + (k === f.ink) + '"',
              ),
            )
            .join('') +
          '</div>'
        : '<p class="fine">Earn 12 commendations for a new stamp ink.</p>'),
    'Bureau archives · PF–01',
  )
}
