import { demolitionView } from './demolition.js'
import { destination } from './sorting.js'
import { nextFolder, service } from './lessons.js'
import { pickup, gateOpen } from './routes.js'
import { icon, btn, fmt, pad } from './ui.js'
import { games, theme, backdrop, levels } from './cases.js'
import { network, objects, shapes } from './puzzles.js'
import { range, adj, dirs } from './random.js'
import { trajectory, padMarker } from './routes.js'
import { upgrades, price } from './mail.js'
const img = (n) => `<img src="art/cases/p${n}.webp" alt="" draggable="false">`
const symbols = ['Case', 'Duck', 'Camera', 'Umbrella', 'Bow', 'Clock', 'Parcel', 'Key']
export function sprite(n, cls = '') {
  return `<span class="sprite ${cls}">${img(n)}</span>`
}
const cell = (k, i, content, cls = '', alt = '') =>
  btn(
    'g-' + k + '-' + i,
    content,
    cls,
    `data-cell="${i}" aria-label="${alt || 'Space ' + (i + 1)}"`,
  )
const grid = (n, cells, cls = '') =>
  `<div class="board ${cls}" style="--n:${n}">${cells.join('')}</div>`
const tagged = ['', '↔', '↕', '✦', '✹', 'P']
export function carousel(g) {
  const porter = g.b.findIndex((v) => v >= 50)
  const stop = !g.stops && porter >= 0 ? destination(g, new Set([porter])) : -1
  return grid(
    7,
    g.b.map((v, i) =>
      cell(
        'tile',
        i,
        `${img(v % 10)}${v >= 10 ? `<b>${tagged[Math.floor(v / 10)]}</b>` : ''}`,
        `gem ${g.locks?.[i] === -1 ? 'seal' : g.locks?.[i] ? 'clasp lock' + g.locks[i] : ''} ${v >= 50 ? 'porter' : ''} ${i === stop || g.stops?.includes(i) ? 'stop' : ''} type${v % 10} ${v >= 10 ? 'special' : ''} tape${g.tape[i]} ${i === g.sel ? 'lit' : ''} ${g.tip?.includes(i) ? 'guide' : ''} ${g.gone?.includes(i) ? 'pop' : ''}`,
        symbols[v % 10] +
          ' ' +
          (i + 1) +
          (v >= 50 ? ' porter' : v >= 10 ? ' express' : '') +
          (g.locks?.[i] ? ' pinned' : ''),
      ),
    ),
    'carousel',
  )
}
export function sky(g) {
  if (g.blocks) return demolitionView(g)
  const path = trajectory(g)
  const count = g.parcels.filter((p) => pickup(g, path, p)).length
  return `<div class="airspace"><svg id="sky" viewBox="0 0 100 78" tabindex="0" role="application" aria-label="Aim by dragging, release to collect. Or use arrow keys and Enter.">
 <defs><pattern width="18" height="8" id="brick" patternUnits="userSpaceOnUse"><path d="M0 0H18M8 0V4M0 4H18M15 4V8" fill="none" stroke="#8f5338" stroke-width=".7"/></pattern></defs>
 <path d="M0 78V63H14V78" fill="#b97451"/><path d="M0 78V63H14V78" fill="url(#brick)"/><path d="M0 64H15" stroke="#293c37" stroke-width="3"/>
 ${g.clouds.map(([x, y]) => `<g transform="translate(${x} ${y})"><path d="M-6 3C-12 1-9-4-5-3Q-2-10 3-4Q9-5 9 1Q8 5-6 3" stroke="#e4edef" stroke-width=".5" fill="#455471"/><path d="M1 -2L-2 2H0L-1 6L3 1H1Z" fill="#ffd566"/></g>`).join('')}
 ${g.lastAim ? `<polyline points="${trajectory({ ...g, aim: g.lastAim }).join(' ')}" stroke="#17362e75" stroke-width=".65" fill="none" stroke-dasharray="2 2"/>` : ''}
 ${g.shut ? `<path d="M${g.cord.join(' ')} L${g.covered.join(' ')}" stroke="#4b3122" stroke-width=".65" stroke-dasharray="1 1"/>` : ''}
 <polyline id="flightpath" points="${path.join(' ')}" fill="none" stroke="#fdfcf0" stroke-width="1" stroke-linecap="round" stroke-dasharray=".1 2.6"/>
 ${g.parcels.map(([x, y], i) => `<g class="delivery ${pickup(g, path, [x, y]) ? 'caught' : ''}" transform="translate(${x} ${y})"><circle r="5.5"/><path d="M0 0v-6" stroke="#403c2e" stroke-width=".4"/><ellipse cy="-6.3" rx="2.5" ry="3.2" fill="${['#ed6b44', '#ffc244', '#7ad9b3'][i % 3]}" stroke="#402d25" stroke-width=".5"/><image href="art/cases/p6.webp" x="-4.8" y="-4.8" width="9.6" height="9.6"/></g>`).join('')}
 ${g.tip ? `<circle cx="${g.tip[0]}" cy="${g.tip[1]}" r="4" fill="none" stroke="yellow" stroke-width=".8"/>` : ''}
 ${g.shut ? `<g transform="translate(${g.covered.join(' ')})"><rect x="-6" y="-7" width="12" height="12" fill="#344750"/><path d="M-7-4H7" stroke="#f5c963" stroke-width="5"/><path d="M-7-4H7" stroke="#a82d18" stroke-width="5" stroke-dasharray="2 2"/><path d="M-2 0H2V3H-2Z" fill="#fff8d5"/></g><circle cx="${g.cord[0]}" cy="${g.cord[1]}" r="6" stroke="#fff6a0" stroke-width="1.4" fill="none"/>` : ''}
 <g id="crosshair" transform="translate(${g.aim.join(' ')})">
 <path d="M-5 0H-1.8M1.8 0H5M0 -5V-1.8M0 1.8V5" stroke="#11342f" stroke-width="1.55"/>
 <path d="M-5 0H-1.8M1.8 0H5M0 -5V-1.8M0 1.8V5" stroke="#fffcea" stroke-width=".68"/>
 <circle r=".8" fill="#ffeb95" stroke="#18352e" stroke-width=".35"/></g>
 <g id="pod" transform="translate(6 61)"><circle r="4" fill="#fbad39" stroke="#112e29" stroke-width=".7"/><circle r="2.4" fill="#fff8bf"/><circle r="1.3" fill="#de5230"/></g></svg>
 <output id="countFlight">${count} lined up</output>
 </div>
 <div id="aimPad" style="${padMarker(g.aim)}"><div class="aimGrid">
 <svg aria-hidden="true" viewBox="18 6 73 49" preserveAspectRatio="none"><polyline class="plotArc" points="${path.join(' ')}" fill="none" stroke="#c4dcd6" stroke-width="1.35" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"/></svg>
 ${g.parcels.map((p) => `<em class="${pickup(g, path, p) ? 'on' : ''}" style="${padMarker(p)}"></em>`).join('')}
 <span>Aim</span><i></i>
 ${g.tip ? `<b style="${padMarker(g.tip)}"></b>` : ''}</div></div>`
}
function mail(g) {
  return grid(
    g.n,
    range(g.n * g.n).map((i) => {
      const h = g.body.indexOf(i),
        f = g.food.find((v) => v.p === i)
      return `<span class="${h === 0 ? 'mhead facing' + g.dir : h !== -1 ? (h <= g.cargo ? 'segment satchel' : 'segment') : f?.value === 2 ? 'prioritymail' : g.walls.includes(i) ? 'mailwall' : ''}">${h === 0 ? img(9) : f ? img(f.value === 2 ? 15 : 8) : g.walls.includes(i) ? img(6) : i === g.plate ? '<b class="plate">▣</b>' : i === g.gate ? '<b class="gate">' + (g.body.includes(g.plate) ? '⇢' : 'Ⅱ') + '</b>' : i === g.depot ? img(11) : i === g.bag && !g.express && !g.cargo ? img(0) : ''}</span>`
    }),
    g.night ? 'mailgrid night' : 'mailgrid',
  )
}
function railway(g) {
  const active = network(g)
  return grid(
    g.n,
    g.b.map((v, i) =>
      cell(
        'rotate',
        i,
        `<svg class="track" viewBox="0 0 60 60">
 ${[12, 7, 1.5].map((width, j) => `<path d="${[1, 2, 4, 8].map((d, k) => (v & d ? 'M30 30' + ['V0', 'H60', 'V60', 'H0'][k] : '')).join(' ')}" stroke="${['currentColor', '#fcdb9e', 'currentColor'][j]}" stroke-width="${width}" fill="none" ${j === 2 ? 'stroke-dasharray="2 4"' : ''}/>`).join('')}
 ${
   g.pins
     ? adj(i, g.n)
         .map((j, k) =>
           v & dirs[k] && (j < 0 || !(g.b[j] & dirs[(k + 2) % 4]))
             ? `<circle cx="${[30, 55, 30, 5][k]}" cy="${[5, 30, 55, 30][k]}" r="4" fill="#f9edbf" stroke="#8b381e" stroke-width="2"/>`
             : '',
         )
         .join('')
     : ''
 }
 <circle cx="30" cy="30" r="${i ? 7 : 12}" fill="${active.has(i) ? '#ffca55' : '#fcf6df'}" stroke="currentColor" stroke-width="4"/></svg>
 ${i === 0 ? img(9) : [1, 2, 4, 8].includes(v) ? '<i></i>' : ''}${g.fixed.includes(i) ? '<b></b>' : ''}${g.pins?.includes(i) ? '<em class="pin">✓</em>' : ''}${g.station === i ? '<em class="hospital">H</em>' : ''}${g.closure?.[0] === i ? '<em class="closure ' + (g.closure[1] - i === 1 ? 'east' : g.closure[1] - i === -1 ? 'west' : g.closure[1] > i ? 'south' : 'north') + '"></em>' : ''}`,
        (active.has(i) ? 'linked ' : '') + (i === g.tip ? 'guide' : ''),
        'Rotate track ' + (i + 1),
      ),
    ),
    'railway',
  )
}
const tiers = [7, 5, 8, 3, 2, 0, 9, 12, 13, 14]
function shelf(g) {
  return grid(
    g.n,
    g.b.map((v, i) => {
      const j = Math.log2(v) - 1
      return `<div data-cell="${i}" class="shelfbox ${i === g.bay ? 'bay ' : ''}${v < 0 ? 'rivet' : v ? 'rank' + j : ''}">${v > 0 ? img(tiers[j % 10]) + '<b>' + v + '</b>' : v ? icon('lock') : ''}</div>`
    }),
    'foundry',
  )
}
function logic(g) {
  const titles = objects.slice(0, g.n)
  return (
    `<div class="cluelist">${g.clues.map((c, i) => btn('g-clue-' + i, '<b>' + pad(i + 1) + '</b>' + c, (g.cross[i] ? 'used ' : '') + (g.evidence?.includes(i) ? 'evidence' : ''))).join('')}</div>` +
    grid(
      g.n + 1,
      [
        '<i></i>',
        ...titles.map((o, j) => '<div>' + img([5, 7, 2, 0, 4][j]) + o + '</div>'),
        ...g.b.flatMap((v, i) => [
          '<b>' + g.names[i] + '</b>',
          ...g.b.map((_, j) => {
            const k = i * g.n + j,
              mark = v === j
            return btn(
              'g-claim-' + i + '-' + j,
              mark ? icon('check') : g.notes.includes(k) ? icon('x', 20) : '',
              (mark ? 'matched ' : v >= 0 || g.b.includes(j) ? 'ruled ' : '') +
                (g.tip?.[0] === i && g.tip[1] === j ? 'guide' : ''),
              `data-mark="${k}" aria-label="${g.names[i]} · ${titles[j]} · ${mark ? 'assigned' : g.notes.includes(k) ? 'excluded' : 'open'}"`,
            )
          }),
        ]),
      ],
      'logicgrid',
    )
  )
}
export function piece(id) {
  const s = shapes[id]
  if (!s) return ''
  const w = Math.max(...s.map((i) => i % 7)) + 1,
    h = Math.floor(Math.max(...s) / 7) + 1
  return `<div class="poly" style="--w:${w};--h:${h}">${s.map((i) => `<i style="grid-area:${1 + Math.floor(i / 7)} / ${1 + (i % 7)}"></i>`).join('')}</div>`
}
function files(g) {
  return (
    grid(
      7,
      g.b.map((v, i) =>
        cell(
          'file',
          i,
          (v ? '<i></i>' : '') + (g.flags.includes(i) ? icon('flag', 16) : ''),
          (g.leftClip && g.clip.includes(i) ? 'clip ' : '') +
            'paperfile pack' +
            v +
            (g.tip && shapes[g.tray[g.tip[0]]].includes(i - g.tip[1]) ? ' guide' : ''),
        ),
      ),
      'files',
    ) +
    `<div class="trays">${g.tray.map((v, i) => btn('g-select-' + i, piece(v), 'pack' + (i + 1) + (g.sel === i ? ' selected' : ''), `aria-label="File ${i + 1}" data-pack="${i}" ${v < 0 ? 'disabled' : ''}`)).join('')}</div>`
  )
}
function shipping(g) {
  return `<div class="board dock"><div class="out">»</div>${g.boxes
    .map(({ p, step, len }, i) => {
      const hot = g.tip?.[0] === i || g.openings?.includes(i)
      return btn(
        'g-crate-' + i,
        `<span>${i === 0 ? img(0) : ''}${hot && g.tip?.[1] ? icon(g.tip[1] > 0 ? 'arrow-right' : 'arrow-left', 28) : '◇'}</span>`,
        `box ${i ? 'wood' + (i % 3) : 'cargo'} ${step === 6 ? 'vertical' : ''} ${hot ? 'guide' : ''}`,
        `data-crate="${i}" style="--x:${p % 6};--y:${Math.floor(p / 6)};--length:${len}" aria-label="Crate ${i + 1}, slides ${step === 6 ? 'vertically' : 'horizontally'}"`,
      )
    })
    .join('')}</div>`
}
const dot = (i, n) => [(i % n) + 0.5, Math.floor(i / n) + 0.5]
export function clocksBoard(g) {
  const n = g.n,
    j = +g.replay
  const lines = (path, k, guide = false) =>
    `<polyline points="${[g.first, ...path].map((i) => dot(i, n).join(',')).join(' ')}" stroke="${guide ? 'white' : k ? '#63dcf8' : '#ffba47'}" fill="none" stroke-width="${guide ? 0.08 : 0.13}" stroke-linejoin="round" stroke-linecap="round" ${guide ? 'stroke-dasharray=".08 .15"' : k ? 'stroke-dasharray=".26 .12"' : ''}/>`
  const gold = g.replay
    ? g.echo.length
      ? g.path[Math.min(g.echo.length, g.path.length) - 1]
      : g.first
    : (g.path.at(-1) ?? g.first)
  const blue = g.replay ? (g.echo.at(-1) ?? g.first) : -1
  const strip = (path, blue) =>
    `<div class="ticks ${blue ? 'future' : 'past'} ${blue === !!j ? 'active' : ''}"><strong>${blue ? 'Blue' : 'Gold'}</strong>${range(
      g.turns,
    )
      .map((i) => {
        const filled = path[i] != null
        const wait = path[i] === (path[i - 1] ?? g.first)
        return btn(
          (!blue && j ? 'g-rewind-' : 'g-trim-') + i,
          filled ? (wait ? '·' : path[i] === g.plate ? '▣' : i + 1) : '',
          filled ? 'filled' : blue && gateOpen(g, i) ? 'open' : 'empty',
          filled ? `aria-label="Edit ${blue ? 'blue' : 'gold'} before beat ${i + 1}"` : 'disabled',
        )
      })
      .join('')}</div>`
  return (
    `<div class="timewrap">` +
    grid(
      n,
      range(n * n).map((i) => {
        const k = g.keys.indexOf(i),
          p = g.pads.indexOf(i)
        return cell(
          'clock',
          i,
          `${p !== -1 ? icon('clock-3', 28) : k !== -1 && !(k ? g.echo : g.path).includes(i) ? icon('key-round') : ''}
  ${g.plate === i ? '<b class="switch">▣</b>' : ''}${g.door === i ? '<b class="shutter">' + (gateOpen(g, g.echo.length) ? '✓' : 'Ⅱ') + '</b>' : ''}
  ${gold === i ? '<i class="token gold"></i>' : ''}${blue === i ? '<i class="token blue"></i>' : ''}${i === g.first ? '<i class="origin"></i>' : ''}`,
          (g.replay && g.path[g.echo.length] === i ? 'nextGold ' : '') +
            (g.walls.includes(i) ? 'wall ' : '') +
            ([0, 1].includes(p) ? 'clock ' : '') +
            ['gold', 'blue'][Math.max(p, k)],
        )
      }),
      'times',
    ) +
    `<svg class="paths" viewBox="0 0 ${n} ${n}">${g.draft?.length ? '<g opacity=".35">' + lines(g.draft, 1) + '</g>' : ''}${lines(g.path, 0)}${lines(g.echo, 1)}${g.tip ? lines(g.tip, j, true) : ''}</svg></div>${strip(g.path, false)}${strip(g.echo, true)}`
  )
}
const coats = ['#fab734', '#5aa1ca', '#e96e55', '#5eaf90', '#b78bc3']
const hair = ['#593127', '#da6524', '#ebbf60', '#132e2c']
export function face(id) {
  const shade = hair[Math.floor(id / 5) % 4],
    coat = coats[id % 5]
  const style = Math.floor(id / 20),
    cap = style % 2,
    specs = style % 4 >= 2,
    curls = style >= 4
  return `<svg viewBox="0 0 60 65" fill="none" stroke="#262d2a" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
 <path d="M5 64Q7 46 29 46T55 64" fill="${coat}"/><path d="M17 49l6 9 7-7 6 7 7-9" fill="#fff9cf"/>
 ${curls ? `<path d="M12 45C3 44 3 36 7 32Q1 24 9 19Q7 6 20 9Q30 -2 40 9Q52 6 51 20Q60 23 53 33C59 43 51 49 43 47Z" fill="${shade}"/>` : ''}
 <ellipse cx="30" cy="31" rx="18" ry="19" fill="${['#f5bb88', '#d8875e', '#f8cba2', '#ab6545'][Math.floor(id / 5) % 4]}"/>
 <path d="M11 32Q6 9 28 9Q52 8 49 33L39 22Q33 27 20 23Z" fill="${shade}"/>
 ${cap ? `<path d="M11 17Q14 -1 40 6L49 17Z" fill="${coat}"/><path d="M6 18Q22 14 52 16V20H8Z" fill="#fff1b8"/>` : ''}
 <path d="M22 32v2m16-2v2m-12 7q4 3 8 0" stroke-width="2.5"/>
 ${specs ? '<circle cx="22" cy="33" r="6.4"/><circle cx="38" cy="33" r="6.4"/><path d="M28 33H32"/>' : ''}
 <g stroke="#203632" fill="#fff1bc" stroke-width="1.3">
 ${
   [
     '<path d="M16 49L40 63H28L12 53Z" fill="#db472c"/><path d="M22 52L18 57M28 55L24 60" stroke="white" stroke-width="3"/>',
     '<path d="M17 49L42 60V49L17 60Z" fill="#153441"/><circle cx="30" cy="55" r="3"/>',
     '<path d="M18 48V64M42 48V64" stroke-width="5"/>',
     '<path d="M31 46L34 52L42 53L36 57L38 64L31 60L24 64L26 57L20 53L28 52Z"/>',
     '<circle cx="16" cy="55" r="3.4"/><circle cx="30" cy="59" r="3.4"/><circle cx="44" cy="55" r="3.4"/>',
   ][id % 5]
 }
 <g stroke="#182c31" stroke-width="2.2" stroke-linecap="round">${range(1 + (Math.floor(id / 5) % 4))
   .map((x) => `<path d="M${42 + x * 3} 64l-2-5"/>`)
   .join('')}</g></g></svg>`
}
export function describe(v) {
  const style = Math.floor(v / 20)
  return [
    ['scarf', 'bow tie', 'braces', 'star badge', 'polka dots'][v % 5],
    (Math.floor(v / 5) % 4) + 1 + ' bars',
    style % 2 ? 'cap' : 'bare head',
    style % 4 >= 2 ? 'glasses' : 'no glasses',
    style >= 4 ? 'curls' : 'straight hair',
  ].join(', ')
}
function people(g) {
  return grid(
    g.n,
    g.b.map((v, i) =>
      cell(
        'face',
        v,
        face(v),
        (g.seen?.includes(v) ? 'visited ' : '') +
          (g.misses.includes(v) ? 'absent ' : '') +
          (g.tip === Math.floor(i / g.n) ? 'guide' : ''),
        'Portrait ' + (i + 1) + ', ' + describe(v),
      ),
    ),
    'crowd',
  )
}
export function field(g) {
  return [carousel, sky, mail, railway, shelf, logic, files, shipping, clocksBoard, people][g.id](g)
}

