import { showFlight } from './demolition.js'
import { driveRoute } from './lessons.js'
import { carousel, sky } from './play.js'
import { trajectory, touches } from './routes.js'
import { animate, element, flecks, moving, punch, resist, timeline, transient } from './motion.js'

const $ = (sel) => document.querySelector(sel)
const xy = (i) => [100 * (((i % 7) + 0.5) / 7), 100 * ((Math.floor(i / 7) + 0.5) / 7)]
const paint = (g, f) => {
  const board = $('.carousel')
  board.outerHTML = carousel({ ...g, ...f, tip: null, gone: null })
  return $('.carousel')
}

async function dispatch(f, items, chime) {
  if (!f.stops?.length) return
  for (const [i, j] of f.stops.entries()) {
    const from = items[f.origins[i]].getBoundingClientRect(),
      to = items[j].getBoundingClientRect()
    const x = from.left - to.left,
      y = from.top - to.top
    const tag = element(items[j], 'dispatch', 'P')
    const source = items[f.origins[i]].querySelector('b')
    if (source) source.style.visibility = 'hidden'
    items[j].style.zIndex = 6
    transient(
      tag,
      [
        { transform: `translate(${x}px,${y}px) rotate(-12deg)` },
        {
          transform: `translate(${x / 2}px,${y / 2 - 28}px) rotate(10deg) scale(1.3)`,
          offset: 0.47,
        },
        { transform: 'translate(0,0) scale(.88)', offset: 0.86 },
        { transform: 'scale(1)' },
      ],
      200,
      0,
      'ease-in-out',
    )
  }
  chime(988)
  await timeline(191)
}

const contact = 0.64
const columnDelay = 2

// Map source slots back onto the settled board. Travel the luggage and
// its labels together. Floor tape and surviving clasps never travel.
function rain(board, f, ms) {
  const items = board.querySelectorAll('.gem')
  const gone = new Set(f.gone),
    moves = new Map()
  f.drop.forEach((rows, i) => {
    if (!gone.has(i) || f.created[i] != null) moves.set(i + 7 * rows, { rows, label: f.created[i] })
  })
  const pitch = items[7].offsetTop - items[0].offsetTop
  for (let i = 48; i >= 0; i--) {
    const item = items[i]
    const move = moves.get(i)
    let rows = move?.rows
    if (!move) {
      // Refills enter in order, including gaps beneath a pinned item.
      rows = 1
      for (let k = i + 7; k < 49 && !moves.has(k); k += 7) rows++
      for (let k = i - 7; k >= 0 && !moves.has(k); k -= 7) rows++
    }
    if (!rows && !move?.label) continue
    const y = -(rows || 0) * pitch
    const rebound = rows ? Math.min(6, pitch * 0.083 + (rows - 1) * 0.45) : 2
    const delay = (i % 7) * columnDelay
    item.style.zIndex = move && !rows ? '3' : '2'
    const frames = [
      {
        transform: `translateY(${y}px) scale(${move?.label ? 0.45 : 1})`,
        opacity: move ? 1 : 0,
        easing: 'cubic-bezier(.33,0,.67,.33)',
      },
      { opacity: 1, offset: 0.22 },
      { transform: 'translateY(1px) scale(1.07,.90)', offset: contact, easing: 'ease-out' },
      {
        transform: `translateY(-${rebound}px) scale(.98,1.04)`,
        offset: 0.81,
        easing: 'ease-in',
      },
      { transform: 'none' },
    ]
    for (const part of item.querySelectorAll('img,b')) animate(part, frames, ms, delay, 'linear')
    if (move?.label)
      flecks(board, ...xy(i), 6, move.label >= 50 ? '#80ffed' : '#ffc458', ms * contact + delay)
  }
}

function strike(board, f, items, ms) {
  const hit = f.hits || f.gone
  const targets = new Set(f.gone)
  const blasts = f.blasts ?? f.gone.map((i) => [i, Math.floor(f.b[i] / 10)])
  for (const [i, special] of blasts) {
    if (special === 4) {
      const burst = element(items[i], 'squareBurst')
      transient(
        burst,
        [
          { scale: '.4', opacity: 0.4 },
          { scale: '2.92', opacity: 1, offset: 0.61 },
          { scale: '3', opacity: 0 },
        ],
        ms,
      )
    }
    if (special > 0 && special <= 3) {
      const [x, y] = xy(i)
      for (const axis of [1, 2])
        if (special & axis) {
          const line = element(board, 'sweep ' + (axis === 1 ? 'across' : 'down'))
          line.style[axis === 1 ? 'top' : 'left'] = (axis === 1 ? y : x) + '%'
          line.style.transformOrigin = `${x}% ${y}%`
          transient(
            line,
            [
              { scale: '.04', opacity: 0.5 },
              { scale: '1', opacity: 0.94, offset: 0.45 },
              { scale: '1', opacity: 0 },
            ],
            ms,
          )
        }
    }
  }
  let sprays = 0
  for (const i of hit) {
    const item = items[i],
      special = f.b[i] >= 10
    if (sprays < 6 && (special || f.locks?.[i] || f.tape[i] || sprays < 2)) {
      flecks(board, ...xy(i), special ? 7 : 4, f.locks?.[i] === -1 ? '#fffbdd' : '#ffc557')
      sprays++
    }
    if (!targets.has(i)) {
      resist(item)
      flecks(item, 50, 45, 4, '#ffcd68')
      continue
    }
    for (const part of item.querySelectorAll('img,b')) {
      animate(
        part,
        [
          { scale: '1' },
          { scale: '1.19 .93', offset: 0.28 },
          { scale: '.35', opacity: 0.85, offset: 0.8 },
          { scale: '0', opacity: 0 },
        ],
        ms,
        0,
        'ease-in',
      )?.effect.updateTiming({ fill: 'forwards' })
    }
  }
}

