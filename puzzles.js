import { range, rand, adj, shuffle, dirs, rot } from './random.js'
export const objects = ['Clock', 'Key', 'Camera', 'Case', 'Bow']
export const people = [
  'Ada',
  'Bea',
  'Cal',
  'Dot',
  'Eli',
  'Fay',
  'Gus',
  'Hal',
  'Ida',
  'Jay',
  'Kit',
  'Lou',
]
export function network(g) {
  const seen = new Set([0])
  for (const i of seen)
    adj(i, g.n).forEach((j, k) => {
      if (j >= 0 && g.b[i] & dirs[k] && g.b[j] & dirs[(k + 2) % 4]) seen.add(j)
    })
  return seen
}
export function roads(g) {
  const n = g.n,
    seen = [0]
  g.b = range(n * n).fill(0)
  while (seen.length < n * n) {
    const i = seen[rand(g, seen.length)],
      k = rand(g, 4),
      j = adj(i, n)[k]
    if (j < 0 || seen.includes(j)) continue
    g.b[i] |= dirs[k]
    g.b[j] |= dirs[(k + 2) % 4]
    seen.push(j)
  }
  // Reserve a few turntables as fixed landmarks, then scramble the rest.
  if (g.chapter >= 3) {
    for (let k = 0; k < g.chapter; k++) {
      const j = rand(g, n * n - 1),
        e = adj(j, n)[1]
      if (e >= 0) {
        g.b[j] |= 2
        g.b[e] |= 8
      }
    }
  }
  g.fixed = shuffle(g, [...seen]).slice(0, g.chapter ? 1 + (g.chapter % 4) : 0)
  g.solution = [...g.b]
  do {
    g.b = g.b.map((x, i) => {
      if (g.fixed.includes(i)) return x
      for (let j = rand(g, 4); j-- > 0;) x = rot(x)
      return x
    })
  } while (network(g).size === n * n)
  g.par = g.b.reduce((sum, v, i) => {
    while (v !== g.solution[i]) {
      sum++
      v = rot(v)
    }
    return sum
  }, 0)
}
export function createLogic(g) {
  const all = range(g.n)
  const permutations = (a) =>
    a.length ? a.flatMap((x) => permutations(a.filter((y) => x !== y)).map((l) => [x, ...l])) : [[]]
  g.answer = shuffle(g, [...all])
  g.b = all.map(() => -1)
  g.clues = []
  g.cross = []
  g.notes = []
  g.names = shuffle(g, [...people]).slice(0, g.n)
  let possible = permutations(all)
  const clues = []
  for (const i of all)
    for (const j of all) {
      if (g.answer[i] !== j)
        clues.push([
          g.names[i] + ' didn’t lose the ' + objects[j].toLowerCase() + '.',
          (a) => a[i] !== j,
        ])
      if (g.answer[i] + 1 === g.answer[j])
        clues.push([
          g.names[i] + ' is immediately left of ' + g.names[j] + '.',
          (a) => a[i] + 1 === a[j],
        ])
      if (i !== j && g.chapter >= 1 && g.answer[i] + 1 < g.answer[j])
        clues.push([g.names[i] + ' is left of ' + g.names[j] + '.', (a) => a[i] < a[j]])
      if (i < j && g.chapter >= 2) {
        const d = Math.abs(g.answer[i] - g.answer[j])
        clues.push([
          g.names[i] +
            ' and ' +
            g.names[j] +
            (d === 1 ? ' are neighbors.' : ' are ' + d + ' spaces apart.'),
          (a) => Math.abs(a[i] - a[j]) === d,
        ])
      }
      if (g.chapter >= 4 && g.answer[i] === j && j + 1 < g.n)
        clues.push([
          g.names[i] +
            ' lost the ' +
            objects[j].toLowerCase() +
            ' or the ' +
            objects[j + 1].toLowerCase() +
            '.',
          (a) => [j, j + 1].includes(a[i]),
        ])
    }
  for (const [line, test] of shuffle(g, clues)) {
    const p = possible.filter(test)
    if (p.length < possible.length) {
      possible = p
      g.clues.push(line)
      g.cross.push(false)
    }
    if (p.length === 1) break
  }
}

