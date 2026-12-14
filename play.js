import { icon, btn, bar, pad, money, badge } from './ui.js'
import { games, arc, network, objects, people, shapes, balance } from './cases.js'

const b = (act, label, cls = '', extra = '') => btn('g-' + act, label, cls, extra)
const grid = (n, cells, cls = '') =>
  `<div class="board ${cls}" style="--n:${n}">${cells.join('')}</div>`
const line = (l, r) => `<div class="score"><strong>${l}</strong><strong>${r}</strong></div>`
const controls = (wait = false) =>
  `<div class="row center controls">${['arrow-up', 'arrow-right', 'arrow-down', 'arrow-left', ...(wait ? ['pause'] : [])].map((d, i) => b('dir-' + i, icon(d), 'sub', 'aria-label="' + d + '"')).join('')}</div>`
const tip = () => b('hint', icon('lightbulb') + 'Hint', 'sub')
const tiles = ['briefcase-business', 'umbrella', 'camera', 'watch', 'key-round', 'glasses']
export function carousel(g) {
  return grid(
    7,
    g.b.map((v, i) =>
      b(
        'tile-' + i,
        icon(tiles[v % 10], 30) +
          (v >= 10 ? `<em>${['', '↔', '↕', '✦'][Math.floor(v / 10)]}</em>` : ''),
        'gem t' +
          (v % 10) +
          (i === g.sel ? ' chosen' : '') +
          (g.tip?.includes(i) ? ' suggested' : '') +
          (g.gone?.includes(i) ? ' poof' : ''),
        `data-index="${i}" aria-label="${tiles[v % 10]} ${i + 1}"`,
      ),
    ),
    'carousel',
  )
}
const colors = ['#f6ae34', '#5299bd', '#d35d43', '#3a937e', '#966da9']
function face(id) {
  const hair = ['#442e28', '#d56a32', '#d5b173', '#203d39'][Math.floor(id / 5) % 4]
  const style = Math.floor(id / 20)
  return `<svg viewBox="0 0 48 50" width="52" height="54" stroke="#142d29" stroke-width="1.6" stroke-linejoin="round" fill="none">
 <path d="M4 49Q4 33 24 33T44 49Z" fill="${colors[id % 5]}"/>
 <circle cx="24" cy="22" r="14" fill="#ffce96"/>
 <path d="M9 23Q4 2 24 4T39 23L30 16L29 18L18 12Z" fill="${hair}"/>
 ${style % 2 ? '<path d="M7 14V8Q22 -6 39 9V14ZM4 14H44" stroke-width="3" fill="' + hair + '"/>' : ''}
 <path d="M17 22v1m14-1v1m-10 5q3 3 6 0" stroke-width="2.2" stroke-linecap="round"/>
 ${style >= 2 ? '<circle cx="17" cy="22" r="5"/><circle cx="31" cy="22" r="5"/><path d="M22 22h4"/>' : ''}</svg>`
}
const range = (n) => Array.from({ length: n }, (_, i) => i)
function board(g) {
  switch (g.id) {
    case 0:
      return (
        line(g.score + ' / ' + g.target + ' items', g.left + ' moves left') + carousel(g) + tip()
      )
    case 1:
      return (
        line(g.parcels.length + ' parcels left', g.left + ' launches') +
        `<svg id="sky" role="img" aria-label="Retrieval field. Select a trajectory." viewBox="0 0 100 68">
  <rect width="100" height="68" fill="#c7e6df"/>
  <path d="M0 66V44h14v10h13V38h8v19h15v-9h12v5h5v-10h16v12h5V38h12V66" fill="#93bcb5"/>
  <rect y="61" width="100" height="7" fill="#477568"/>
  <path d="M0 62h100" stroke="#184437"/>
  ${g.parcels.map(([x, y]) => `<g transform="translate(${x} ${y}) rotate(-8)" stroke="#332e21" stroke-width=".6"><rect x="-4" y="-3" width="8" height="6" rx="1" fill="#ffc045"/><path d="M0 -3v6M-4 -1h8"/></g>`).join('')}
  <polyline points="${arc(g.aim).join(' ')}" fill="none" stroke="#193930" stroke-width=".7" stroke-dasharray="1 2"/>
  <circle cx="6" cy="61" r="3" fill="#df5236" stroke="#333"/>
  <circle cx="${g.aim[0]}" cy="${g.aim[1]}" r="4" fill="none" stroke="#e2471a" stroke-width=".6"/>
  </svg>` +
        controls() +
        b('launch', 'Launch pod', 'primary')
      )
    case 2:
      return (
        `<p class="clue">${g.clue}</p><div class="letters answer">${g.b.map((_, i) => (i < g.chosen.length ? b('remove-' + i, g.b[g.chosen[i]]) : '<i></i>')).join('')}</div>
 <div class="letters">${g.b.map((v, i) => b('add-' + i, v, '', g.chosen.includes(i) ? 'disabled' : '')).join('')}</div>` +
        tip()
      )
    case 3: {
      const connected = network(g)
      return (
        line(connected.size + ' / ' + g.b.length + ' connected', g.steps + ' actions') +
        grid(
          g.n,
          g.b.map((v, i) =>
            b(
              'rotate-' + i,
              `<svg viewBox="0 0 60 60">
   ${[1, 2, 4, 8].map((d, k) => (v & d ? `<path d="M30 30${['V0', 'H60', 'V60', 'H0'][k]}" stroke="currentColor" stroke-width="8"/>` : '')).join('')}
   <circle cx="30" cy="30" r="${i ? 6 : 13}" fill="${i ? '#fff8e8' : '#ffb545'}" stroke="currentColor" stroke-width="4"/></svg>`,
              (connected.has(i) ? 'linked ' : '') + (i === g.tip ? 'suggested' : ''),
              'aria-label="Rotate road ' + (i + 1) + '"',
            ),
          ),
          'roads',
        ) +
        tip()
      )
    }
    case 4:
      return (
        line('Make ' + g.target, 'Largest ' + Math.max(...g.b)) +
        grid(
          4,
          g.b.map(
            (v) => `<div class="block ${v ? 't' + ((Math.log2(v) - 1) % 6) : ''}">${v || ''}</div>`,
          ),
          'foundry',
        ) +
        controls()
      )
    case 5:
      return (
        `<ul class="clues">${g.clues.map((c) => '<li>' + c + '</li>').join('')}</ul>` +
        grid(
          g.n + 1,
          [
            '<i></i>',
            ...objects.slice(0, g.n).map((t) => '<strong>' + t + '</strong>'),
            ...g.b.flatMap((v, i) => [
              '<strong>' + people[i] + '</strong>',
              ...g.b.map((_, j) =>
                b(
                  'mark-' + i + '-' + j,
                  v === j ? icon('check') : '·',
                  v === j ? 'primary' : '',
                  'aria-label="' + people[i] + ' ' + objects[j] + '"',
                ),
              ),
            ]),
          ],
          'detect',
        ) +
        b('check', 'Verify claims', 'primary')
      )
    case 6:
      return (
        line(g.score + ' / ' + g.target + ' lines', 'Select a file below') +
        grid(
          7,
          g.b.map((v, i) =>
            b('file-' + i, '', v ? 't' + v : '', 'aria-label="Slot ' + (i + 1) + '"'),
          ),
          'files',
        ) +
        `<div class="row shapes">${g.tray.map((v, i) => b('select-' + i, `<svg viewBox="0 0 48 36" width="56" height="42">${(shapes[v] || []).map((k) => `<rect x="${(k % 7) * 12}" y="${Math.floor(k / 7) * 12}" width="11" height="11" fill="currentColor" rx="2"/>`).join('')}</svg>`, g.sel === i ? 'primary' : 'sub', `aria-label="File ${i + 1}" ${v < 0 ? 'disabled' : ''}`)).join('')}</div>`
      )
    case 7:
      return (
        line('Assets ' + money(balance(g)) + ' / ' + money(g.target), g.days + ' rounds left') +
        bar(balance(g), g.target) +
        `<p>Cash on hand <b>${money(g.cash)}</b></p>${g.prices.map((p, i) => `<div class="lot"><span><b>${['Umbrellas', 'Fossils', 'Timepieces'][i]}</b><br>${money(p)} · Own ${g.stock[i]}</span>${b('buy-' + i, 'Buy max', 'sub', p > g.cash ? 'disabled' : '')}${b('sell-' + i, 'Sell all', 'sub', g.stock[i] ? '' : 'disabled')}</div>`).join('')}<p>Market tip &nbsp; <b>${['Rain expected. Umbrellas rising.', 'Museum opens. Fossils rising.', 'Leap second. Timepieces rising.'][g.news]}</b></p>` +
        b('next', 'Next round ' + icon('arrow-right'), 'primary')
      )
    case 8:
      return (
        line(
          g.replay ? '2 · Play alongside' : '1 · Record a path',
          (g.replay ? g.count : g.path.length) + ' / ' + g.turns + ' moves',
        ) +
        grid(
          5,
          range(25).map(
            (i) =>
              `<div class="${g.pads.includes(i) ? 'pad' : g.walls.includes(i) ? 'wall' : ''}">${g.b === i ? '●' : ''}${g.replay && g.a === i ? '◆' : ''}${g.pads.includes(i) ? icon('clock-3', 17) : ''}</div>`,
          ),
          'times',
        ) +
        controls(true) +
        '<small>Pause waits one move. A clerk can wait on a clock.</small>'
      )
    case 9:
      return (
        line('Located ' + g.score + ' / ' + g.target, g.left + ' misses left') +
        `<div class="wanted">Find this person ${face(g.find)}</div>` +
        grid(
          g.n,
          g.b.map((v, i) => b('face-' + v, face(v), '', 'aria-label="Person ' + (i + 1) + '"')),
          'crowd',
        )
      )
  }
}
export function playView(g, history) {
  const [name, mark, category, rule] = games[g.id]
  return `<div class="playpage">
 ${btn('tab-departments', icon('chevron-left') + ' Departments', 'link')}
 <div class="playing"><section class="gameintro">
 ${badge(mark, g.id)}
 <div><small>${category} &nbsp; / &nbsp; Case ${pad(g.level + 1)}</small>
 <h1>${name}</h1></div>
 <p>${rule}</p>
 </section><section class="paper playfield">
 ${board(g)}
 <div class="feedback" aria-live="polite">${g.note}</div>
 <div class="footactions row">${btn('undo', icon('undo-2', 16) + 'Undo', 'link', history ? '' : 'disabled')}${btn('restart', icon('rotate-ccw', 16) + 'Restart', 'link')}${btn('tab-desk', 'Save & leave', 'link')}</div>
 </section></div></div>`
}
