import { range, rand, adj, shuffle } from './random.js'

// A clock holds its first arrival until the second one arrives. Waiting is a
// valid move only during replay, so switches can be crossed out of phase.
export function clockRoute(g, second = g.replay) {
  const pos = second ? g.second : g.first,
    goal = g.pads[+second],
    token = g.keys[+second]
  const queue = [[pos, [], token < 0]],
    seen = new Set()
  for (const [v, path, got] of queue) {
    if (v === goal && got && (second || !g.handOff || path.length >= g.handOff)) return path
    if (path.length >= g.turns) continue
    const choices = adj(v, g.n)
    if (second) choices.push(v)
    for (const next of choices) {
      if (next < 0 || g.walls.includes(next) || next === g.pads[+!second]) continue
      if (
        !second &&
        g.handOff &&
        ((path.length + 1 === g.handOff && next !== g.plate) ||
          (path.length < g.handOff && next === goal))
      )
        continue
      if (second && next === g.path[path.length]) continue
      if (second && next === g.door && !gateOpen(g, path.length)) continue
      const has = got || next === token,
        key = next + '-' + has + '-' + (second || g.handOff ? path.length : '')
      if ((next === goal && !has) || seen.has(key)) continue
      seen.add(key)
      queue.push([next, path.concat(next), has])
    }
  }
}
export function clocks(g) {
  const n = (g.n = g.chapter < 3 ? 5 : g.chapter < 7 ? 6 : 7)
  g.first = g.second = Math.floor(n / 2) * n + Math.floor(n / 2)
  g.replay = false
  g.path = []
  g.echo = []
  g.turns = n * 3
  for (let pass = 0; pass < 250; pass++) {
    const a = shuffle(
      g,
      range(n * n).filter((i) => i !== g.first),
    )
    g.pads = g.level ? [a.pop(), a.pop()] : [0, 24]
    g.keys = [g.level >= 4 && pass < 210 ? a.pop() : -1, g.level >= 9 && pass < 210 ? a.pop() : -1]
    g.walls =
      g.level && pass < 200 ? a.slice(0, Math.min(n * n * 0.33, 1 + g.chapter + (g.level % 6))) : []
    if (g.edition >= 4 && !g.level) g.walls = [6, 11, 18, 21]
    const p = clockRoute(g)
    if (!p || (p.length < (g.edition >= 4 ? 3 : Math.min(3, 1 + g.chapter)) && pass < 190)) continue
    g.path = p
    const q = clockRoute(g, true)
    if (!q || (q.length < (g.edition >= 4 ? 3 : Math.min(3, 1 + g.chapter)) && pass < 190)) continue
    g.turns = Math.max(p.length, q.length) + (g.chapter >= 4 ? 0 : 1)
    g.par = p.length + q.length
    g.path = []
    break
  }
}
export const gateOpen = (g, beat) =>
  g.plate != null && beat > 0 && g.path[Math.min(g.path.length, beat) - 1] === g.plate
export function moveClock(g, path) {
  for (const i of path) {
    const j = +g.replay,
      line = j ? g.echo : g.path
    if (line.length >= g.turns) {
      g.note = 'Redraw this route from the center.'
      break
    }
    const p = line.at(-1) ?? g.first
    if (i === p && !j) continue
    if ((i !== p && !adj(p, g.n).includes(i)) || g.walls.includes(i) || i === g.pads[1 - j]) break
    if (j && i === g.door && !gateOpen(g, line.length)) {
      g.note = 'Gold must stand on the switch one beat earlier.'
      break
    }
    if (j && g.path[line.length] === i) {
      g.note = 'Your paths collide. Tap your clerk to wait a beat.'
      break
    }
    if (i === g.pads[j] && g.keys[j] >= 0 && !line.includes(g.keys[j])) {
      g.note = 'Pick up the matching key first.'
      break
    }
    line.push(i)
    g.steps++
    if (i === g.pads[j]) {
      if (j) g.end = 'won'
      else {
        g.replay = true
        g.note =
          g.door != null
            ? 'Gold on ▣ opens Ⅱ one beat later.'
            : '2. Start blue at the center. Reach the blue clock without meeting gold.'
        if (g.draft?.length) {
          const old = g.draft
          delete g.draft
          for (const cell of old) {
            const before = g.echo.length
            moveClock(g, [cell])
            if (g.echo.length === before) {
              g.note =
                'Blue stops at beat ' + (before + 1) + '. ' + (g.note || 'Change the next step.')
              break
            }
            if (g.end) break
          }
          if (g.echo.length === old.length) g.note = 'Blue route restored · Continue from here.'
        }
      }
      break
    }
    if (line.length === g.turns) {
      g.note = 'Out of time. Redraw this route from the center.'
      break
    }
  }
}

