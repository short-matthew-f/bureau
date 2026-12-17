import { range, adj, dirs, rot, rand, shuffle } from './random.js'
import { objects, shapes, draw } from './puzzles.js'
import { clockRoute, trajectory, touches } from './routes.js'
import picks from './campaign.js'

function distances(g, closure) {
  const parent = []
  const dist = [0],
    queue = [0]
  for (const i of queue)
    adj(i, g.n).forEach((j, k) => {
      if (j < 0 || dist[j] != null || !(g.b[i] & dirs[k]) || !(g.b[j] & dirs[(k + 2) % 4])) return
      if (closure?.includes(i) && closure.includes(j)) return
      parent[j] = i
      dist[j] = dist[i] + 1
      queue.push(j)
    })
  return { count: queue.length, dist, parent }
}
export function driveRoute(g) {
  const { parent, dist } = distances(g, g.closure)
  const path = [g.station ?? dist.indexOf(Math.max(...dist))]
  while (path[0]) path.unshift(parent[path[0]])
  return path
}
export function service(g) {
  const normal = distances(g),
    alt = g.closure ? distances(g, g.closure) : normal
  const journey = alt.dist[g.station] ?? Infinity
  return {
    ok: normal.count === g.b.length && (g.station == null || journey <= g.limit),
    journey,
    dist: normal.dist,
  }
}
export function railStart(g) {
  g.pins = []
  if (g.level < 24) return
  const solved = { ...g, b: g.solution },
    base = distances(solved).dist
  const end = range(g.b.length).sort((i, j) => base[j] - base[i])[0]
  if (g.chapter >= 3 && g.level % 3 !== 0) {
    for (const i of shuffle(g, range(g.b.length))) {
      for (const [k, j] of adj(i, g.n).entries()) {
        if (j < 0 || !(solved.b[i] & dirs[k]) || base[j] <= base[i]) continue
        const alt = distances(solved, [i, j]).dist
        if (alt[j] != null) {
          g.closure = [i, j]
          g.station = j
          g.limit = g.chapter >= 7 ? alt[j] : 99
          return
        }
      }
    }
  }
  g.station = end
  g.limit = base[end]
}
export function railHint(g) {
  // Compare nearby valid completions with the original, respecting pencil pins.
  let goal,
    best = Infinity
  function consider(b) {
    let cost = 0
    for (let i = 0; i < b.length; i++) {
      if (g.b[i] === b[i]) continue
      if (g.pins.includes(i)) return
      cost += rot(rot(g.b[i])) === b[i] ? 2 : 1
    }
    if (cost < best && service({ ...g, b }).ok) {
      goal = b.slice()
      best = cost
    }
  }
  for (const board of [g.b, g.solution]) {
    const b = board.slice()
    consider(b)
    for (let i = 0; i < b.length; i++)
      if (!g.fixed.includes(i)) {
        for (let r = 0; r < 3; r++) {
          b[i] = rot(b[i])
          consider(b)
        }
        b[i] = board[i]
      }
  }
  if (!goal) {
    g.note = 'Try releasing a pin to look for another route.'
    return
  }
  g.tip = g.b.findIndex((v, i) => v !== goal[i])
  g.note =
    rot(goal[g.tip]) === g.b[g.tip]
      ? 'One route · Swipe left on the marked tile.'
      : 'One route · Tap the marked tile.'
}
function permutations(a) {
  return a.length
    ? a.flatMap((i) => permutations(a.filter((j) => j !== i)).map((b) => [i, ...b]))
    : [[]]
}
function rule(g, c) {
  const w = c.slice(0, -1).split(' '),
    i = g.names.indexOf(w[0]),
    j = g.names.indexOf(w.at(-1))
  const obj = (t) => objects.findIndex((n) => n.toLowerCase() === t)
  if (c.includes(' or ')) return (a) => [obj(w[3]), obj(w[6])].includes(a[i])
  if (c.includes('didn’t')) return (a) => a[i] !== obj(w.at(-1))
  if (c.includes('immediately')) return (a) => a[i] + 1 === a[j]
  if (c.includes('left of')) return (a) => a[i] < a[j]
  return (a) =>
    Math.abs(a[i] - a[g.names.indexOf(w[2])]) === (c.includes('neighbors') ? 1 : Number(w[4]))
}
export function refineClues(g) {
  const paths = permutations(range(g.n))
  g.clues = g.clues.map((c) =>
    rand(g, 2) ? c.replace(/the (\w+) or the (\w+)/, 'the $2 or the $1') : c,
  )
  // Keep one spare way into early cases. Later proofs remove redundant lines one by one.
  for (let i = g.clues.length - 1; i >= 0 && g.clues.length > 3; i--) {
    const tests = g.clues.filter((_, k) => k !== i).map((c) => rule(g, c))
    if (paths.filter((p) => tests.every((t) => t(p))).length === 1) g.clues.splice(i, 1)
  }
  g.cross = g.clues.map(() => false)
  g.proof = true
}
export function reason(g) {
  const paths = permutations(range(g.n)),
    tests = g.clues.map((c) => rule(g, c))
  const consistent = (a) =>
    g.b.every((v, i) => v < 0 || a[i] === v) &&
    g.notes.every((k) => a[Math.floor(k / g.n)] !== k % g.n)
  const conflict = !consistent(g.answer)
  const options = paths.filter(consistent)
  let best
  for (let mask = 1; mask < 1 << tests.length; mask++) {
    const ids = range(tests.length).filter((k) => mask & (1 << k))
    if (best && ids.length >= best.ids.length) continue
    const left = options.filter((a) => ids.every((i) => tests[i](a)))
    if (conflict) {
      if (!left.length) best = { ids }
      continue
    }
    for (const i of range(g.n)) {
      if (g.b[i] >= 0) continue
      const j = left[0][i]
      if (left.every((a) => a[i] === j)) {
        best = { ids, i, j }
        break
      }
    }
  }
  if (!best) {
    g.note = 'Review your pencil marks.'
    return
  }
  const { ids, i, j } = best
  g.evidence = ids
  if (conflict) {
    const k = g.b.findIndex((v, i) => v >= 0 && g.answer[i] !== v)
    const mark = g.notes.find((k) => g.answer[Math.floor(k / g.n)] === k % g.n)
    g.tip = k >= 0 ? [k, g.b[k]] : [Math.floor(mark / g.n), mark % g.n]
    g.note = 'This mark conflicts with the evidence.'
  } else {
    g.tip = [i, j]
    g.note =
      'Clue' +
      (ids.length > 1 ? 's ' : ' ') +
      ids.map((k) => k + 1).join(', ') +
      (ids.length > 1 ? ' leave only ' : ' leaves only ') +
      objects[j] +
      ' for ' +
      g.names[i] +
      '.'
  }
}
export function order(g) {
  if (g.level < 5) {
    if (picks.par?.[g.level]) g.par = picks.par[g.level]
    return
  }
  const k = g.level % 12
  if (k === 5 || k === 6) {
    const right = k === 5,
      n = g.n,
      t = g.target / 4
    g.b.fill(0)
    g.b[0] = g.b[1] = g.b[n + 1] = g.b[n + 2] = t
    g.bay = right ? n - 1 : 0
    g.par = 2
    if (g.chapter > 0) {
      // Make the same idea recur with a different orientation and extra freight.
      for (let r = 0; r < g.chapter % 4; r++) {
        const turn = (i) => (i % n) * n + n - 1 - Math.floor(i / n)
        const b = g.b.slice()
        b.forEach((v, i) => (g.b[turn(i)] = v))
        g.bay = turn(g.bay)
      }
    }
    return
  }
  if (g.level >= 12 && k % 2 === 1) {
    const options = range(g.b.length).filter((j) => g.b[j] >= 0)
    g.bay = options[rand(g, options.length)]
  }
  if (g.level >= 36) {
    for (let j = 0; j < 2; j++) {
      const empty = range(g.b.length).filter((i) => !g.b[i] && i !== g.bay)
      g.b[empty[rand(g, empty.length)]] = g.target / 4
    }
  }
  if (picks.par?.[g.level]) g.par = picks.par[g.level]
}
export function packStart(g) {
  if (g.level < 5 || g.level % 3 !== 2) return
  const x = 1 + rand(g, 5),
    y = 1 + rand(g, 5),
    joint = y * 7 + x
  const shape = [5, 4, 0, 3][g.chapter % 4]
  const holes = shapes[shape].map((o) => joint + o)
  g.b = range(49).map((i) =>
    !holes.includes(i) && (i % 7 === x || Math.floor(i / 7) === y) ? 2 : 0,
  )
  g.tray = shuffle(g, [shape, 6, g.chapter ? 9 : 1])
  g.flags =
    g.chapter >= 2
      ? shuffle(
          g,
          range(49).filter((i) => i % 7 !== x && Math.floor(i / 7) !== y),
        ).slice(0, Math.floor(g.chapter / 3))
      : []
  g.clip = [y * 7, x]
  g.leftClip = true
  g.target = 3 + g.chapter
  g.par = 3 * g.target
}
export function nextFolder(g) {
  const next = { ...g }
  draw(next)
  return next.tray.reduce((a, b) => (shapes[a].length >= shapes[b].length ? a : b))
}
export function promenade(g) {
  if (!g.lineup) {
    // Keep a cast in place over several tickets. A photographed neighbor can be a clue.
    g.lineup = shuffle(
      g,
      g.b.filter((x) => x !== g.find),
    )
    g.lineup.unshift(g.find)
    g.seen = []
  }
  if (g.score) g.misses = []
  g.find = g.lineup[g.score]
  g.neighbor = -1
  if (g.level >= (g.edition >= 4 ? 1 : 5) && g.score % 3 === 1) {
    const target = g.b.indexOf(g.find),
      left = target % g.n > 0
    g.neighbor = g.b[target + (left ? -1 : 1)]
    g.side = left ? 'right' : 'left'
  }
  g.seen = g.lineup.slice(0, g.score)
}
export function weather(g) {
  g.par = picks.sky?.[g.level] ?? g.par
  if (g.level < 12 || g.level % 3 === 0) return
  const first = g.paths[0],
    path = trajectory({ ...g, aim: first })
  const lower = g.parcels.filter((p) => !touches(path, p)).sort((a, b) => b[1] - a[1])[0]
  if (!lower) return
  g.cord = g.parcels[0]
  g.covered = lower
  g.shut = true
}
export function mailRoute(g) {
  g.letters = 0
  if (g.level < 6) return
  const h = g.body[0]
  g.plate = h - 2
  g.gate = h + 1
  // The first block demonstrates the tail opening the gate. Later shortcuts
  // are on side streets with a public route around each gate.
  if (g.level >= 12) {
    g.plate = h - g.n
    g.gate = h - g.n + 3
    g.walls = g.walls.filter(
      (v) =>
        v !== g.plate &&
        Math.abs((v % g.n) - (g.gate % g.n)) +
          Math.abs(Math.floor(v / g.n) - Math.floor(g.gate / g.n)) >
          2,
    )
  }
  g.depot = h + g.n * 2
  g.bag = h - 2 * g.n
  g.walls = g.walls.filter((v) => v !== g.depot && v !== g.bag)
  g.food = g.food.filter((f) => ![g.bag, g.gate, g.depot, g.plate].includes(f.p))
  g.cargo = 0
  g.express = 0
}
export function clockLesson(g) {
  if (g.level === 4) {
    Object.assign(g, {
      walls: range(25).filter((i) => ![12, 13, 14, 9, 19].includes(i)),
      keys: [-1, -1],
      pads: [9, 19],
      turns: 4,
      par: 7,
    })
  }
  if (g.level === 11 || g.level === 23) {
    const second = g.level === 23
    const streets = second ? [12, 7, 6, 11, 16, 17, 13, 14, 19, 18, 23] : [12, 7, 2, 13, 14, 19]
    Object.assign(g, {
      walls: range(25).filter((i) => !streets.includes(i)),
      keys: [-1, second ? 14 : -1],
      pads: second ? [16, 23] : [2, 19],
      turns: second ? 5 : 4,
      par: second ? 9 : 5,
      plate: second ? 11 : 7,
      door: second ? 18 : 14,
      handOff: second ? 3 : 1,
    })
    return
  }
  if (g.level < 11 || g.level % 3 === 1) return
  const gold = clockRoute(g)
  const blue = clockRoute({ ...g, path: gold }, true)
  for (let k = Math.min(gold.length, blue.length - 1); k >= 1; k--) {
    const door = blue[k],
      plate = gold[k - 1]
    if (
      door === g.first ||
      blue.indexOf(door) !== k ||
      blue.lastIndexOf(door) !== k ||
      door === plate ||
      g.keys.includes(door) ||
      gold.includes(door) ||
      blue.includes(plate)
    )
      continue
    g.door = door
    g.plate = plate
    break
  }
}
