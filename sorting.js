import { range, rand, adj, shuffle } from './random.js'
// A luggage tile stores its symbol in the units place and its label in the tens.
function runs(g) {
  const n = g.n,
    lines = []
  for (let i = 0; i < n; i++)
    for (const axis of [1, n]) {
      const line = range(n).map((j) => (axis === 1 ? i * n + j : j * n + i))
      for (let p = 0, q; p < n; p = q) {
        q = p + 1
        while (q < n && g.b[line[p]] % 10 === g.b[line[q]] % 10) q++
        if (q - p >= 3) lines.push({ cells: line.slice(p, q), axis })
      }
    }
  if (g.locks)
    for (let j = 0; j < n * (n - 1); j++) {
      if (j % n === n - 1) continue
      const cells = [j, j + 1, j + n, j + n + 1]
      if (cells.every((i) => g.b[i] % 10 === g.b[j] % 10)) lines.push({ cells, axis: 0 })
    }
  return lines
}
function swap(b, i, j) {
  ;[b[i], b[j]] = [b[j], b[i]]
}
export function hint(g, quick = false) {
  let best = -1,
    pair
  const porter = g.locks ? g.b.findIndex((v) => v >= 50) : -1
  if (porter >= 0) {
    pair = [porter, porter]
    if (quick) return pair
    best = g.locks.some(Boolean) || g.tape.some(Boolean) ? 18 : 4
  }
  for (let i = 0; i < g.b.length; i++)
    for (const j of adj(i, g.n).slice(1, 3)) {
      if (j < 0 || g.locks?.[i] || g.locks?.[j]) continue
      swap(g.b, i, j)
      const matches = runs(g),
        both = g.b[i] >= 10 && g.b[j] >= 10
      const found = matches.length || both
      if (found) {
        if (quick) {
          swap(g.b, i, j)
          return [i, j]
        }
        const score = matches.reduce(
          (v, m) =>
            v +
            (m.cells.length - 2) ** 2 +
            m.cells.reduce(
              (n, x) =>
                n +
                (g.b[x] >= 10 ? 6 : 0) +
                (g.tape[x] ? 10 : 0) +
                (g.locks?.[x] ? 18 : 0) +
                (!m.axis && g.locks ? 4 : 0) +
                (g.b[x] % 10 === g.wanted ? 2 : 0),
              0,
            ),
          both ? 16 : 0,
        )
        if (score > best) {
          pair = [i, j]
          best = score
        }
      }
      swap(g.b, i, j)
    }
  return pair
}
export function deal(g) {
  const keep = g.locks ? g.b?.slice() : null
  do {
    g.b = []
    for (let i = 0; i < g.n * g.n; i++) {
      if (keep && (g.locks[i] || keep[i] >= 10)) {
        g.b.push(keep[i])
        continue
      }
      let v
      do {
        v = rand(g, g.colors)
      } while (
        (i % g.n >= 2 && g.b[i - 1] === v && g.b[i - 2] === v) ||
        (i >= 2 * g.n && g.b[i - g.n] === v && g.b[i - 2 * g.n] === v)
      )
      g.b.push(v)
    }
  } while ((g.locks && runs(g).length) || !hint(g, true))
}
export function luggage(g, i) {
  const a = g.sel,
    n = g.n
  if (g.locks) return sortWave(g, i)
  g.tip = []
  if (a === i) {
    g.sel = -1
    return
  }
  if (a < 0 || !adj(a, n).includes(i)) {
    g.sel = i
    return
  }
  g.sel = -1
  const b = g.b
  swap(b, a, i)
  let lines = runs(g),
    both = b[i] >= 10 && b[a] >= 10
  if (!lines.length && !both) {
    swap(b, a, i)
    g.note = 'Make a line of three to swap.'
    return
  }
  g.left--
  g.steps++
  const previous = g.score
  let chain = 0
  g.frames = []
  while ((lines.length || both) && chain < 60) {
    const gone = new Set(both ? [a, i] : []),
      labels = {}
    both = false
    for (const { cells, axis } of lines) {
      for (const j of cells) gone.add(j)
      if (cells.length >= 4) {
        const pos = cells.includes(i) ? i : cells[1]
        labels[pos] = (b[pos] % 10) + (cells.length >= 5 ? 30 : axis === 1 ? 10 : 20)
      }
    }
    if (lines.length > 1)
      for (const k of gone)
        if (lines.filter((l) => l.cells.includes(k)).length > 1) labels[k] = 40 + (b[k] % 10)
    for (const j of gone) {
      const kind = Math.floor(b[j] / 10)
      if (kind === 4)
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const z = j + dy * n + dx
            if (z >= 0 && z < b.length && Math.abs((z % n) - (j % n)) <= 1) gone.add(z)
          }
      for (let k = 0; k < n; k++) {
        if (kind & 1) gone.add(Math.floor(j / n) * n + k)
        if (kind & 2) gone.add((j % n) + n * k)
      }
    }
    const drop = b.map(
      (_, j) =>
        range(n - 1 - Math.floor(j / n)).filter(
          (x) => gone.has(j + (x + 1) * n) && !labels[j + (x + 1) * n],
        ).length,
    )
    g.frames.push({ b: [...b], gone: [...gone], tape: [...g.tape], drop, created: labels })
    for (const j of gone) {
      if (g.tape[j]) g.tape[j]--
      if (g.wanted === -1 || b[j] % 10 === g.wanted) g.score++
    }
    for (const j of gone) b[j] = -1
    Object.assign(b, labels)
    for (let c = 0; c < n; c++) {
      const col = range(n)
        .map((r) => b[r * n + c])
        .filter((v) => v >= 0)
      while (col.length < n) col.unshift(rand(g, g.colors))
      col.forEach((v, r) => (b[r * n + c] = v))
    }
    lines = runs(g)
    chain++
  }
  g.note = '+' + (g.score - previous) + ' sorted' + (chain > 1 ? ' · ' + chain + ' cascades!' : '')
  if (lines.length || !hint(g, true)) {
    deal(g)
    g.note += ' · Fresh carousel'
  }
  if (g.score >= g.target && !g.tape.some(Boolean)) g.end = 'won'
  else if (!g.left) g.end = 'lost'
}