// Input coordinates and pad markers are inverses. Leave room along the edges
// so even the highest route is reachable without touching the phone bezel.
export function padAim(x, y, width, height) {
  const read = (v, size) => Math.min(1, Math.max(0, (v - 14) / (size - 28)))
  return [18 + Math.round(73 * read(x, width)), 6 + Math.round(49 * read(y, height))]
}
export function padMarker([x, y]) {
  return `--ax:${((x - 18) / 73) * 100}%;--ay:${((y - 6) / 49) * 100}%`
}

// The selected point is the high point of the pod's path. Wind shifts its
// descent. The guide and the collision tests use the exact same samples.
export function arc([x, y], wind = 0) {
  return range(107)
    .map((i) => [6 + i, y + (62 - y) * ((6 + i - x) / (x - 6)) ** 2 * (6 + i > x ? 1 + wind : 1)])
    .filter((p) => p[1] <= 65)
}
export const touches = (path, [x, y], r = 5) => path.some(([a, b]) => Math.hypot(a - x, b - y) < r)
export function flight(g) {
  g.wind = g.level >= 6 ? [-0.38, 0.36, 0][g.level % 3] : 0
  const pairs = Math.min(5, 2 + Math.floor((g.chapter + (g.level % 3)) / 3))
  g.left = pairs + (g.level < 5 ? 2 : g.chapter < 5 ? 1 : 0)
  g.aim = [50, 24]
  g.parcels = []
  g.paths = []
  g.clouds = []
  for (let i = 0; i < pairs; i++) {
    const x = 39 + rand(g, 27),
      y = 8 + Math.round((40 * i) / pairs) + rand(g, 3)
    const path = arc([x, y], g.wind)
    g.paths.push([x, y])
    for (const dir of [-1, 1]) {
      let item
      for (let t = 0; t < 20; t++) {
        item = path[x - 6 + dir * (10 + rand(g, 12))]
        if (!g.parcels.some(([a, b]) => Math.hypot(a - item[0], b - item[1]) < 8)) break
      }
      g.parcels.push([item[0], Math.round(item[1])])
    }
  }
  if (g.level >= 3)
    for (let k = 0; k < 60 && g.clouds.length < 1 + Math.floor(g.chapter / 4); k++) {
      const p = [20 + rand(g, 60), 12 + rand(g, 34)]
      if (
        g.paths.every((q) => !touches(arc(q, g.wind), p, 8)) &&
        g.clouds.every((q) => !touches([q], p, 17))
      )
        g.clouds.push(p)
    }
  g.par = pairs
}
export function trajectory(g) {
  const path = arc(g.aim, g.wind),
    i = path.findIndex((p) => p[0] > 100 || g.clouds.some((c) => touches([p], c, 6)))
  return i < 0 ? path : path.slice(0, i)
}
export function pickup(g, path, p) {
  return touches(path, p) && !(g.shut && p[0] === g.covered[0] && p[1] === g.covered[1])
}
export function launch(g) {
  g.left--
  g.steps++
  const path = trajectory(g)
  const prev = g.parcels.length
  g.parcels = g.parcels.filter((p) => !pickup(g, path, p))
  g.lastAim = g.aim.slice()
  const opened = g.shut && touches(path, g.cord)
  if (opened) g.shut = false
  g.score += prev - g.parcels.length
  g.note =
    prev === g.parcels.length
      ? 'Aim the dotted arc through a parcel.'
      : prev - g.parcels.length > 1
        ? 'Double delivery!'
        : 'Parcel secured.'
  if (opened) g.note = 'Awning raised · Lower parcel released.'
  if (!g.parcels.length) g.end = 'won'
  else if (!g.left) g.end = 'lost'
}