export const starsHTML = (v = 0) =>
  `<span class="stars">${[1, 2, 3].map((j) => `<i class="${j <= v ? 'bright' : ''}">${icon('star', 16)}</i>`).join('')}</span>`
export function manual(g) {
  if (g.blocks)
    return 'Free every parcel by hitting it or knocking it down. Drag on the pad and lift to fire. Right goes farther, up flies higher. Slide off to cancel. Break glass or wood under a tower. Red charges chain together. Steel deflects shots. Save your single Blast for a cluster. Break five supports in one launch for a bonus shot once per level.'
  const text = g.lineup
    ? 'Match the portrait. People stay in place between tickets.'
    : games[g.id][3]
  if (g.edition >= 3)
    return (
      text +
      ' ' +
      [
        'A 2×2 square makes a Porter (P). Tap to send it to the ring or drag it to a goal. Swap it with a label to carry the blast. Tape stays put. Clear beside a paper seal or match through brass. Each clasp takes one wave.',
        'A striped awning shields a parcel. Collect the ringed package to open it for your next flight. The grey line shows your previous path.',
        'Pick up the red case and deliver it to the folder for three extra marks. The gate opens while your train covers ▣. Set speed in Upgrades.',
        'Open ends have white dots. Hold to pin or release a tile. Swipe left to reverse. The hospital H must stay connected without the striped link. Meet any posted distance limit.',
        'Drag slowly to preview the next arrival. A new tile merges only once per swipe. Look for the gold shelf on delivery orders.',
        'Checking a square moves that item to its new owner. Hints highlight the relevant clues. Revising a claim is free.',
        'Both brass clips must clear together. The small shape marked Next is the largest file coming in the next tray.',
        'Tap the slide count to set a bookmark or return to it. The first hint highlights shortest openings free. Ask again for the direction.',
        'Each step takes one beat. A dashed gold square shows where gold goes next. Tap blue to wait. Tap any numbered beat to redo it. When there’s a gate, gold must step on ▣ one beat before blue enters Ⅱ.',
        'Hold a portrait to inspect it. When a ticket shows a neighbor, choose the indicated seat in the same row. Four misses reveal a row.',
      ][g.id]
    )
  return (
    text +
    [
      ' Gold tape needs a match on its space. Two strips take two clears.',
      ' A parcel glows when it is on the planned path. Tailwinds stretch your arc and headwinds shorten it.',
      ' One postmark per delivery. A red stamp counts twice. Bumping a parcel stops the clock and folds your tail.',
      ' The signal travels along every connected track.',
      ' Each new tile is shown before it arrives.',
      ' Every column and every row has one match. The file closes automatically.',
      ' Clear multiple lines together for a faster finish. Tap a file and its first square as an alternative.',
      ' The number beside Par is the fewest slides needed.',
      ' Drag again from the start to change a route. Finish before the last tick.',
      g.twins ? ' Only one pair matches.' : ' Look closely at the shape of the hair.',
    ][g.id]
  )
}
export function advice(g, running) {
  if (g.blocks)
    return g.shell
      ? 'Blast breaks a whole cluster. Drag to aim and lift to fire.'
      : 'Free the parcels. Drag on the pad, lift to fire. Red charges explode.'
  if (g.edition >= 3) {
    if (g.id === 0) {
      if (g.level === 5 && !g.steps) return 'Swap P and ↔ to fly a whole line.'
      if (g.b.some((v) => v >= 50)) return 'Tap P for the ring or drag to a goal.'
      if (g.level === 2 && !g.steps) return 'Swipe the center camera right for a 2×2.'
      if (g.locks.includes(-1)) return 'Clear beside the white paper seals.'
      if (g.locks.some(Boolean)) return 'Match through brass · Two bars need two hits.'
      if (!g.tape.some(Boolean)) return 'Match 3 · Four in a square makes a Porter.'
    }
    if (g.id === 1 && g.shut) return 'Get the ringed parcel to raise the awning.'
    if (g.id === 2) {
      if (g.night && !g.express)
        return g.cargo
          ? 'Night mail · Red case to the folder'
          : 'Night mail · Collect the red case too.'
      if (g.cargo) return 'Take the red case to the folder · +3 marks'
      if (g.pace === 2) return 'Step mode · Swipe once per street.'
      if (g.gate != null && !g.express) return 'Tail on ▣ opens Ⅱ · Red bag to folder +3'
    }
    if (g.id === 3) {
      if (g.station != null) {
        const d = service(g).journey
        return (
          (g.closure ? 'H without striped link' : 'Express to H') +
          ' · ' +
          (d === Infinity ? 'offline' : d + ' stops') +
          (g.limit !== 99 ? ' / ' + g.limit + ' max' : '')
        )
      }
      return 'Tap to turn · Hold to pin · Swipe left to reverse'
    }
    if (g.id === 6 && g.leftClip) return 'Clear both brass clips in one placement.'
    if (g.id === 7) return 'Slide red right · Tap Slides to bookmark.'
    if (g.id === 8 && g.handOff && !g.replay)
      return 'Gold on ▣ at beat ' + g.handOff + ' opens Ⅱ on ' + (g.handOff + 1) + '.'
    if (g.id === 8 && g.door != null) return 'Gold on ▣ opens Ⅱ for blue next beat.'
    if (g.id === 9 && g.neighbor >= 0)
      return 'Find the person immediately ' + g.side + ' of this one.'
  }
  const tape = g.id === 0 && g.tape.some(Boolean)
  return [
    tape
      ? 'Clear the gold tape and meet the quota.'
      : 'Swipe to match 3. Four makes an express label.',
    'Drag on the pad to aim. Lift to fly.',
    running ? 'Swipe or drag to steer. Tap to pause.' : 'Swipe to start. Change speed in Upgrades.',
    'Tap to rotate. Connect all stops to the red van.',
    g.bay >= 0
      ? 'Slide a ' + g.target + ' onto the gold shelf.'
      : 'Merge equals to ' + g.target + '. Every swipe adds a tile.',
    'Tap once for ×, twice for ✓, again to clear.',
    g.flags?.length
      ? 'Clear flagged spaces and complete lines.'
      : 'Drag files to fill complete rows or columns.',
    'Slide the red case out through the right side.',
    (g.replay
      ? '2. Reach blue’s clock. Avoid gold. Tap blue to wait.'
      : '1. Drag from the center to the gold clock. No diagonals.') +
      (g.keys?.[+g.replay] >= 0 ? ' Get the key first.' : ''),
    g.twins
      ? 'Two portraits are identical. Tap either twin.'
      : g.lineup
        ? 'Find the portrait · Hold to inspect.'
        : 'Tap the person who matches the portrait.',
  ][g.id]
}
export function stats(g) {
  const { score: q, target: t, steps: n, par } = g
  const pair = (a, title, value, b, v) =>
    `<div class="objective">${a}<span><small>${title}</small><b>${value}</b></span></div><div class="case-counter"><small>${b}</small><b>${v}</b></div>`
  const ratio = (a, b) => fmt(a) + ' <i>/ ' + fmt(b) + '</i>'
  switch (g.id) {
    case 0:
      return pair(
        sprite(g.wanted < 0 ? 6 : g.wanted),
        g.wanted < 0 ? 'Sort items' : 'Collect',
        ratio(q, t) +
          (g.tape.some(Boolean) || g.locks?.some(Boolean)
            ? ' · ' +
              (g.tape.reduce((s, v) => s + v, 0) +
                (g.locks?.reduce((s, v) => s + Math.abs(v), 0) || 0)) +
              ' layers'
            : ''),
        'Moves',
        g.left,
      )
    case 1:
      return pair(
        sprite(6),
        g.wind ? (g.wind < 0 ? 'Tailwind' : 'Headwind') : 'Recovered',
        ratio(q, g.blocks ? g.target : q + g.parcels.length),
        'Flights',
        g.left,
      )
    case 2:
      return (
        pair(
          sprite(8),
          g.night ? 'Night mail' : 'Deliveries',
          ratio(q, t),
          g.night ? 'Streets' : 'Postmarks',
          g.night ? n : '+' + g.bonus,
        ) + '<span class="steering"></span>'
      )
    case 3:
      return pair(sprite(9), 'Connected', ratio(network(g).size, g.b.length), 'Turns', n)
    case 4:
      return pair(
        sprite(tiers[Math.log2(t) - 1]),
        'Make ' + t,
        'Best ' + Math.max(...g.b),
        'Next',
        g.next,
      )
    case 5:
      return pair(sprite(10), 'Assigned', ratio(g.b.filter((x) => x >= 0).length, g.n), 'Moves', n)
    case 6:
      return (
        pair(sprite(11), 'Lines', ratio(q, t), 'Flags', g.flags.length + (g.leftClip ? 2 : 0)) +
        (g.edition >= 3 ? '<span class="incoming">Next' + piece(nextFolder(g)) + '</span>' : '')
      )
    case 7:
      return pair(sprite(0), g.bookmark ? 'Slides · saved' : 'Slides', n, 'Par', par)
    case 8:
      return pair(
        sprite(12),
        'Route ' + (g.replay ? 2 : 1),
        g.replay ? 'Blue clock' : 'Gold clock',
        'Ticks',
        g.turns - (g.replay ? g.echo : g.path).length,
      )
    case 9:
      return pair(
        g.twins ? sprite(10) : face(g.neighbor >= 0 ? g.neighbor : g.find),
        g.twins ? 'Find the twins' : g.neighbor >= 0 ? 'One seat ' + g.side : 'Find this person',
        ratio(q, t),
        'Misses left',
        g.left,
      )
  }
}
export function levelMap(s, i, c) {
  const last = s.wins[i],
    wins = s.stars[i],
    group = range(12).map((k) => k + 12 * c)
  return `<div class="chapnav">${btn('map-' + (c - 1), icon('chevron-left'), 'sub', c ? 'aria-label="Previous chapter"' : 'disabled')}<span><small>Chapter ${c + 1}/10 · ★ ${group.reduce((a, k) => a + (wins[k] || 0), 0)}/36</small><b>${theme(i, c * 12)}</b></span>${btn('map-' + (c + 1), icon('chevron-right'), 'sub', c === 9 ? 'disabled' : 'aria-label="Next chapter"')}</div>
 <div class="atlas">${group.map((k) => btn('level-' + k, `<strong>${k + 1}</strong>${k > last ? icon('lock', 13) : k === last ? 'Play' : starsHTML(wins[k] || 1)}`, k === last ? 'primary' : 'sub', k > last ? 'disabled' : '')).join('')}</div>
 <p class="fine">Replay a file to improve your stars. Your current case stays saved. Every win opens the next level, whatever your rating.</p>`
}
export function postalPanel(s) {
  const p = s.postal
  return (
    btn('pace', 'Pace · ' + ['Normal', 'Relaxed', 'One step per swipe'][p.pace ?? 0], 'sub wide') +
    `<p><b>${fmt(Math.floor(p.ink))} postmarks</b> · ${p.delivered} deliveries · ${p.ranks[0] * 6}/hour</p><p class="fine">File routes to bank your earnings. These upgrades stay after retirement.</p>` +
    (p.times
      ? '<p class="fine">Night mail · Optional circuits for personal records. Your day shift stays saved.</p>' +
        p.times
          .map((v, i) =>
            btn(
              'night-' + i,
              ['Waterfront', 'High street', 'Central station'][i] +
                (v ? ' · Best ' + v : ' · Ride'),
              'sub wide',
            ),
          )
          .join('')
      : p.ranks[0]
        ? btn(
            'restorepost',
            'Restore night branch · 60 marks<small>Open three optional express routes</small>',
            'sub wide',
            p.ink < 60 ? 'disabled' : '',
          )
        : '') +
    upgrades
      .map(([name, desc, max], j) =>
        btn(
          'invest-' + j,
          `<span>${name} · ${p.ranks[j]}/${max}<small>${desc}</small></span>${p.ranks[j] === max ? 'Max' : icon('stamp', 17) + price(s, j)}`,
          'sub spread wide',
          price(s, j) > p.ink || p.ranks[j] >= max ? 'disabled' : '',
        ),
      )
      .join('')
  )
}
export function playView(g, history, postal, running = false, practice = false) {
  const name = games[g.id][2],
    ch = g.chapter
  const link = (act, ico, label, extra = '') => btn(act, icon(ico, 19) + label, 'aux', extra)
  return `<article class="scene game${g.id}" style="--place:url(art/cases/s${backdrop(g)}.webp)">
 <div class="focusbar">${btn('tab-departments', icon('chevron-left', 24), '', 'aria-label="Save and return to departments"')}<strong>${name}</strong>${btn('rules', icon('circle-help', 22), '', 'aria-label="How to play"')}</div>
 <div class="gamebody">
 <div class="filehead">
 <div class="filetitle"><h1>${theme(g.id, g.level)}</h1>${btn('map-' + ch, icon('grid-3x3', 16) + (practice ? (g.night ? 'Night ' : 'Replay ') : g.level >= levels ? 'Encore ' : 'Level ') + (g.level + 1) + icon('chevron-right', 16), 'levelpill')}</div>
 <div id="caseStats" ${g.id === 7 ? 'data-a="bookmark" role="button" tabindex="0"' : ''}>${stats(g)}</div>
 <div class="cue" role="status">${g.note || advice(g, running)}</div>
 </div>
 <div class="surface" id="surface">${field(g)}</div>
 <div class="caseactions">
 ${g.id === 2 ? link('postshop', 'stamp', fmt(Math.floor(postal.ink)) + ' · Upgrades') : link('undo', 'undo-2', 'Undo', history ? '' : 'disabled')}
 ${g.id === 2 ? link('pause', running ? 'pause' : 'play', running ? 'Pause' : postal.pace === 2 ? 'Step' : 'Run') : link('g-hint', 'lightbulb', 'Hint')}
 ${link('restart', 'rotate-ccw', 'Restart')}
 </div></div></article>`
}
