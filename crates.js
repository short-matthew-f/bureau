// Freight travels on rails along each crate's long axis. Crate zero is the shipment.
export function freight(line) {
  return line
    .match(/.../g)
    .map((s) => ({ p: parseInt(s[0], 36), step: Number(s[1]), len: Number(s[2]) }))
}
export function travel(boxes, id) {
  const { p, step, len } = boxes[id],
    taken = new Set()
  for (const b of boxes)
    if (b !== boxes[id]) for (let i = 0; i < b.len; i++) taken.add(b.p + i * b.step)
  const base = step === 1 ? p % 6 : Math.floor(p / 6)
  let low = 0,
    high = 0
  while (base + low > 0 && !taken.has(p + (low - 1) * step)) low--
  while (base + high + len < 6 && !taken.has(p + (high + len) * step)) high++
  return [low, high]
}
export function solve(boxes, budget = 22000, compare = false) {
  const paths = [{ boxes, first: null, depth: 0, starts: 0 }],
    seen = new Map()
  let result,
    starts = 0
  for (let h = 0; h < paths.length && h < budget; h++) {
    const node = paths[h]
    if (result && node.depth > result.par) break
    if (node.boxes[0].p === 16) {
      result ??= { hint: node.first, par: node.depth }
      if (!compare) return result
      starts |= node.starts
    }
    if (result) continue
    for (let j = 0; j < node.boxes.length; j++) {
      const [a, b] = travel(node.boxes, j),
        unit = node.boxes[j]
      for (let d = a; d <= b; d++)
        if (d) {
          const changed = node.boxes.slice()
          changed[j] = { ...unit, p: unit.p + unit.step * d }
          const key = changed.map((v) => v.p.toString(36)).join('')
          // A breadth-first layer is complete before any of its children
          // are visited. Carry every shortest opening into a shared state.
          const next = seen.get(key),
            mask = node.starts || 1 << j
          if (next) {
            if (compare && node.depth + 1 === next.depth) next.starts |= mask
            continue
          }
          const child = {
            boxes: changed,
            first: node.first || [j, d],
            depth: node.depth + 1,
            starts: mask,
          }
          seen.set(key, child)
          paths.push(child)
        }
    }
  }
  if (result) return { ...result, choices: boxes.map((_, i) => i).filter((i) => starts & (1 << i)) }
}
