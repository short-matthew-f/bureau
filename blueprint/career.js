import { benefits } from './patents.js'
import * as world from './frontier.js'
export const branches = ['Engineering', 'Administration', 'Archives', 'Logistics', 'Irregularities']
// A root, two parallel paths and a final project requiring both.
const paths = [[], [0], [0], [1], [2], [3, 4], [5]]
const costs = [2, 3, 3, 5, 5, 7, 10]
export const nodes = [
  ['Ball bearings', 'All offices return 15% more.'],
  ['Wide rollers', 'Press capacity rises 50%. Regional trains carry 20% more.'],
  ['Card punch', 'Index capacity rises 50%. Regional sorting gains 25%.'],
  [
    'Salvage rights',
    'Carry your press fitting into the next office. Start each region with an extra train.',
  ],
  ['Modular works', 'Fittings and depot expansions cost 20% less.'],
  [
    'Self-assembly',
    'Start with a carousel and a second chute. In regions, start every depot one level higher.',
  ],
  ['Parallel lines', 'Double the output of the entire operation.'],
  ['Petty cash', 'Receive $50 now and at each reopening.'],
  ['Fee schedule', 'Earn 20% more per return.'],
  ['Field orders', 'Every solved case awards 50% more returns.'],
  ['Standing budget', 'Carry 10% of your cash through reform, up to $2,000.'],
  ['Deputy director', 'Receive one extra Seal at every reform.'],
  ['Procurement', 'Clerks, cabinets and regional trains cost 25% less.'],
  ['Treasury', 'Double the fee for every item.'],
  ['Tenure', 'Start with at least two clerks, including this office.'],
  ['Fast readers', 'All clerks file 50% faster.'],
  ['Annex', 'Double storage at every cabinet level.'],
  ['Institutional memory', 'Begin with Cross-reference researched, including this office.'],
  ['Carbon copies', 'Carry up to 60 records through reform, limited by new storage.'],
  ['Overflow desk', 'Each slip generated while the cabinet is full earns $1.'],
  [
    'Joint appointments',
    'Keep Logistics active alongside any other setting, without its fee penalty.',
  ],
  ['Night key', 'The office works four extra hours while away.'],
  ['Pneumatics', 'Mail and regional depots handle 50% more.'],
  ['Porters', 'Send three more items per manual dispatch. Regional trains carry 10% more.'],
  ['Express links', 'Earn double rail connections. Double regional share premiums.'],
  ['Through service', 'Reopen with the timetable certified. Regional service runs 15% faster.'],
  ['Spare fleet', 'Start with an extra train or a free mail fitting in a municipal office.'],
  ['Round the clock', 'Double the offline limit, including other extensions.'],
  ['Oddments', 'Earn $12 extra for every unusual find.'],
  ['Magnetic drawer', 'Unusual finds turn up twice as often.'],
  ['Yesterday’s mail', 'Lab studies take half as long. Regional upgrade costs fall 10%.'],
  ['Early edition', 'Further reports cost 40 records instead of 60.'],
  ['Open calendar', 'Choose among all six Mandates at reform.'],
  ['Time loan', 'Gain 40% more returns with Advance notice researched.'],
  ['Impossible stamp', 'Receive two more Seals for completing a Mandate bonus.'],
].map(([name, desc], id) => ({
  name,
  desc,
  cost: costs[id % 7],
  needs: paths[id % 7].map((x) => id - (id % 7) + x),
}))