export function carouselStart(g) {
  const k = g.level % 12
  Object.assign(g, {
    n: 7,
    colors: g.chapter < 3 || k < 3 ? 5 : 6,
    tape: range(49).fill(0),
    wanted: -1,
  })
  g.wanted = g.level >= 3 && [3, 5, 8, 11].includes(k) ? rand(g, g.colors) : -1
  g.left = 14 + Math.floor(g.chapter / 2) + (k % 3)
  g.target = g.wanted < 0 ? 28 + g.chapter * 4 + 2 * k : 6 + g.chapter + Math.floor(k / 3)
  if (g.edition >= 3) g.locks = range(49).fill(0)
  deal(g)
  if ((g.level >= 6 && k % 3 !== 0) || g.level === 6) {
    const count = Math.min(3 + g.chapter, 11)
    for (const p of shuffle(g, range(49)).slice(0, count))
      g.tape[p] = 1 + ((g.locks ? g.level >= 18 : g.chapter >= 4 && k >= 6) ? rand(g, 2) : 0)
    g.left += Math.ceil(count * 0.9)
  }
  if (k === 1 || k === 7 || k === 11) {
    g.b[23] += 10
    g.b[24] += k === 11 ? 40 : 20
  }
  if (g.locks) {
    if (g.level === 2) {
      // Teach the compact match with the same move in every deal.
      do {
        g.b = []
        deal(g)
        ;[16, 17, 18, 23, 24, 25, 30, 31, 32].forEach(
          (v, k) => (g.b[v] = [0, 0, 4, 0, 2, 0, 2, 4, 2][k]),
        )
      } while (runs(g).length)
    }
    if (g.level === 3 || g.level === 5) {
      g.b[23] += 50
      if (g.level === 5) g.b[24] += 10
    }
    if (g.level >= 12 && k !== 1 && k !== 6) {
      const spots = shuffle(
        g,
        range(49).filter((j) => !g.tape[j] && g.b[j] < 10),
      )
      for (const j of spots.slice(0, 1 + Math.floor(g.chapter / 2))) {
        g.locks[j] = g.level < 18 || k === 2 ? -1 : g.level >= 24 && k % 2 === 0 ? 2 : 1
        g.left += 2
      }
      if (!hint(g, true)) deal(g)
    }
  }
  g.par = g.left - 2
}