// Keep cascades readable. Let the player see the landed match before it
// clears, but give control back immediately after the last landing.
export async function sortScene(g, old, x, y, drag, { chime, knock }) {
  if (!g.frames && !g.note.startsWith('Make a line')) return
  if (!moving()) {
    if (g.frames) chime(650)
    else knock('soft')
    return
  }
  const [a, b] = Number.isInteger(y) ? [x, y] : [old.sel, x]
  const cells = document.querySelectorAll('.gem')
  if (a !== b && cells[a] && cells[b]) {
    const invalid = !g.frames
    const ms = invalid ? 146 : drag ? 66 : 92
    const start = cells[a].getBoundingClientRect(),
      end = cells[b].getBoundingClientRect()
    const dx = end.left - start.left,
      dy = end.top - start.top
    for (const [i, d] of [
      [a, 1],
      [b, -1],
    ]) {
      const offset = d === 1 && drag ? drag : '0 0'
      const target = `${dx * d}px ${dy * d}px`
      const frames = [{ translate: offset }, { translate: target }]
      if (invalid) frames.push({ translate: '0 0' })
      for (const part of cells[i].querySelectorAll('img,b'))
        animate(part, frames, ms, 0, 'ease-in-out')
    }
    if (invalid) knock('soft')
    await timeline(ms - 6)
  }
  if (!g.frames || !moving()) return
  let board = paint(g, g.frames[0])
  for (const [j, f] of g.frames.entries()) {
    if (!moving() || !board.isConnected || j >= 10) break
    const items = board.querySelectorAll('.gem')
    await dispatch(f, items, chime)
    const ms = 134
    const big = f.gone.length >= 6
    strike(board, f, items, ms)
    if (big || f.stops?.length) knock('ink')
    chime([440, 554, 659, 880, 1109, 1318][Math.min(5, j)])
    if (j) {
      const count = element(board, 'chainCount', `×${j + 1}`)
      transient(
        count,
        [{ scale: '1.36' }, { scale: '1', offset: 0.4 }, { translate: '0 -7px', opacity: 0 }],
        ms,
      )
    }
    await timeline(ms - 8)
    if (!moving() || !board.isConnected) break
    board = paint(g, g.frames[j + 1])
    const fall = Math.max(260, 280 - j * 5)
    rain(board, f, fall)
    knock('wood', fall * contact + 3 * columnDelay)
    const pause = g.frames[j + 1] && j < 9 ? 40 : 0
    await timeline(fall + 6 * columnDelay + pause)
  }
}

