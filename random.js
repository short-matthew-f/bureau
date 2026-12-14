export const range = (n) => Array.from({ length: n }, (_, i) => i)
export function rand(g, n) {
  g.seed = (Math.imul(g.seed, 1664525) + 1013904223) >>> 0
  return Math.floor((g.seed / 4294967296) * n)
}
export function shuffle(g, a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(g, i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export const rot = (t) => ((t << 1) & 15) | (t >> 3)
export const dirs = [1, 2, 4, 8]
export function adj(i, n) {
  return [
    i >= n ? i - n : -1,
    i % n < n - 1 ? i + 1 : -1,
    i < n * (n - 1) ? i + n : -1,
    i % n ? i - 1 : -1,
  ]
}