export function spawn(g) {
  const empty = range(g.b.length).filter((i) => !g.b[i])
  if (!empty.length) return
  const i = empty[rand(g, empty.length)]
  g.b[i] = g.next
  g.next = g.chapter >= 2 && rand(g, 12) === 0 ? 8 : rand(g, 7) ? 2 : 4
  return i
}
// A wall partitions a lane. Retain the origin of every piece for slide animations.
export function slide(g, d) {
  const n = g.n,
    next = [...g.b],
    tracks = [],
    merges = []
  for (let i = 0; i < n; i++) {
    const lane = range(n).map((j) => (d % 2 ? i * n + j : j * n + i))
    if (d === 1 || d === 2) lane.reverse()
    let cursor = 0,
      previous = -1
    for (const [k, index] of lane.entries()) {
      const v = g.b[index]
      if (v === -1) {
        cursor = k + 1
        previous = -1
        continue
      }
      if (!v) continue
      next[index] = 0
      const match = previous >= 0 && next[previous] === v
      const to = match ? previous : lane[cursor++]
      if (match) {
        next[to] = v * 2
        merges.push(to)
        previous = -1
      } else {
        next[to] = v
        previous = to
      }
      if (to !== index) tracks.push([index, to])
    }
  }
  if (!tracks.length && !g.b.includes(0)) return
  g.b = next
  g.steps++
  g.score += merges.length
  const fresh = spawn(g)
  g.fx = { tracks, merges, fresh }
  if ((g.bay >= 0 ? g.b[g.bay] : Math.max(...g.b)) >= g.target) g.end = 'won'
  else if (!g.b.some((v, i) => !v || (v > 0 && adj(i, n).some((j) => g.b[j] === v)))) g.end = 'lost'
}
export function shelfHint(g) {
  const evaluate = (b, depth) => {
    let best = -Infinity,
      dir
    for (let i = 0; i < 4; i++) {
      const c = { ...b, fx: null }
      slide(c, i)
      if (!c.fx || c.end === 'lost') continue
      const largest = Math.max(...c.b),
        corners = [0, c.n - 1, c.b.length - c.n, c.b.length - 1]
      const goal = c.bay >= 0 ? Math.log2(1 + c.b[c.bay]) * 2 : 0
      const score =
        c.end === 'won'
          ? 1e5
          : goal +
            c.b.filter((v) => !v).length * 3 +
            c.fx.merges.length * 3 +
            (corners.some((k) => c.b[k] === largest) ? 4 : 0) +
            Math.log2(largest) +
            (depth ? 0.78 * evaluate(c, depth - 1)[0] : 0)
      if (score > best) {
        best = score
        dir = i
      }
    }
    return [best, dir]
  }
  return evaluate(g, 2)[1]
}
export const shapes = [
  [0, 1, 7],
  [0, 1, 2],
  [0, 7, 14],
  [0, 1, 7, 8],
  [0, 1],
  [0, 7],
  [0],
  [0, 7, 14, 15],
  [0, 1, 2, 8],
  [0, 1, 2, 3],
  [0, 1, 2, 9],
  [0, 1, 8, 9],
  [0, 1, 8],
  [0, 7, 14, 21],
  [0, 1, 2, 7, 14],
  [0, 1, 2, 7, 8, 9],
]
export function draw(g) {
  const kinds = Math.min(16, 7 + g.chapter)
  g.tray = range(3).map(() => rand(g, kinds))
  if (!g.tray.some((v) => shapes[v].length < 3)) g.tray[2] = 4 + rand(g, 3)
  g.sel = 0
}
export function fits(g, i, shape) {
  return i >= 0 && shapes[shape]?.every((k) => i + k < 49 && (i % 7) + (k % 7) < 7 && !g.b[i + k])
}
export const lines = range(7).flatMap((r) => [
  range(7).map((j) => r * 7 + j),
  range(7).map((j) => j * 7 + r),
])
export function fileHint(g) {
  let best = -Infinity,
    pick = undefined
  for (const [t, v] of g.tray.entries()) {
    if (v < 0) continue
    for (let i = 0; i < 49; i++)
      if (fits(g, i, v)) {
        const b = [...g.b]
        for (const k of shapes[v]) b[i + k] = 1
        const score =
          lines.reduce((sum, line) => {
            const n = line.filter((j) => b[j]).length
            return (
              sum +
              n * n +
              (n === 7 ? 160 + line.filter((j) => g.flags.includes(j)).length * 120 : 0)
            )
          }, 0) +
          shapes[v].length * 8
        const paired =
          g.leftClip &&
          g.clip.every((c) => lines.some((l) => l.includes(c) && l.every((j) => b[j])))
        if (paired) return [t, i]
        if (score > best) {
          best = score
          pick = [t, i]
        }
      }
  }
  return pick
}
export function file(g, i, t = g.sel) {
  if (!fits(g, i, g.tray[t])) {
    g.note = 'Find a clear space for that shape.'
    return
  }
  g.steps++
  const placed = shapes[g.tray[t]].map((k) => i + k)
  for (const k of placed) g.b[k] = t + 1
  g.tray[t] = -1
  if (g.tray.every((v) => v < 0)) draw(g)
  else g.sel = g.tray.findIndex((v) => v >= 0)
  const full = lines.filter((line) => line.every((j) => g.b[j])),
    clear = [...new Set(full.flat())]
  g.score += full.length
  g.fx = { placed, clear }
  if (g.leftClip && g.clip.every((i) => clear.includes(i))) {
    g.leftClip = false
    g.note = 'Cross reference filed · Both clips cleared!'
  } else if (full.length > 1) g.note = full.length + ' drawers closed together.'
  else if (g.leftClip && g.clip.some((i) => clear.includes(i)))
    g.note = 'Both clips must clear in one move.'
  g.flags = g.flags.filter((i) => !clear.includes(i))
  for (const j of clear) g.b[j] = 0
  if (g.score >= g.target && !g.flags.length && !g.leftClip) g.end = 'won'
  else if (!g.tray.some((v) => v >= 0 && g.b.some((_, i) => fits(g, i, v)))) g.end = 'lost'
}
