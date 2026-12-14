export const games = [
  [
    'Baggage Claim',
    'baggage-claim',
    'Match three',
    'Swap neighbors to line up 3 or more matching items. Four creates an express label. Match a label to clear its entire line.',
  ],
  [
    'Elevated Property Retrieval',
    'rocket',
    'Aim & collect',
    'Tap the sky to set the top of the arc. Line up several parcels on one path, then launch. Collect them all.',
  ],
  [
    'Dead Letter Office',
    'mail',
    'Word puzzle',
    'Use letter tiles to fill in the missing word. Tap a chosen letter to return it to the pile.',
  ],
  [
    'Municipal Logistics',
    'route',
    'Network puzzle',
    'Rotate road tiles to connect every stop to the top left depot. Green roads are connected.',
  ],
  [
    'The Lost & Foundry',
    'boxes',
    'Merge',
    'Swipe or use the arrows to slide the entire shelf. Equal numbers merge. Make the target value.',
  ],
  [
    'Claims & Investigations',
    'fingerprint',
    'Deduction',
    'Use the witness statements to assign one item to each owner. Tap a square to assign or remove an item.',
  ],
  [
    'Records Management',
    'archive',
    'Block puzzle',
    'Select a file shape, then tap where its top left square should go. Fill rows or columns to clear them.',
  ],
  [
    'Unclaimed Property Exchange',
    'trending-up',
    'Trading',
    'Trade before closing. The tipped lot rises $2–$6 next round. Other lots can gain $1 or lose up to $3. Meet the target before the market closes.',
  ],
  [
    'Temporal Affairs',
    'hourglass',
    'Time puzzle',
    'Record a path to either clock. Then move your second clerk while the first repeats that path. Occupy both clocks at the same time.',
  ],
  [
    'Missing Persons',
    'users',
    'Hidden objects',
    'Find the exact match for the portrait in the crowd. Look at the hair, glasses, and coat.',
  ],
]
const letters = [
  ['UMBRELLA', 'Left here on the first sunny day'],
  ['PASSPORT', 'Small book of international stamps'],
  ['TEAPOT', 'Pour from the spout'],
  ['WALLET', 'Usually found empty'],
  ['LUGGAGE', 'Travels on a carousel'],
  ['POSTCARD', 'Wish you were here'],
  ['LIBRARY', 'A building full of borrowed things'],
  ['TUESDAY', 'Missing between Monday and Wednesday'],
  ['GLASSES', 'A pair that helps you see'],
  ['WHISTLE', 'A sound on a string'],
  ['SANDWICH', 'Lunch between slices'],
  ['PATIENCE', 'Often lost in a queue'],
  ['BRIEFCASE', 'A portable office'],
  ['EARRING', 'One half of a glittering pair'],
  ['HOURGLASS', 'Time in a bottle'],
  ['RECEIPT', 'Proof of purchase'],
  ['SHADOW', 'Goes missing in the dark'],
  ['COMPASS', 'Always has a point to make'],
  ['NOTEBOOK', 'A home for ideas'],
  ['MITTEN', 'Four fingers share a room'],
  ['PASSWORD', 'The secret you reset'],
  ['RAILWAY', 'A pair of tracks'],
  ['SCARF', 'A cozy loop'],
  ['TICKET', 'Admit one'],
  ['MEMORY', 'Now what was I saying?'],
  ['MIRROR', 'Reflect on this'],
  ['STAMP', 'Travels in a corner'],
  ['MAP', 'A world you can fold'],
  ['SOCK', 'The dryer kept the other one'],
  ['PENCIL', 'Makes a mark and takes it back'],
]
export const objects = ['Watch', 'Key', 'Camera', 'Bag', 'Hat']
export const people = ['Ada', 'Bea', 'Cal', 'Dot', 'Eli']
const range = (n) => Array.from({ length: n }, (_, i) => i)
function rand(g, n) {
  g.seed = (Math.imul(g.seed, 1664525) + 1013904223) >>> 0
  return Math.floor((g.seed / 4294967296) * n)
}
function shuffle(g, a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(g, i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export const rot = (t) => ((t << 1) & 15) | (t >> 3)
const dirs = [1, 2, 4, 8]
function adj(i, n) {
  return [
    i >= n ? i - n : -1,
    i % n < n - 1 ? i + 1 : -1,
    i < n * (n - 1) ? i + n : -1,
    i % n ? i - 1 : -1,
  ]
}
export function network(g) {
  const seen = new Set([0])
  for (const i of seen)
    adj(i, g.n).forEach((j, k) => {
      if (j >= 0 && g.b[i] & dirs[k] && g.b[j] & dirs[(k + 2) % 4]) seen.add(j)
    })
  return seen
}
function roads(g) {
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
  g.solution = [...g.b]
  do {
    g.b = g.b.map((x) => {
      for (let j = rand(g, 4); j-- > 0;) x = rot(x)
      return x
    })
  } while (network(g).size === n * n)
}
function createLogic(g) {
  const all = range(g.n)
  const permutations = (a) =>
    a.length ? a.flatMap((x) => permutations(a.filter((y) => x !== y)).map((l) => [x, ...l])) : [[]]
  g.answer = shuffle(g, [...all])
  g.b = all.map(() => -1)
  g.clues = []
  let possible = permutations(all)
  const clues = []
  for (const i of all)
    for (const j of all) {
      if (g.answer[i] !== j)
        clues.push([
          people[i] + ' did not lose the ' + objects[j].toLowerCase() + '.',
          (a) => a[i] !== j,
        ])
      if (g.answer[i] + 1 === g.answer[j])
        clues.push([
          people[i] + ' lost the item immediately left of ' + people[j] + '’s.',
          (a) => a[i] + 1 === a[j],
        ])
    }
  for (const [line, test] of shuffle(g, clues)) {
    const p = possible.filter(test)
    if (p.length < possible.length) {
      possible = p
      g.clues.push(line)
    }
    if (p.length === 1) break
  }
}
export function newCase(id, level = 0, seed = Math.floor(Math.random() * 4294967295)) {
  const g = { id, seed, start: seed, level, steps: 0, note: '', sel: -1, score: 0 }
  switch (id) {
    case 0:
      Object.assign(g, {
        n: 7,
        colors: level < 4 ? 5 : 6,
        left: 15,
        target: 55 + Math.min(level * 2, 45),
      })
      deal(g)
      break
    case 1: {
      // Place pairs along reachable paths, with less slack as the player advances.
      const pairs = Math.min(4, 2 + Math.floor(level / 3))
      g.left = pairs + (level < 4 ? 1 : 0)
      g.aim = [58, 32]
      g.parcels = []
      for (let i = 0; i < pairs; i++) {
        const x = 40 + rand(g, 22),
          y = 8 + i * 12 + rand(g, 3)
        const offset = 11 + rand(g, 8)
        const path = arc([x, y])
        for (const dir of [-1, 1]) {
          const [px, py] = path[x - 6 + dir * offset]
          g.parcels.push([px, Math.round(py)])
        }
      }
      break
    }
    case 2: {
      const [word, clue] =
        letters[(level * 7 + Math.floor(level / letters.length)) % letters.length]
      g.word = word
      g.clue = clue
      g.b = shuffle(g, word.split(''))
      g.chosen = []
      break
    }
    case 3:
      g.n = Math.min(6, 3 + Math.floor(level / 2))
      roads(g)
      break
    case 4:
      g.b = range(16).fill(0)
      spawn(g)
      spawn(g)
      g.target = 2 ** Math.min(8, 5 + Math.floor(level / 3))
      break
    case 5:
      g.n = Math.min(5, 3 + Math.floor(level / 3))
      createLogic(g)
      break
    case 6:
      g.n = 7
      g.target = Math.min(12, 4 + level)
      g.b = range(49).fill(0)
      draw(g)
      break
    case 7:
      g.prices = [10 + rand(g, 8), 16 + rand(g, 10), 27 + rand(g, 12)]
      g.cash = 100
      g.stock = [0, 0, 0]
      g.days = 8
      g.news = rand(g, 3)
      g.target = 135 + Math.min(level * 5, 95)
      break
    case 8: {
      g.n = 5
      g.a = 12
      g.b = 12
      g.path = []
      g.replay = false
      g.count = 0
      g.pads = [rand(g, 2) * 4, 20 + rand(g, 2) * 4]
      g.walls = []
      if (level > 0) {
        const free = shuffle(
          g,
          range(25).filter((x) => x !== 12),
        )
        // Two reachable pads and no overlap with walls.
        for (const wall of free.slice(0, Math.min(level + 2, 10))) {
          const reach = new Set([12])
          for (let t = 0; t < 6; t++)
            for (const v of [...reach])
              for (const k of adj(v, 5)) {
                if (k >= 0 && k !== wall && !g.walls.includes(k)) reach.add(k)
              }
          if (reach.size >= 13) {
            g.walls.push(wall)
            g.pads = shuffle(
              g,
              [...reach].filter(
                (v) => Math.abs((v % 5) - 2) + Math.abs(Math.floor(v / 5) - 2) >= 3,
              ),
            ).slice(0, 2)
            if (g.pads.length < 2) g.pads = [...reach].slice(-2)
          }
        }
      }
      g.turns = 6
      break
    }
    case 9:
      g.n = level > 2 ? 6 : 5
      crowd(g)
      g.target = 4 + Math.min(6, level)
      g.left = 3
      break
  }
  return g
}
function crowd(g) {
  g.b = shuffle(g, range(80)).slice(0, g.n ** 2)
  g.find = g.b[rand(g, g.b.length)]
}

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
export function hint(g) {
  for (let i = 0; i < g.b.length; i++)
    for (const j of adj(i, g.n).slice(1, 3)) {
      if (j < 0) continue
      swap(g.b, i, j)
      const found = runs(g).length || (g.b[i] >= 10 && g.b[j] >= 10)
      swap(g.b, i, j)
      if (found) return [i, j]
    }
}
function deal(g) {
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
  } while (!hint(g))
}
function luggage(g, i) {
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
    for (const j of gone) {
      const kind = Math.floor(b[j] / 10)
      for (let k = 0; k < n; k++) {
        if (kind & 1) gone.add(Math.floor(j / n) * n + k)
        if (kind & 2) gone.add((j % n) + n * k)
      }
    }
    g.frames.push({ b: [...b], gone: [...gone] })
    for (const j of gone) b[j] = -1
    Object.assign(b, labels)
    for (let c = 0; c < n; c++) {
      const col = range(n)
        .map((r) => b[r * n + c])
        .filter((v) => v >= 0)
      while (col.length < n) col.unshift(rand(g, g.colors))
      col.forEach((v, r) => (b[r * n + c] = v))
    }
    g.score += gone.size
    lines = runs(g)
    chain++
  }
  g.note = '+' + (g.score - previous) + ' sorted' + (chain > 1 ? ' · ' + chain + ' cascades!' : '')
  if (lines.length || !hint(g)) {
    deal(g)
    g.note += ' · Fresh carousel'
  }
  if (g.score >= g.target) g.end = 'won'
  else if (!g.left) g.end = 'lost'
}
// The pod follows a parabola through the aim point and falls to the ground.
export function arc([x, y]) {
  const a = (62 - y) / (x - 6) ** 2
  return range(96)
    .map((i) => [6 + i, y + a * (6 + i - x) ** 2])
    .filter((p) => p[1] <= 65)
}
function spawn(g) {
  const empty = range(16).filter((i) => !g.b[i])
  if (empty.length) g.b[empty[rand(g, empty.length)]] = rand(g, 8) === 0 ? 4 : 2
}
function slide(g, d) {
  const next = [...g.b]
  for (let i = 0; i < 4; i++) {
    const idx = range(4).map((j) => (d % 2 ? i * 4 + j : j * 4 + i))
    if (d === 1 || d === 2) idx.reverse()
    const row = idx.map((j) => g.b[j]).filter(Boolean)
    for (let j = 0; j < row.length - 1; j++)
      if (row[j] === row[j + 1]) {
        row[j] *= 2
        row.splice(j + 1, 1)
      }
    idx.forEach((k, j) => (next[k] = row[j] || 0))
  }
  if (g.b.some((v, i) => v !== next[i])) {
    g.b = next
    spawn(g)
  }
  if (Math.max(...g.b) >= g.target) g.end = 'won'
  else if (!g.b.some((v, i) => !v || adj(i, 4).some((j) => g.b[j] === v))) g.end = 'lost'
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
]
function draw(g) {
  g.tray = range(3).map(() => rand(g, shapes.length))
  g.sel = 0
}
function fits(g, i, shape) {
  return shapes[shape].every((k) => i + k < 49 && (i % 7) + (k % 7) < 7 && !g.b[i + k])
}
function file(g, i) {
  if (!fits(g, i, g.tray[g.sel])) {
    g.note = 'Leave room for the highlighted shape.'
    return
  }
  for (const k of shapes[g.tray[g.sel]]) g.b[i + k] = g.sel + 1
  g.tray[g.sel] = -1
  if (g.tray.every((v) => v < 0)) draw(g)
  else g.sel = g.tray.findIndex((v) => v >= 0)
  const clear = []
  for (let r = 0; r < 7; r++)
    for (const row of [range(7).map((j) => r * 7 + j), range(7).map((j) => j * 7 + r)])
      if (row.every((j) => g.b[j])) {
        clear.push(...row)
        g.score++
      }
  for (const j of clear) g.b[j] = 0
  if (g.score >= g.target) g.end = 'won'
  else if (!g.tray.some((v) => v >= 0 && g.b.some((_, i) => fits(g, i, v)))) g.end = 'lost'
}
export const balance = (g) => g.stock.reduce((n, v, i) => n + v * g.prices[i], g.cash)
export function play(g, action, x, y) {
  if (g.end) return
  g.note = ''
  g.steps++
  switch (g.id) {
    case 0:
      if (action === 'hint') {
        g.tip = hint(g)
        return
      }
      if (action === 'swap') {
        g.sel = x
        luggage(g, y)
      } else luggage(g, x)
      break
    case 1:
      if (action === 'aim') {
        g.aim = [x, y]
        break
      }
      g.left--
      g.parcels = g.parcels.filter(
        ([a, b]) => !arc(g.aim).some(([c, d]) => Math.hypot(a - c, b - d) < 5),
      )
      if (!g.parcels.length) g.end = 'won'
      else if (!g.left) g.end = 'lost'
      break
    case 2:
      if (action === 'hint') {
        g.note = 'Begins with ' + g.word.slice(0, Math.min(g.word.length - 1, (g.hints || 0) + 1))
        g.hints = (g.hints || 0) + 1
        break
      }
      if (action === 'remove') g.chosen.splice(x, 1)
      else if (!g.chosen.includes(x)) g.chosen.push(x)
      if (g.chosen.map((i) => g.b[i]).join('') === g.word) g.end = 'won'
      else if (g.chosen.length === g.word.length)
        g.note = 'Address unknown. Tap a letter to take it back.'
      break
    case 3:
      if (action === 'hint') {
        g.tip = g.b.findIndex((v, i) => v !== g.solution[i])
        g.note = 'Try rotating the marked tile.'
      } else {
        g.tip = -1
        g.b[x] = rot(g.b[x])
        if (network(g).size === g.b.length) g.end = 'won'
      }
      break
    case 4:
      slide(g, x)
      break
    case 5:
      if (action === 'check') {
        if (g.b.every((v, i) => g.answer[i] === v)) g.end = 'won'
        else g.note = 'Some statements still disagree. Check your assignments.'
        break
      }
      if (g.b[x] === y) g.b[x] = -1
      else {
        g.b = g.b.map((v) => (v === y ? -1 : v))
        g.b[x] = y
      }
      break
    case 6:
      if (action === 'select') g.sel = x
      else file(g, x)
      break
    case 7:
      if (action === 'buy' && g.cash >= g.prices[x]) {
        const qty = Math.floor(g.cash / g.prices[x])
        g.stock[x] += qty
        g.cash -= g.prices[x] * qty
      }
      if (action === 'sell' && g.stock[x]) {
        g.cash += g.prices[x] * g.stock[x]
        g.stock[x] = 0
      }
      if (action === 'next') {
        g.prices = g.prices.map((v, i) => Math.max(4, v + rand(g, 5) + (g.news === i ? 2 : -3)))
        g.news = rand(g, 3)
        g.days--
        if (balance(g) >= g.target) g.end = 'won'
        else if (!g.days) g.end = 'lost'
      }
      break
    case 8: {
      const dest = x === 4 ? g.b : adj(g.b, 5)[x]
      if (dest < 0 || g.walls.includes(dest)) {
        g.note = 'That route is blocked.'
        break
      }
      g.b = dest
      if (!g.replay) {
        g.path.push(dest)
        if (g.path.length === g.turns) {
          g.replay = true
          g.b = 12
          g.note = 'Recording ready. Now steer the second clerk.'
        }
      } else {
        g.a = g.path[g.count++]
        if (g.a !== g.b && g.pads.includes(g.a) && g.pads.includes(g.b)) g.end = 'won'
        else if (g.count === g.turns) g.end = 'lost'
      }
      break
    }
    case 9:
      if (x === g.find) {
        g.score++
        if (g.score >= g.target) g.end = 'won'
        else crowd(g)
      } else {
        g.left--
        g.note = 'Check the details carefully.'
        if (!g.left) g.end = 'lost'
      }
  }
}