export async function flightScene(g, { knock, chime }, fx) {
  if (g.blocks) {
    if (moving()) await showFlight(g, fx, { knock, chime }, timeline)
    return
  }
  knock('wood')
  if (!moving()) return
  $('#surface').innerHTML = sky(g)
  const path = trajectory(g),
    pod = $('#pod'),
    space = $('.airspace')
  const arc = $('#flightpath')
  const pickups = [...document.querySelectorAll('.delivery')].map((el, i) => ({
    el,
    at: el.classList.contains('caught') ? path.findIndex((p) => touches([p], g.parcels[i])) : -1,
    point: g.parcels[i],
  }))
  const tail = arc.cloneNode(false)
  tail.removeAttribute('id')
  tail.removeAttribute('stroke-dasharray')
  tail.setAttribute('stroke', '#ffb73c')
  tail.setAttribute('stroke-width', 2)
  pod.before(tail)
  arc.setAttribute('opacity', '.4')
  let collected = 0
  await timeline(Math.max(210, path.length * 4.75), (t) => {
    const u = t * (path.length - 1),
      i = Math.floor(u)
    const [x, y] = path[i],
      q = path[i + 1] || path[i],
      p = path[i - 1] || path[i]
    const px = x + (q[0] - x) * (u - i),
      py = y + (q[1] - y) * (u - i)
    const angle = (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI
    const speed = 1 + Math.min(0.29, Math.abs(q[1] - p[1]) * 0.045)
    pod.setAttribute(
      'transform',
      `translate(${px} ${py}) rotate(${angle}) scale(${speed} ${1 / speed})`,
    )
    tail.setAttribute(
      'points',
      path
        .slice(Math.max(0, i - 7), i + 1)
        .concat([[px, py]])
        .join(' '),
    )
    for (const parcel of pickups)
      if (parcel.at >= 0 && parcel.at <= i) {
        parcel.at = -1
        parcel.el.classList.add('delivered')
        const [cx, cy] = parcel.point
        flecks(space, cx, (cy / 78) * 100, 6, '#ffdc56')
        chime(554 * 1.122 ** collected++)
      }
  })
  if (!collected) knock('soft')
  await timeline(72)
}

export async function foldersScene(g, old, y, { knock, chime }) {
  const { placed, clear } = g.fx
  knock('paper')
  if (!clear.length) return
  chime(734, 35)
  if (g.score - old.score > 1) chime(925, 90)
  if (old.leftClip && !g.leftClip) chime(1100, 145)
  if (!moving()) return
  const items = document.querySelectorAll('.paperfile')
  for (const i of placed) {
    items[i].classList.add('pack' + ((Number.isInteger(y) ? y : old.sel) + 1))
    const folder = document.createElement('i')
    items[i].prepend(folder)
    punch(folder)
  }
  const origin = placed[0]
  for (const i of clear) {
    const dx = (i % 7) - (origin % 7),
      dy = Math.floor(i / 7) - Math.floor(origin / 7)
    const delay = 38 + Math.min(85, Math.hypot(dx, dy) * 14)
    const folder = items[i].querySelector('i')
    animate(
      folder,
      [
        { scale: '1' },
        { scale: '1.05', background: '#ffed9c', offset: 0.3 },
        { transform: `translate(${-dx * 3}px,${-dy * 3}px) scaleY(.08)`, opacity: 0 },
      ],
      124,
      delay,
      'ease-in',
    )?.effect.updateTiming({ fill: 'both' })
    if (old.flags.includes(i) || (old.leftClip && old.clip.includes(i)))
      flecks(items[i], 50, 40, 5, '#ffc157', delay)
  }
  await timeline(242)
}

export async function portraitScene(old, x, { knock }) {
  knock('ink')
  if (!moving()) return
  const people = document.querySelectorAll('.crowd button')
  old.b.forEach((v, i) => {
    if (v !== x) return
    const el = people[i]
    el.classList.add('found')
    animate(
      el.querySelector('svg'),
      [
        { transform: 'none' },
        { transform: 'scale(1.04,.91)', offset: 0.2 },
        { transform: 'translateY(-8%) rotate(-4deg)' },
        { transform: 'none' },
      ],
      180,
    )
    flecks(el, 50, 40, 5, '#a3ffe3')
  })
  await timeline(175)
}

// Play back the actual solution, including waits, detours and closed roads.
export async function victory(g, { chime }) {
  if (!moving()) return
  const road = g.id === 3
  const board = $(road ? '.railway' : '.times')
  const routes = road
    ? [driveRoute(g)]
    : [
        [g.first, ...g.path],
        [g.first, ...g.echo],
      ]
  const cells = [...board.querySelectorAll('button')]
  const actors = routes.map((route, j) => {
    const source = board.querySelector(road ? 'img' : j ? '.blue.token' : '.gold.token')
    const actor = source.cloneNode(true)
    actor.classList.add('passenger')
    source.style.visibility = 'hidden'
    actor.style.width = (road ? 74 : 51) / g.n + '%'
    actor.style.height = actor.style.width
    board.append(actor)
    return actor
  })
  const total = Math.max(...routes.map((r) => r.length)) - 1
  $('.cue').textContent = road ? 'All aboard!' : 'Both routes together · Watch the two clocks.'
  let last = -1
  const strips = [...document.querySelectorAll('.ticks')]
  await timeline(Math.min(3400, total * (road ? 200 : 315)), (t) => {
    const beat = t * total
    const step = Math.floor(beat)
    routes.forEach((route, j) => {
      const a = route[Math.min(step, route.length - 1)],
        b = route[step + 1] ?? a
      const actor = actors[j]
      const f = beat - step
      actor.style.left = (100 * ((a % g.n) * (1 - f) + (b % g.n) * f + 0.5)) / g.n + '%'
      actor.style.top =
        (100 * (Math.floor(a / g.n) * (1 - f) + Math.floor(b / g.n) * f + 0.5)) / g.n + '%'
      if (step !== last) {
        cells[a].classList.add('visited')
        strips[j]?.querySelectorAll('button')[step - 1]?.classList.add('played')
        if (road && Math.abs(b - a) === 1) actor.style.scale = b < a ? '-1 1' : '1 1'
      }
    })
    if (step !== last && (!road || step % 3 === 0)) chime(392 * 1.122 ** (step % 5))
    last = step
  })
  chime(784)
  chime(988, 95)
  chime(1175, 195)
  for (const route of routes) punch(cells[route.at(-1)])
  await timeline(460)
}
