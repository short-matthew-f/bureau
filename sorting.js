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
  return lines
}
function swap(b, i, j) {
  ;[b[i], b[j]] = [b[j], b[i]]
}
export function hint(g, quick = false) {
  let best = -1,
    pair
  for (let i = 0; i < g.b.length; i++)
    for (const j of adj(i, g.n).slice(1, 3)) {
      if (j < 0) continue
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
  do {
    g.b = []
    for (let i = 0; i < g.n * g.n; i++) {
      let v
      do {
        v = rand(g, g.colors)
      } while (
        (i % g.n >= 2 && g.b[i - 1] === v && g.b[i - 2] === v) ||
        (i >= 2 * g.n && g.b[i - g.n] === v && g.b[i - 2 * g.n] === v)
      )
      g.b.push(v)
    }
  } while (!hint(g, true))
}
export function luggage(g, i) {
  const a = g.sel,
    n = g.n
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
    g.frames.push({ b: [...b], gone: [...gone], tape: [...g.tape], drop })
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
  deal(g)
  if ((g.level >= 6 && k % 3 !== 0) || g.level === 6) {
    const count = Math.min(3 + g.chapter, 11)
    for (const p of shuffle(g, range(49)).slice(0, count))
      g.tape[p] = 1 + (g.chapter >= 4 && k >= 6 ? rand(g, 2) : 0)
    g.left += Math.ceil(count * 0.9)
  }
  if (k === 1 || k === 7 || k === 11) {
    g.b[23] += 10
    g.b[24] += k === 11 ? 40 : 20
  }
  g.par = g.left - 2
}
