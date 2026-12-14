import { shiftNumber } from './paperwork.js'
import { animate, element, flecks, moving, punch, resist, transient, timeline } from './motion.js'
import { service } from './lessons.js'
import { network } from './puzzles.js'
import { gateOpen } from './routes.js'
const $ = (s) => document.querySelector(s)
const all = (s) => [...document.querySelectorAll(s)]

function glow(el, delay = 0) {
  animate(el, [{ boxShadow: 'inset 0 0 0 3px #ffe195, inset 0 0 24px #fbd970aa' }, {}], 280, delay)
}
export function stamp(value, taps, { knock, chime }) {
  const triple = taps % 10 === 0,
    desk = $('.deskart')
  knock('ink')
  if (triple) {
    knock('wood', 45)
    chime(659, 58)
    chime(988, 125)
  }
  if (!moving()) {
    desk.querySelector('.stamped')?.remove()
    const mark = element(desk, 'stamped', (triple ? 'Triple! ' : '') + value)
    setTimeout(() => mark.remove(), 500)
    return
  }
  const previous = desk.querySelectorAll('.stamped')
  if (previous.length >= 3) previous[0].remove()
  const tilt = [-7, 4, -4][taps % 3]
  const mark = element(
    desk,
    'stamped' + (triple ? ' triple' : ''),
    (triple ? 'Triple! ' : '') + value,
  )
  mark.style.left = 10 + (taps % 3) * 8 + '%'
  mark.style.rotate = tilt + 'deg'
  transient(
    mark,
    [
      { scale: '1.3', opacity: 0 },
      { scale: '.94 .85', opacity: 1, offset: 0.06 },
      { scale: '1', offset: 0.17 },
      { translate: '0 -8px', opacity: 1, offset: 0.58 },
      { translate: '8px -34px', opacity: 0 },
    ],
    triple ? 740 : 555,
  )
  animate(
    $('.stampbtn svg'),
    [
      { translate: '0 -4px' },
      { translate: '0 4px', scale: '1.12 .78', offset: 0.19 },
      { translate: '0 -2px', offset: 0.56 },
      { translate: '0 0' },
    ],
    150,
  )
  punch($('#done'), triple ? 1.25 : 0.65, 40)
  flecks(desk, 17, 62, triple ? 10 : 4, triple ? '#ffbd32' : '#fff7d9', 20)
  if (triple) glow($('.figures'))
}
export function purchase(target, { knock, chime }) {
  knock('metal')
  chime(659, 55)
  const row = $(target)?.closest('.station')
  if (row) {
    glow(row)
    animate(
      row.querySelector('.badge'),
      [
        { rotate: '-19deg', scale: '.82' },
        { rotate: '6deg', scale: '1.09' },
        { rotate: '0deg', scale: '1' },
      ],
      235,
    )
    punch(row.querySelector('small'), 1.2)
  }
  all('.figures>div:nth-child(n+2) strong').forEach((el, k) => punch(el, 0.8, 70 + 45 * k))
}
export function promotion({ knock, chime }) {
  const hero = $('.hero')
  if (!hero) return
  knock('ink')
  ;[523, 659, 784, 1047].forEach((v, i) => chime(v, 65 + i * 75))
  animate(
    $('.deskart>img'),
    [
      { opacity: 0.3, scale: '1.05' },
      { opacity: 1, scale: '1' },
    ],
    425,
  )
  flecks($('.deskart'), 49, 39, 15, '#ffcc66', 90)
  all('.station .badge').forEach((el, i) => punch(el, 1.6, 125 + i * 54))
}
export function award(modal, rating, { knock, chime }) {
  knock('paper')
  animate(
    modal.querySelector('h2'),
    [
      { translate: '0 -8px', opacity: 0.5 },
      { translate: '0 2px', offset: 0.57 },
      { translate: '0 0' },
    ],
    205,
  )
  animate(
    modal.querySelector('.receipt'),
    [
      { opacity: 0, translate: '0 -7px' },
      { opacity: 1, translate: '0 2px', offset: 0.7 },
      { translate: '0 0' },
    ],
    225,
    120,
  )
  for (let i = 0; i < rating; i++) chime([523, 659, 784][i], 130 + i * 110)
  if (rating === 3) {
    chime(1047, 435)
    flecks(modal.querySelector('.rating'), 50, 66, 12, '#e79827', 335)
  }
}