export const mandates = [
  ['Standard office', 'Run the ordinary service.', 'No extra conditions.'],
  [
    'The Great Umbrella Shortage',
    'Three times the intake. Mail and depots must keep up. Fees fall 35%.',
    'Send 25% more than the reform target.',
  ],
  [
    'The Weatherby Estate',
    '35% fewer returns, triple fees. The estate misplaced most of the house.',
    'Recover ten unusual heirlooms.',
  ],
  [
    'The 25-Hour Day',
    'Twelve extra offline hours and double filing speed. Rail connections and regional service run 20% slower.',
    'File a report from tomorrow.',
  ],
  [
    'The Paperless Initiative',
    'Half the cabinet space. Clerks cost twice as much. Research a discovery with funds when it exceeds the largest cabinet.',
    'Research all four discoveries.',
  ],
  [
    'The Night Express',
    'Twice the connections and 40% faster regional service. Half fees until you certify the timetable or upgrade each depot.',
    'Certify all trains or upgrade every depot twice.',
  ],
  [
    'The Bureau Audit',
    'Fees double. Output falls 25% until you file the first study.',
    'Hold $3,000 when you sign.',
  ],
]
export const mandateBonus = (s) => {
  const b = s.book
  return [
    false,
    s.n >= Math.ceil(target(s) * 1.25),
    s.registry.found >= 10,
    s.registry.forecast > 0,
    s.registry.level === 4,
    s.post
      ? s.post.levels.every((n) => n >= 2)
      : b.region
        ? b.region.depots.every((n) => n >= 2)
        : s.trains.length === 3,
    s.cash >= 3000,
  ][b.order]
}
export function mandateProgress(s) {
  const d = s.book.region,
    a = s.registry
  const [value, goal, unit] = [
    [0, 0, ''],
    [s.n, Math.ceil(target(s) * 1.25), 'returns'],
    [a.found, 10, 'heirlooms'],
    [a.forecast, 1, 'reports'],
    [a.level, 4, 'studies'],
    s.post
      ? [s.post.levels.filter((n) => n >= 2).length, 3, 'branches at level 2']
      : d
        ? [d.depots.filter((n) => n >= 2).length, 3, 'depots at level 2']
        : [s.trains.length, 3, 'trains'],
    [Math.floor(s.cash), 3000, 'dollars'],
  ][s.book.order]
  return value.toLocaleString('en-US') + ' / ' + goal.toLocaleString('en-US') + ' ' + unit
}
export const charter = (career = 0) => ({
  seals: 5 * career,
  laws: [],
  order: 0,
  finished: [],
  found: [],
  display: [],
  region: null,
  history: [],
})
export const has = (s, i) => s.book.laws.includes(i)
export const set = (s, i) => s.book.display.filter((n) => Math.floor(n / 6) === i).length === 6
export const choices = (s) =>
  has(s, 32)
    ? [0, 1, 2, 3, 4, 5, 6]
    : [0, ...[0, 1, 2].map((i) => ((s.career * 3 + i + Math.floor(s.career / 2)) % 6) + 1)]
export const target = (s) =>
  s.post
    ? world.target(s)
    : s.book.region
      ? Math.round(
          24000 * 1.34 ** Math.min(s.career - 3, 12) * (1 + Math.max(0, s.career - 15) / 4),
        )
      : 1000 * (s.career + 1)
export const award = (s) =>
  5 +
  Math.min(6, Math.floor(s.career / 2)) +
  (mandateBonus(s) ? 2 + 2 * has(s, 34) : 0) +
  Number(has(s, 11)) +
  Number(set(s, 5)) +
  benefits(s).grants +
  (s.post ? 5 * (s.post.id - 1) : 0)
