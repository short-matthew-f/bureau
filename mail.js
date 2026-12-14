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
export const mailDelay = (g) => Math.max(158, 315 - 12 * g.chapter - 4 * (g.level % 6))
export function mailStart(g) {
  const n = (g.n = g.chapter < 4 ? 11 : 13),
    h = (n * n - 1) / 2
  g.body = [h, h - 1, h - 2]
  g.dir = 1
  g.walls = []
  g.food = [{ p: h + 3, value: 1 }]
  g.target = 5 + g.chapter * 2 + (g.level % 4)
  g.bumps = 0
  g.bonus = 0
  // Spaced postboxes leave every street traversable, including the edge tunnels.
  const spots = shuffle(
    g,
    range(n * n).filter(
      (i) => (i % n) % 2 === 1 && Math.floor(i / n) % 2 === 1 && Math.abs(i - h) > n,
    ),
  )
  g.walls = spots.slice(0, Math.min(spots.length, Math.floor(g.level / 3) + (g.level % 3)))
  stock(g)
}
function stock(g) {
  const empty = range(g.n * g.n).filter(
    (i) => !g.walls.includes(i) && !g.body.includes(i) && !g.food.some((f) => f.p === i),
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
export function mailStep(g, d, ranks) {
  const n = g.n,
    head = neighbor(g.body[0], n, d)
  if (head === g.body[1]) return false
  if (g.body.slice(0, -1).includes(head) || g.walls.includes(head)) {
    g.bumps++
    g.body.splice(3)
    g.note = 'Mail held safely. Swipe to take another street.'
    return false
  }
  g.dir = d
  g.steps++
  g.body.unshift(head)
  const magnet = ranks[1] && g.steps % (7 - ranks[1]) === 0
  const letter =
    g.food.find((f) => f.p === head) ||
    (magnet && g.food.find((f) => [0, 1, 2, 3].some((k) => neighbor(head, n, k) === f.p)))
  if (letter) {
    g.score += letter.value
    g.bonus += letter.value * (1 + ranks[3])
    g.food = g.food.filter((f) => f !== letter)
    if (g.score % 3 === 0) g.body.length = Math.max(3, g.body.length - ranks[2])
    stock(g)
    if (g.score >= g.target) g.end = 'won'
  } else g.body.pop()
  return true
}