function footprint(g, j, kind) {
  const n = g.n
  return range(n * n).filter((k) => {
    const dx = Math.abs((j % n) - (k % n)),
      dy = Math.abs(Math.floor(j / n) - Math.floor(k / n))
    return kind === 4 ? Math.max(dx, dy) <= 1 : k === j || (kind & 1 && !dy) || (kind & 2 && !dx)
  })
}
export function destination(g, ignore, kind = 0) {
  const weight = (j) =>
    ignore.has(j)
      ? 0
      : g.locks[j]
        ? g.locks[j] === 2
          ? 40
          : 50
        : g.tape[j]
          ? 25
          : g.b[j] % 10 === g.wanted
            ? 10
            : 1
  let best = -1,
    value = 0
  for (let i = 0; i < g.b.length; i++)
    if (!ignore.has(i)) {
      const score = kind ? footprint(g, i, kind).reduce((s, j) => s + weight(j), 0) : weight(i)
      if (score > value) {
        best = i
        value = score
      }
    }
  return best
}
// Connected matches produce one label. Birth is delayed until after all
// chained hits, so a newly punched ticket cannot fire in its own wave.
function ticket(lines, g, i, a) {
  const creations = {}
  const groups = []
  for (const line of lines) {
    const group = [line]
    for (let k = groups.length - 1; k >= 0; k--)
      if (groups[k].some((m) => m.cells.some((c) => line.cells.includes(c))))
        group.push(...groups.splice(k, 1)[0])
    groups.push(group)
  }
  for (const group of groups) {
    const runs = group.filter((m) => m.axis)
    const cross = runs
      .flatMap((m) => m.cells)
      .find((c) => runs.filter((m) => m.cells.includes(c)).length > 1)
    const large = runs.find((m) => m.cells.length >= 5)
    const four = runs.find((m) => m.cells.length === 4)
    const square = group.find((m) => !m.axis)
    const kind = large ? 3 : cross != null ? 4 : four ? (four.axis === 1 ? 1 : 2) : square ? 5 : 0
    if (!kind) continue
    const cells = kind === 4 ? group.flatMap((m) => m.cells) : (large || four || square).cells
    const pos = [kind === 4 ? cross : null, i, a, ...cells.slice().reverse()].find(
      (k) => cells.includes(k) && g.locks[k] !== 2,
    )
    if (pos != null) creations[pos] = kind * 10 + (g.b[pos] % 10)
  }
  return creations
}
function settle(g, removed, created) {
  const { b, n } = g,
    drop = b.map(() => 0)
  for (let j of removed) b[j] = created[j] ?? -1
  for (let x = 0; x < n; x++) {
    let bottom = b.length - n + x
    for (let j = bottom; j >= x - n; j -= n) {
      if (j < 0 || g.locks[j]) {
        while (bottom > j) {
          b[bottom] = rand(g, g.colors)
          bottom -= n
        }
        bottom = j - n
      } else if (b[j] >= 0) {
        drop[j] = (bottom - j) / n
        b[bottom] = b[j]
        bottom -= n
      }
    }
  }
  return drop
}
export function forecast(g, from, to) {
  if (!g.locks || to < 0 || to === from || g.locks[from]) return
  const send = g.b[from] >= 50 && (!adj(from, g.n).includes(to) || g.b[to] < 10)
  if (!send && (!adj(from, g.n).includes(to) || g.locks[to])) return
  const copy = {
    ...g,
    sel: send ? -1 : from,
    b: g.b.slice(),
    tape: g.tape.slice(),
    locks: g.locks.slice(),
    address: send ? to : undefined,
  }
  return sortWave(copy, send ? from : to, true)
}
function sortWave(g, i, preview = false) {
  const a = g.sel,
    b = g.b
  g.tip = []
  const send = b[i] >= 50 && (a < 0 || a === i || !adj(a, g.n).includes(i))
  g.sel = -1
  if (g.locks[i] || g.locks[a]) {
    g.note =
      g.locks[i] === -1
        ? 'Clear beside the paper seal.'
        : 'Match through the clasp or use a special.'
    return
  }
  if (!send) {
    if (a === i) return
    if (a < 0 || !adj(a, g.n).includes(i)) {
      g.sel = i
      return
    }
    swap(b, a, i)
  }
  let both = !send && b[a] >= 10 && b[i] >= 10
  let lines = runs(g)
  if (!lines.length && !both && !send) {
    swap(b, a, i)
    g.note = 'Make a line of 3 or a 2×2 square.'
    return
  }
  g.steps++
  g.left--
  g.frames = []
  const before = g.score
  let made = false
  do {
    const first = g.frames.length === 0
    const hit = new Set(first && send ? [i] : both ? [i, a] : [])
    for (const m of lines) for (const c of m.cells) hit.add(c)
    const created = ticket(lines, g, first ? i : -1, first ? a : -1)
    made ||= Object.values(created).some((v) => v >= 50)
    const frame = {
      b: b.slice(),
      locks: g.locks.slice(),
      tape: g.tape.slice(),
      stops: [],
      origins: [],
      blasts: [],
    }
    const partner = both && (b[i] >= 50 || b[a] >= 50) ? (b[i] >= 50 ? a : i) : -1
    for (const j of hit) {
      let kind = Math.floor(b[j] / 10),
        at = j
      if (kind === 5) {
        const payload = partner >= 0 && b[partner] < 50 ? Math.floor(b[partner] / 10) : 0
        at =
          first &&
          send &&
          Number.isInteger(g.address) &&
          g.address >= 0 &&
          g.address < b.length &&
          !hit.has(g.address)
            ? g.address
            : destination(g, hit, payload)
        if (at < 0) continue
        frame.stops.push(at)
        frame.origins.push(j)
        kind = payload
      } else if (!kind || j === partner) continue
      if (kind) frame.blasts.push([at, kind])
      for (const k of footprint(g, at, kind)) hit.add(k)
    }
    delete g.address
    for (const j of [...hit]) for (const k of adj(j, g.n)) if (g.locks[k] === -1) hit.add(k)
    if (preview) return { hit: [...hit], created, stops: frame.stops }
    const removed = new Set()
    for (const j of hit) {
      if (g.locks[j] === 2) {
        g.locks[j] = 1
        continue
      }
      g.locks[j] = 0
      if (g.tape[j]) g.tape[j]--
      if (g.wanted < 0 || b[j] % 10 === g.wanted) g.score++
      removed.add(j)
    }
    frame.created = created
    frame.hits = [...hit]
    frame.gone = [...removed]
    frame.drop = settle(g, removed, created)
    g.frames.push(frame)
    both = false
    lines = runs(g)
  } while (lines.length && g.frames.length < 60)
  g.note =
    made && b.some((v) => v >= 50)
      ? 'Porter ready · Tap to send or drag to a stop.'
      : '+' +
        (g.score - before) +
        ' sorted' +
        (g.frames.length > 1 ? ' · ' + g.frames.length + ' waves' : '')
  if (g.score >= g.target && !g.tape.some(Boolean) && !g.locks.some(Boolean)) g.end = 'won'
  else if (!g.left) g.end = 'lost'
  else if (!hint(g, true)) {
    deal(g)
    g.note = 'Fresh bags · All labels kept.'
  }
}