// Previous shelves are detached at render. Reuse the actual sprites for
// the incoming collisions so even rapid swipes never block the next move.
function forge(g, old, fx, tiles, dir, { knock, chime }) {
  const board = $('.foundry')
  if (!fx) {
    resist(board, dir % 2 === 0)
    knock('soft')
    return
  }
  const ms = 105
  knock(fx.merges.length ? 'metal' : 'wood', ms - 12)
  if (fx.merges.length) chime(350 + Math.log2(Math.max(...g.b)) * 48, ms + 12)
  if (!tiles || !moving()) return
  const cells = [...board.querySelectorAll('[data-cell]')]
  const targets = new Set()
  const moves = [...fx.tracks]
  for (const i of fx.merges)
    if (old.b[i] > 0 && !moves.some(([from]) => from === i)) moves.push([i, i])
  const positions = cells.map((el) => [
    el.offsetLeft,
    el.offsetTop,
    el.offsetWidth,
    el.offsetHeight,
  ])
  for (const [from, to] of moves) {
    const el = tiles[from],
      [x, y, w, h] = positions[from],
      [endX, endY] = positions[to]
    targets.add(to)
    el.removeAttribute('data-cell')
    el.classList.remove('bay', 'preview')
    el.removeAttribute('data-arrival')
    el.setAttribute('aria-hidden', 'true')
    el.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;pointer-events:none;z-index:2`
    board.append(el)
    transient(
      el,
      [{ transform: 'none' }, { transform: `translate(${endX - x}px,${endY - y}px)` }],
      ms,
      0,
      'cubic-bezier(.33,.07,.63,1)',
    )
  }
  for (const i of targets) {
    const merge = fx.merges.includes(i)
    animate(cells[i], [{ opacity: 0 }, { opacity: 0, offset: 0.96 }, { opacity: 1 }], ms)
    if (merge) {
      punch(cells[i], 1.32, ms)
      flecks(cells[i], 50, 44, 5, '#ffb53c', ms)
    }
  }
  animate(
    cells[fx.fresh],
    [
      { opacity: 0, scale: '.56' },
      { opacity: 1, scale: '1.08', offset: 0.65, easing: 'ease-in-out' },
      { scale: '.98', offset: 0.86, easing: 'ease-out' },
      { scale: '1' },
    ],
    230,
    ms,
    'linear',
  )
}
function connect(g, old, act, x, { knock, chime }) {
  const el = all('.railway button')[x]
  if (act === 'pin' && !g.fixed.includes(x)) {
    punch(el.querySelector('.pin') || el, 0.8)
    knock('ink')
    return
  }
  if (old.b[x] === g.b[x]) {
    resist(el)
    knock('soft')
    return
  }
  const dir = act === 'reverse' ? 1 : -1
  animate(
    el.querySelector('.track'),
    [90 * dir, -5 * dir, 1.4 * dir, 0].map((deg, i) => ({
      transform: `rotate(${deg}deg)`,
      offset: [0, 0.59, 0.79, 1][i],
    })),
    182,
  )
  knock('metal', 80)
  const previous = network(old),
    { dist } = service(g)
  const cells = all('.railway button')
  let count = 0
  dist.forEach((d, i) => {
    if (previous.has(i)) return
    count++
    const delay = 88 + Math.min(210, Math.max(0, d - (dist[x] || 0)) * 28)
    glow(cells[i], delay)
    punch(cells[i].querySelector('i'), 1.25, delay)
  })
  if (count) chime(540 + Math.min(8, count) * 44, 114)
  if (count > 3) chime(988, 195)
}
function pencil(g, act, x, y, { knock, chime }) {
  if (act === 'clue') {
    animate(all('.cluelist button')[x], [{ translate: '-3px 0' }, { translate: '0 0' }], 145)
    knock('paper')
    return
  }
  const cell = $('[data-mark="' + (x * g.n + y) + '"]')
  if (!cell) return
  if (g.replace != null) {
    resist(cell)
    knock('soft')
    return
  }
  const lines = cell.querySelectorAll('svg path')
  lines.forEach((p, i) => {
    const length = p.getTotalLength()
    animate(
      p,
      [
        { strokeDasharray: String(length), strokeDashoffset: length },
        { strokeDasharray: String(length), strokeDashoffset: 0 },
      ],
      125,
      i * 50,
      'ease-in-out',
    )
  })
  if (cell.classList.contains('matched')) {
    knock('ink')
    chime(494, 50)
    punch(cell, 0.77)
    all('.logicgrid button').forEach((el, k) => {
      if (el !== cell && (Math.floor(k / g.n) === x || k % g.n === y))
        animate(
          el,
          [{ background: '#fbefbc' }, {}],
          160,
          Math.min(100, Math.abs((k % g.n) - y + Math.floor(k / g.n) - x) * 28),
        )
    })
  } else knock('paper')
}
function crate(g, old, x, drag, { knock }) {
  const box = g.boxes[x],
    el = $('[data-crate="' + x + '"]')
  const delta = (box.p - old.boxes[x].p) / box.step
  const remaining = delta - (drag || 0),
    axis = box.step === 1 ? 'X' : 'Y'
  const ms = drag == null ? 150 + Math.abs(delta) * 21 : 135
  const recoil = -Math.sign(delta) * Math.min(3, Math.abs(delta) * 1.65)
  const arrive = drag == null ? 0.65 : 0.34
  animate(
    el,
    [
      {
        transform: `translate${axis}(${(-remaining * 100) / box.len}%)`,
        easing: 'cubic-bezier(.4,0,.75,.7)',
      },
      { transform: 'none', offset: arrive },
      { transform: `translate${axis}(${recoil}px)`, offset: arrive + 0.17 },
      { transform: 'none' },
    ],
    ms,
  )
  knock('wood', ms * arrive)
  if (box.len === 3 || x === 0) knock('soft', ms * arrive + 26)
}
export function tick() {
  const el = all('.ticks:last-child .filled').at(-1)
  punch(el, 1.5)
}
function clock(g, old, act, { knock, chime }) {
  if (act === 'trim' || act === 'rewind') {
    knock('paper')
    animate($('.paths'), [{ opacity: 0.38 }, { opacity: 1 }], 185)
    return
  }
  if (g.steps === old.steps) {
    knock('soft')
    resist($('.ticks:last-child'))
    return
  }
  knock('metal')
  if (g.replay !== old.replay || g.end) chime(g.end ? 880 : 659, 65)
  if (g.door != null && gateOpen(g, g.echo.length) && !gateOpen(old, old.echo.length)) {
    glow($('.shutter'))
    chime(988, 85)
  }
  tick()
  if (act === 'trace' || g.replay !== old.replay) {
    punch($('.token.gold'))
    punch($('.token.blue'))
    return
  }
  const token = (g, blue) =>
    blue
      ? (g.echo.at(-1) ?? g.first)
      : g.replay
        ? (g.path[Math.min(g.echo.length, g.path.length) - 1] ?? g.first)
        : (g.path.at(-1) ?? g.first)
  const pitch = $('.times').clientWidth / g.n
  for (const blue of g.replay ? [true, false] : [false]) {
    const from = token(old, blue),
      to = token(g, blue)
    const dx = ((from % g.n) - (to % g.n)) * pitch,
      dy = (Math.floor(from / g.n) - Math.floor(to / g.n)) * pitch
    const el = $(blue ? '.token.blue' : '.token.gold')
    if (from === to) punch(el, 1.45)
    else
      animate(
        el,
        [{ translate: `${dx}px ${dy}px` }, { translate: '0 0', offset: 0.8 }, { translate: '0 0' }],
        125,
      )
  }
}
export function mail(g, old, moved, delay, { knock, chime }) {
  const cells = $('.mailgrid')?.children
  if (!cells) return
  if (!moved) {
    resist(cells[g.body[0]], g.dir % 2 === 0)
    knock('wood')
    return
  }
  const ate = g.score > old.score
  const ms = g.pace === 2 ? 128 : Math.min(delay * 0.84, 210)
  if (ate) {
    chime(g.score - old.score === 2 ? 930 : 730, ms * 0.6)
    knock('paper', ms * 0.53)
  } else if (g.express !== old.express) chime(880, ms * 0.55)
  else if (g.dir !== old.dir) knock('soft')
  if (!moving()) return
  const n = g.n
  for (let k = 0; k < g.body.length; k++) {
    const dest = g.body[k],
      from = old.body[k],
      cell = cells[dest]
    if (from == null) {
      punch(cell)
      continue
    }
    const d = from - dest
    const x = (from % n) - (dest % n),
      y = Math.floor(from / n) - Math.floor(dest / n)
    // Wrap by one square through the edge, never across the map.
    const dx = Math.abs(x) > 1 ? -Math.sign(x) : x,
      dy = Math.abs(y) > 1 ? -Math.sign(y) : y
    if (d)
      animate(
        cell,
        [{ translate: `${dx * 100}% ${dy * 100}%` }, { translate: '0 0' }],
        ms,
        0,
        'cubic-bezier(.22,.35,.45,1)',
      )
  }
  if (ate) {
    punch(cells[g.body[0]].querySelector('img'), 1.35, ms * 0.62)
    punch($('.objective b'), 1, ms * 0.65)
    const letter = old.food.find((f) => !g.food.some((v) => v.p === f.p))
    const at = letter?.p ?? g.body[0]
    const head = g.body[0]
    const slip = element($('.mailgrid'), 'pickedLetter')
    const dx = (head % n) - (at % n),
      dy = Math.floor(head / n) - Math.floor(at / n)
    slip.style.cssText = `position:absolute;left:${((at % n) * 100) / n}%;top:${(Math.floor(at / n) * 100) / n}%;height:${100 / n}%;width:${100 / n}%;z-index:5;pointer-events:none`
    const img = new Image()
    img.src = 'art/cases/p' + (letter?.value === 2 ? 15 : 8) + '.webp'
    img.alt = ''
    slip.append(img)
    const magnet = Math.abs(dx) + Math.abs(dy) === 1
    transient(
      slip,
      [
        { transform: 'scale(1)' },
        { transform: 'translateY(-12%) rotate(8deg)', offset: 0.5 },
        {
          transform: `translate(${magnet ? dx * 100 : 0}%,${magnet ? dy * 100 : 0}%) scale(.2)`,
          opacity: 0,
        },
      ],
      ms * 0.74,
    )
    flecks(
      $('.mailgrid'),
      (((at % n) + 0.5) * 100) / n,
      ((Math.floor(at / n) + 0.5) * 100) / n,
      5,
      '#ffeaa3',
      ms * 0.53,
    )
  }
}
export function afterMove(g, old, act, x, y, drag, fx, tiles, sound) {
  const { knock, chime } = sound
  if (act === 'hint') {
    chime(620)
    glow($('.guide'))
    return
  }
  switch (g.id) {
    case 0:
      if (g.steps === old.steps) {
        if (g.sel >= 0) {
          punch($('.gem.lit img'))
          knock('paper')
        } else if (g.locks?.[x]) {
          resist(all('.gem')[x])
          knock('soft')
        }
      }
      break
    case 1:
      if (act === 'aim') knock('paper')
      break
    case 3:
      connect(g, old, act, x, sound)
      break
    case 4:
      forge(g, old, fx, tiles, x, sound)
      break
    case 5:
      pencil(g, act, x, y, sound)
      break
    case 6:
      if (!fx) {
        if (act === 'select') {
          punch($('.trays .selected .poly'))
          knock('paper')
        } else {
          resist($('.trays'))
          knock('soft')
        }
      } else {
        const squares = all('.paperfile')
        for (const i of fx.placed)
          if (!fx.clear.includes(i)) punch(squares[i].querySelector('i'), 0.8)
        if (old.tray.filter((v) => v >= 0).length === 1)
          all('.trays .poly').forEach((el, i) =>
            animate(
              el,
              [
                { translate: '0 9px', opacity: 0, easing: 'ease-out' },
                { translate: '0 -2.5px', opacity: 1, offset: 0.62, easing: 'ease-in-out' },
                { translate: '0 0', opacity: 1 },
              ],
              240,
              40 * i,
              'linear',
            ),
          )
      }
      break
    case 7:
      if (g.steps !== old.steps) crate(g, old, x, drag, sound)
      break
    case 8:
      clock(g, old, act, sound)
      break
    case 9:
      if (g.score > old.score) {
        chime(820)
        animate(
          $('.objective>svg'),
          [
            { translate: '0 -6px', rotate: '-7deg', opacity: 0.4 },
            { translate: '0 1px', rotate: '2deg', opacity: 1 },
            { translate: '0 0', rotate: '0deg' },
          ],
          211,
        )
        if (g.twins)
          all('.crowd button').forEach((el, i) =>
            animate(el, [{ opacity: 0.5 }, { opacity: 1 }], 130, Math.floor(i / g.n) * 18),
          )
      } else {
        resist($('.crowd [data-cell="' + x + '"] svg'))
        knock('soft')
      }
      break
  }
  if (g.score > old.score || (g.id === 3 && network(g).size > network(old).size))
    punch($('.objective b'), 1.18)
}

export function shift(modal, sound) {
  const report = modal.querySelector('.shiftReport')
  if (!report || !moving()) return
  const nums = [...report.querySelectorAll('[data-total]')]
  const bars = [...report.querySelectorAll('[data-from]')]
  const stamp = report.querySelector('.inkMark')
  const update = (t) => {
    const progress = 1 - (1 - Math.min(1, t * 1.3)) ** 3
    nums.forEach((el, i) => (el.textContent = shiftNumber(progress * Number(el.dataset.total), i)))
    bars.forEach((el) => {
      const { from, to } = el.dataset
      el.style.width = (+from + (to - from) * progress) * 100 + '%'
    })
  }
  update(0)
  const impact = animate(
    stamp,
    [
      { opacity: 0, transform: 'rotate(-14deg) scale(2)' },
      { opacity: 1, transform: 'rotate(-7deg) scale(.9)', offset: 0.55 },
      { transform: 'rotate(-5deg) scale(1.06)', offset: 0.8 },
      {},
    ],
    380,
    820,
  )
  let skip = false
  function finish() {
    skip = true
    impact?.cancel()
    update(1)
    report.removeEventListener('click', finish)
  }
  report.addEventListener('click', finish)
  let hit = false
  timeline(1220, (t) => {
    if (!modal.open || !report.isConnected || skip) return
    update(t)
    if (stamp && t > 0.83 && !hit) {
      hit = true
      sound.knock('ink')
      sound.chime(784, 70)
    }
  }).then(finish)
}
export function discovery({ knock, chime }) {
  knock('paper')
  chime(659, 60)
  chime(988, 190)
  punch($('.counter .relic'), 2)
}
export function retirement({ knock, chime }) {
  knock('wood', 120)
  chime(1318, 465)
  animate(
    $('.figures'),
    [
      { transform: 'translateY(20%)', opacity: 0.65 },
      { transform: 'translateY(-3%)', offset: 0.72 },
      {},
    ],
    540,
  )
}
