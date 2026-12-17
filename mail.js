import { range, rand, shuffle } from './random.js'
export const upgrades = [
  ['Sorting loft', 'Earn 6 postmarks per hour per rank, even while away.', 5],
  [
    'Long reach',
    'Pick up letters one square away on every 6th step. Each extra rank shortens the wait.',
    4,
  ],
  ['Parcel folding', 'Fold away another tail segment every third letter.', 3],
  ['First class', 'Earn one extra postmark per letter per rank.', 5],
]
export const price = (s, i) => [5, 12, 10, 16][i] * 2 ** s.postal.ranks[i]
export const postOffice = () => ({ ink: 0, ranks: [0, 0, 0, 0], delivered: 0 })
export function invest(s, i) {
  const p = price(s, i)
  if (s.postal.ink < p || s.postal.ranks[i] >= upgrades[i][2]) return false
  s.postal.ink -= p
  s.postal.ranks[i]++
  return true
}
export const mailDelay = (g) =>
  (g.pace === 1 ? 1.7 : 1) * Math.max(220, 360 - 12 * g.chapter - 4 * (g.level % 6))
export function mailStart(g) {
  const n = (g.n = g.chapter < 4 ? 11 : 13),
    h = (n * n - 1) / 2
  g.body = [h, h - 1, h - 2]
  g.dir = 1
  g.walls = []
  g.food = [{ p: h + 3, value: 1 }]
  g.target = 5 + g.chapter * 2 + (g.level % 4)
  if (g.edition >= 4 && g.level < 12) g.target += 2
  g.bumps = 0
  g.bonus = 0
  // Spaced postboxes leave every street traversable, including the edge tunnels.
  const spots = shuffle(
    g,
    range(n * n).filter(
      (i) => (i % n) % 2 === 1 && Math.floor(i / n) % 2 === 1 && Math.abs(i - h) > n,
    ),
  )
  g.walls = spots.slice(
    0,
    Math.min(
      spots.length,
      Math.floor(g.level / 3) + (g.level % 3) + (g.edition >= 4 && g.level < 9 ? 2 : 0),
    ),
  )
  stock(g)
}
function stock(g) {
  const empty = range(g.n * g.n).filter(
    (i) =>
      ![g.gate, g.depot, g.bag, g.plate].includes(i) &&
      !g.walls.includes(i) &&
      !g.body.includes(i) &&
      !g.food.some((f) => f.p === i),
  )
  while (empty.length && g.food.length < 3 + (g.level % 3 === 2 ? 1 : 0)) {
    const [p] = empty.splice(rand(g, empty.length), 1)
    g.food.push({ p, value: g.level > 1 && rand(g, 5) === 0 ? 2 : 1 })
  }
}
export function neighbor(p, n, d) {
  const x = p % n,
    y = Math.floor(p / n)
  return ((x + [0, 1, 0, -1][d] + n) % n) + n * ((y + [-1, 0, 1, 0][d] + n) % n)
}
export function nightShift(g) {
  // Use the familiar side streets in reverse. Each circuit must actually
  // deliver the express bag, even if the ordinary letter quota is met first.
  g.night = true
  ;[g.depot, g.bag] = [g.bag, g.depot]
  ;[g.gate, g.plate] = [g.plate, g.gate]
  g.walls = g.walls.filter(
    (v) =>
      Math.abs((v % g.n) - (g.gate % g.n)) +
        Math.abs(Math.floor(v / g.n) - Math.floor(g.gate / g.n)) >
      2,
  )
  g.note = 'Meet the mail quota and deliver the red case.'
  return g
}
export function mailStep(g, d, ranks) {
  const n = g.n,
    head = neighbor(g.body[0], n, d)
  if (head === g.body[1]) return false
  if (head === g.gate && !g.body.includes(g.plate)) {
    g.note = 'Gate closed · Hold the switch with your tail.'
    return false
  }
  if (g.body.slice(0, -1).includes(head) || g.walls.includes(head)) {
    g.bumps++
    g.body.splice(3)
    if (g.cargo) {
      g.cargo = 0
      g.pendingFolds = 0
    }
    g.note = 'Mail held safely. Swipe to take another street.'
    return false
  }
  g.dir = d
  g.steps++
  g.body.unshift(head)
  const loading = g.cargo === 1 || (g.bag === head && !g.cargo && !g.express)
  if (g.bag === head && !g.cargo && !g.express) {
    g.cargo = 1
    g.note = 'Express bag · Deliver to the post office.'
  } else if (g.cargo === 1) g.cargo = 2
  if (g.cargo && head === g.depot) {
    g.express = 1
    g.bonus += 3
    g.body.length = Math.max(4, g.body.length - g.cargo - (g.pendingFolds || 0))
    g.pendingFolds = 0
    g.cargo = 0
    g.note = 'Express delivered · +3 postmarks'
  }
  const magnet = ranks[1] && g.steps % (7 - ranks[1]) === 0
  const letter =
    g.food.find((f) => f.p === head) ||
    (magnet && g.food.find((f) => [0, 1, 2, 3].some((k) => neighbor(head, n, k) === f.p)))
  if (letter) {
    g.score += letter.value
    g.bonus += letter.value * (1 + ranks[3])
    g.food = g.food.filter((f) => f !== letter)
    if (g.edition >= 3) g.letters++
    if ((g.edition >= 3 ? g.letters : g.score) % 3 === 0) {
      if (g.cargo) g.pendingFolds = (g.pendingFolds || 0) + ranks[2]
      else g.body.length = Math.max(3, g.body.length - ranks[2])
    }
    stock(g)
  } else if (!loading) g.body.pop()
  if (g.score >= g.target && (!g.night || g.express)) g.end = 'won'
  return true
}