export function valid(s) {
  const b = s.book
  const int = (n) => Number.isSafeInteger(n) && n >= 0
  const list = (a, n) =>
    Array.isArray(a) && a.every((i) => int(i) && i < n) && new Set(a).size === a.length
  const triple = (a, max) =>
    Array.isArray(a) && a.length === 3 && a.every((n) => int(n) && n <= max)
  const d = b?.region
  return (
    b &&
    int(b.seals) &&
    int(b.order) &&
    b.order < 7 &&
    list(b.laws, nodes.length) &&
    b.laws.every((i) => nodes[i].needs.every((j) => has(s, j))) &&
    list(b.found, 36) &&
    list(b.display, 36) &&
    b.display.every((i) => b.found.includes(i)) &&
    list(b.finished, 7) &&
    Array.isArray(b.history) &&
    b.history.length <= 10 &&
    b.history.every((h) => Array.isArray(h) && h.length === 3 && h.every(int) && h[0] < 7) &&
    (d === null ||
      (s.auto === 3 &&
        s.career >= 3 &&
        triple(d.depots, 6) &&
        triple(d.trains, 15) &&
        d.trains.every((n) => n > 0) &&
        fleet(d) <= 15 &&
        int(d.sort) &&
        d.sort <= 8 &&
        Array.isArray(d.done) &&
        d.done.length === 3 &&
        d.done.every((n) => Number.isFinite(n) && n >= 0) &&
        int(d.service) &&
        d.service <= 2))
  )
}
export function sync(s) {
  const a = s.registry
  a.space = (has(s, 16) ? 2 : 1) * (s.book.order === 4 ? 0.5 : 1)
  a.pace =
    (1 + benefits(s).staff / 100) *
    (has(s, 15) ? 1.5 : 1) *
    (s.book.order === 3 ? 2 : 1) *
    (set(s, 2) ? 1.2 : 1)
  a.discount = has(s, 12) ? 0.75 : 1
  a.paperless = s.book.order === 4
  a.early = has(s, 31)
}
export function buy(s, i) {
  const n = nodes[i]
  if (
    !Number.isInteger(i) ||
    !n ||
    has(s, i) ||
    s.book.seals < n.cost ||
    !n.needs.every((j) => has(s, j))
  )
    return false
  s.book.seals -= n.cost
  s.book.laws.push(i)
  if (i === 7) s.cash += 50
  if (i === 14) s.registry.staff = Math.max(2, s.registry.staff)
  if (i === 17) s.registry.level = Math.max(1, s.registry.level)
  sync(s)
  return true
}
export const carriedCash = (s) => (has(s, 10) ? Math.min(2000, Math.floor(s.cash * 0.1)) : 0)
export function begin(s, old) {
  const b = s.book,
    a = s.registry
  sync(s)
  s.cash += benefits(s).legacy
  if (has(s, 7)) s.cash += 50
  s.cash += carriedCash(old)
  if (has(s, 14)) a.staff = 2
  if (has(s, 17)) a.level = 1
  if (has(s, 18)) a.files = Math.min(60, old.registry.files, 12 * a.space)
  if (s.career >= 3) {
    b.region = {
      trains: [1 + Number(has(s, 3)), 1 + Number(has(s, 26)), 1],
      depots: Array(3).fill(Number(has(s, 5))),
      sort: 0,
      done: [0, 0, 0],
      service: 0,
    }
    s.n = 0
    s.cash += 230
  } else {
    if (has(s, 3) && old.fits[1][0] >= 0) s.fits[1][0] = old.fits[1][0]
    if (has(s, 5)) s.fits[0][0] = 0
    if (has(s, 5) || has(s, 26)) s.fits[2][0] = 0
    if (has(s, 25)) s.trains = [true, true, true]
  }
}
export function factors(s) {
  const b = s.book,
    a = s.registry,
    o = b.order,
    d = b.region
  const certified = s.post
    ? s.post.levels.every((n) => n > 0)
    : d
      ? d.depots.every((n) => n > 0)
      : s.trains.length === 3
  const speed =
    (1 + 0.01 * b.display.length) *
    (has(s, 0) ? 1.15 : 1) *
    (has(s, 6) ? 2 : 1) *
    (has(s, 33) && a.level >= 4 ? 1.4 : 1) *
    (set(s, 0) ? 1.2 : 1) *
    (o === 2 ? 0.65 : o === 6 && !a.level ? 0.75 : 1)
  const fee =
    (has(s, 8) ? 1.2 : 1) *
    (has(s, 13) ? 2 : 1) *
    (set(s, 1) ? 1.25 : 1) *
    (o === 1 ? 0.65 : o === 2 ? 3 : o === 5 && !certified ? 0.5 : o === 6 ? 2 : 1)
  const rail = (o === 3 ? 0.8 : o === 5 ? 2 : 1) * (has(s, 24) ? 2 : 1)
  const tech = benefits(s)
  return { speed: speed * tech.speed * (1 + s.legacy * 0.02), fee: fee * tech.fee, rail }
}
export const towns = ['Bellhaven', 'Dunmere', 'Northwick']
export const serviceNames = ['All stops', 'Express', 'Parcels only']
export const fleet = (d) => d.trains.reduce((x, y) => x + y, 0)
export const quota = (s, i) =>
  s.post ? world.quota(s, i) : Math.ceil((target(s) * [28, 22, 16][i]) / 100)
