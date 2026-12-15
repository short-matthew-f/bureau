import { has } from './career.js'
// One slip accompanies each return. Clerks turn slips into searchable records.
export const studies = [
  [
    'Cross-reference',
    10,
    'Two claims describe the same umbrella. Compare the files and unlock four ways to run the line.',
  ],
  [
    'Unusual property',
    26,
    'Spot one unusual item per 40 returns, or one per 10 with Precision. Each earns a $24 tracing fee.',
  ],
  [
    'Misdated postmarks',
    55,
    'Three letters arrived before they were sent. Sort by the date of loss to speed up every clerk by 100%.',
  ],
  [
    'Advance notice',
    105,
    'The next claim has tomorrow’s postmark. Learn to process reports before the loss occurs.',
  ],
]
export const methods = [
  ['Standard', 0, 'Run the line at its normal speed and fees.'],
  ['Mass processing', 0, 'Return 50% more items. Collect 35% less per item.'],
  ['Valuation', 0, 'Appraise each item. Fees rise 80% and the line slows 30%.'],
  [
    'Precision',
    45,
    'Double filing speed and records per slip. Find unusual items four times as often once researched. Returns slow 20%.',
  ],
  [
    'Logistics',
    100,
    'Double mail capacity. Send five parcels by hand and gain eight offline hours. Fees fall 15%.',
  ],
]
export const reports = [
  [
    'The blue umbrella',
    'Mrs. Bell will leave it on the 8:10 tomorrow. She would like it back before then.',
  ],
  [
    'The missing minute',
    'The stationmaster reports a missing minute next Tuesday. He has already spent it.',
  ],
  [
    'A spare key',
    'The owner will put it somewhere safe at noon. No further information is expected.',
  ],
  [
    'A blank receipt',
    'Tomorrow’s lunch bill is missing. Accounts has declined to say what you ordered.',
  ],
]
export const drawers = [12, 32, 64, 128],
  cabinetCosts = [35, 70, 140],
  clerkCosts = [45, 100, 250]
export function registry() {
  return {
    visited: false,
    space: 1,
    pace: 1,
    discount: 1,
    paperless: false,
    early: false,
    slips: 0,
    files: 0,
    phase: 0,
    shelf: 0,
    staff: 1,
    level: 0,
    method: 0,
    permits: 7,
    rare: 0,
    found: 0,
    forecast: 0,
  }
}
export function valid(a) {
  const int = (n) => Number.isSafeInteger(n) && n >= 0
  return (
    a &&
    typeof a.visited === 'boolean' &&
    [
      a.slips,
      a.files,
      a.shelf,
      a.staff,
      a.level,
      a.method,
      a.permits,
      a.rare,
      a.found,
      a.forecast,
    ].every(int) &&
    a.shelf <= 3 &&
    a.staff >= 1 &&
    a.staff <= 4 &&
    a.level <= 4 &&
    a.method <= 4 &&
    a.permits <= 31 &&
    (a.permits & 7) === 7 &&
    (a.permits & (1 << a.method)) !== 0 &&
    (!a.method || a.level > 0) &&
    a.rare < 40 &&
    a.files <= capacity(a) &&
    Number.isFinite(a.phase) &&
    a.phase >= 0 &&
    a.phase < 1
  )
}
export const capacity = (a) => drawers[a.shelf] * (a.space ?? 1)
export const filing = (a) =>
  a.staff * 2 * (a.pace ?? 1) * (a.method === 3 ? 2 : 1) * (a.level >= 3 ? 2 : 1)
export const nextStudy = (a) =>
  studies[a.level] ?? [
    'Tomorrow’s claim',
    a.forecast ? (a.early ? 40 : 60) : 0,
    'Choose how to handle an early report.',
  ]
export function collect(s, n) {
  const a = s.registry
  if (has(s, 19) && a.files >= capacity(a)) s.cash += n * (a.method === 3 ? 2 : 1)
  a.slips += n * (a.method === 3 ? 2 : 1)
  if (a.level < 2) return
  a.rare += n * (a.method === 3 ? 4 : 1) * (has(s, 29) ? 2 : 1)
  const found = Math.floor(a.rare / 40)
  a.rare %= 40
  a.found += found
  s.cash += (has(s, 28) ? 36 : 24) * found
}
export function fileSlips(a, seconds) {
  if (!a.slips || a.files >= capacity(a)) return
  const work = a.phase + (seconds * filing(a)) / 60
  const count = Math.min(Math.floor(work + 1e-9), a.slips, capacity(a) - a.files)
  a.files += count
  a.slips -= count
  a.phase = a.files === capacity(a) || !a.slips ? 0 : Math.max(0, work - count)
}
export function price(a, kind) {
  const cost =
    kind === 'shelf'
      ? cabinetCosts[a.shelf]
      : kind === 'staff'
        ? clerkCosts[a.staff - 1] * (a.paperless ? 2 : 1)
        : NaN
  return Number.isFinite(cost) ? Math.ceil(cost * (a.discount ?? 1)) : undefined
}
export function invoice(a) {
  const need = nextStudy(a)[1],
    max = drawers[3] * (a.space ?? 1)
  const files = Math.min(need, max)
  return { files, cash: (need - files) * 5 }
}
export function ready(s) {
  const bill = invoice(s.registry)
  return s.registry.files >= bill.files && s.cash >= bill.cash
}
export function purchase(s, kind, id) {
  const a = s.registry
  if (kind === 'study') {
    const study = studies[a.level]
    if (!study || id !== a.level || !ready(s)) return false
    const bill = invoice(a)
    a.files -= bill.files
    s.cash -= bill.cash
    a.level++
    return true
  }
  if (kind === 'method') {
    if (!a.level || !Number.isInteger(id) || !methods[id] || a.method === id) return false
    const price = a.permits & (1 << id) ? 0 : methods[id][1]
    if (s.cash < price) return false
    s.cash -= price
    a.permits |= 1 << id
    a.method = id
    return true
  }
  const cost = price(a, kind)
  if (cost === undefined || s.cash < cost) return false
  s.cash -= cost
  a[kind]++
  return true
}