export const covered = (s) => s.book.region.done.every((n, i) => n >= quota(s, i))
export function routes(s, method = s.registry.method) {
  const b = s.book,
    d = b.region,
    f = factors(s),
    fast = d.service === 1
  const wagons = d.trains.map(
    (n, i) =>
      n * [12, 9, 6][i] * (has(s, 1) ? 1.2 : 1) * (has(s, 23) ? 1.1 : 1) * (fast ? 1.45 : 1),
  )
  const limits = d.depots.map(
    (n, i) =>
      [16, 12, 9][i] *
      (1 + n * 0.7) *
      (has(s, 22) ? 1.5 : 1) *
      (method === 4 || has(s, 20) ? 2 : 1),
  )
  const supply = (32 + d.sort * 18) * (has(s, 2) ? 1.25 : 1) * (b.order === 1 ? 3 : 1)
  const loaded = wagons.map((v, i) => Math.min(v, limits[i]))
  const load = loaded.reduce((x, y) => x + y, 0)
  const scale =
    Math.min(1, supply / load) *
    (1 + 0.3 * s.career + 0.005 * s.wins.reduce((x, y) => x + y, 0)) *
    f.speed *
    (has(s, 25) ? 1.15 : 1) *
    (b.order === 3 ? 0.8 : b.order === 5 ? 1.4 : 1) *
    [1, 1.5, 0.7, 0.8, 1][method] *
    (d.service === 2 ? 0.7 : 1)
  const boost = benefits(s).boost
  const rates = loaded.map((x, i) => x * scale * boost[i])
  const speed = rates.reduce((x, y) => x + y, 0)
  const premium = (loaded[1] * 0.65 + loaded[2] * 1.8) / load
  const fee =
    (1 + premium * (has(s, 24) ? 2 : 1)) *
    f.fee *
    (fast ? 0.55 : d.service === 2 ? 2 : 1) *
    [1, 0.65, 1.8, 1, has(s, 20) ? 1 : 0.85][method]
  return {
    speed,
    output: speed,
    input: speed,
    dispatch: speed,
    fee,
    income: speed * fee,
    link: 0,
    rates,
    supply,
    load,
    limits,
    wagons,
  }
}
export function regionalCost(s, kind, id) {
  const d = s.book.region
  const v = kind === 'train' ? fleet(d) - 3 : kind === 'sort' ? d.sort : d.depots[id]
  if (v >= (kind === 'train' ? 12 : kind === 'sort' ? 8 : 6)) return Infinity
  return Math.ceil(
    (kind === 'train' ? 220 : kind === 'sort' ? 440 : 300) *
      1.75 ** v *
      benefits(s).cost *
      (kind === 'train' && has(s, 12) ? 0.75 : 1) *
      (kind === 'depot' && has(s, 4) ? 0.8 : 1) *
      (has(s, 30) ? 0.9 : 1),
  )
}
export function route(s, kind, id, from) {
  const d = s.book.region
  if (!d || ![0, 1, 2].includes(id)) return false
  if (kind === 'move') {
    if (![0, 1, 2].includes(from) || from === id || d.trains[from] <= 1) return false
    d.trains[from]--
    d.trains[id]++
    return true
  }
  if (kind === 'service') {
    d.service = id
    return true
  }
  if (!['train', 'sort', 'depot'].includes(kind)) return false
  const cost = regionalCost(s, kind, id)
  if (s.cash < cost) return false
  s.cash -= cost
  if (kind === 'train') d.trains[id]++
  else if (kind === 'depot') d.depots[id]++
  else d.sort++
  return true
}

// Estimate time to the last unmet quota at current rates. Simulation ignores affordability
// so a player can compare saving for a depot with moving a spare train for free.
export function arrival(s, r = routes(s)) {
  const remaining = s.book.region.done.map((n, i) => (quota(s, i) - n) / r.rates[i])
  return Math.ceil(60 * Math.max(0, (target(s) - s.n - s.part) / r.speed, ...remaining))
}
export function forecast(s, kind, id, from) {
  const next = { ...s, cash: 1e12, book: { ...s.book, region: structuredClone(s.book.region) } }
  return route(next, kind, id, from) ? arrival(next) : Infinity
}
export function regionalGoal(s) {
  const d = s.book.region,
    r = routes(s)
  const left = d.done.map((n, i) => Math.max(0, quota(s, i) - n) / r.rates[i])
  const latest = left.indexOf(Math.max(...left))
  const now = arrival(s, r)
  let best = 0,
    kind = 'review',
    id = latest
  function consider(action, i) {
    const cost = regionalCost(s, action, i)
    if (!Number.isFinite(cost)) return
    const wait = (Math.max(0, cost - s.cash) * 60) / r.income
    const saved = now - forecast(s, action, i)
    const score = saved * Math.max(0, 1 - wait / Math.max(1, now))
    if (score > best) {
      best = score
      kind = action
      id = i
    }
  }
  consider('sort', 0)
  for (let i = 0; i < 3; i++) {
    consider('train', i)
    consider('depot', i)
  }
  const title = {
    train: 'Add a train to ' + towns[id],
    sort: 'Expand municipal sorting',
    depot: 'Expand ' + towns[id],
    review: 'Check route coverage',
  }[kind]
  return { action: 'region', id, kind, title }
}
