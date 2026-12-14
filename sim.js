import { postOffice } from './mail.js'
export const posts = [
  [
    'Municipal Office',
    'Junior Clerk',
    1200,
    'One glove, left. Claimant has supplied a right as evidence.',
  ],
  [
    'Regional Office',
    'Senior Clerk',
    12000,
    'The luggage arrived on time. The train is under review.',
  ],
  ['National Archives', 'Archivist', 110000, 'A missing census entry has requested anonymity.'],
  [
    'International Office',
    'Commissioner',
    900000,
    'The border was last seen between two countries.',
  ],
  ['Planetary Bureau', 'Director', 5e6, 'One atmosphere, lightly used.'],
  [
    'Solar System Office',
    'Chief Director',
    25e6,
    'The dark side of the moon has requested a window.',
  ],
  ['Galactic Authority', 'High Commissioner', 120e6, 'The Andromeda file is approaching at speed.'],
  [
    'Universal Bureau',
    'Keeper of Everything',
    500e6,
    'The beginning of time has been found in the wrong drawer.',
  ],
]
export const stations = [
  ['Intake', 'inbox', 'Register incoming items'],
  ['Claims', 'files', 'Match items to owners'],
  ['Dispatch', 'truck', 'Deliver approved returns'],
]
export const policies = ['Balanced', 'Fast track', 'Appraisal']
export const specialties = [
  ['Intake capacity', 0.05],
  ['Dispatch capacity', 0.05],
  ['Claims capacity', 0.05],
  ['Contract speed', 0.05],
  ['Office fees', 0.04],
  ['Office speed', 0.03],
  ['Lower upgrade costs', 0.03],
  ['Starting funds', 0.5],
  ['Lost time earned', 0.1],
  ['Case rewards', 0.05],
]
export const milestones = [5, 25, 100]
export function specialty(s, i) {
  return milestones.filter((t) => s.wins[i] >= t).length * specialties[i][1]
}
export const sealNames = ['First class', 'Interdimensional', 'Eternal', 'Perpetual']
export const workload = (seals) => [1, 3, 7, 14][seals] || 1
export const goal = (s) => posts[s.post][2] * (s.post >= 4 ? workload(s.seals) : 1)
export const directives = [
  'Your slowest operation sets 70% of the pace. The remaining 30% comes from your average capacity.',
  'Coordinated departures. Every three levels at all three stations raise speed by 20%.',
  'Cross-indexing. Each level of Claims adds 4% to the return fee.',
  'Customs clearance. Appraisal earns triple fees here. Fast track doubles throughput.',
  'Satellite network. Every four Dispatch levels add 25% to all returns per second.',
  'Solar power. All stations run 75% faster when their levels are within one of each other.',
  'Universal translation. Each career research level adds 2% to speed.',
  'Time dilation. Recover twice as much lost time and earn double from cases.',
]
export const projects = [
  ['Carbon copies', 'copy', '+25% throughput per level', 650],
  ['Appraisal course', 'search', '+40% fee per return per level', 1100],
  ['Supply agreements', 'package-check', '10% cheaper upgrades per level', 2000],
  ['Special training', 'graduation-cap', '+25% game awards per level', 3200],
]
export const perks = [
  ['Institutional memory', 'landmark', '+30% throughput per level'],
  ['Petty cash', 'banknote', 'Start each posting with $250 more per level'],
  ['Night shift', 'moon', 'Extend offline work by 4 hours per level'],
  ['Timekeeping', 'timer', 'Recover 25% more time per level'],
]
export const jobs = [
  ['Flight 404', 'Recover the luggage. Locating the aircraft is optional.', 0, 3000],
  ['Annual umbrella census', 'The forecast is 100% unclaimed property.', 1, 22000],
  ['Return to sender', 'Deliver the undeliverable, preferably before Tuesday.', 2, 150000],
  ['A matter of gravity', 'Collect all objects currently falling upward.', 0, 8000],
  ['Lost causes', 'Legal has asked us to take another look.', 1, 44000],
  ['The great migration', 'Please return 30,000 left socks to their nesting grounds.', 2, 30000],
]
export function office() {
  return { cash: 125, done: 0, l: [1, 1, 1], policy: 0 }
}
export function fresh(now = Date.now()) {
  return {
    v: 1,
    taps: 0,
    postal: postOffice(),
    stars: Array.from({ length: 10 }, () => []),
    at: now,
    desk: office(),
    post: 0,
    research: [0, 0, 0, 0],
    perks: [0, 0, 0, 0],
    medals: 0,
    wins: Array(10).fill(0),
    games: Array(10).fill(null),
    last: 0,
    job: null,
    contracts: 0,
    bank: 0,
    lifetime: 0,
    careers: 0,
    seals: 0,
    sound: true,
    motion: true,
  }
}
export const limit = (s) => (12 + 4 * s.perks[2]) * 3600
export const award = (s) =>
  s.post === 7 && ready(s) ? 40 + 20 * s.seals : Math.floor(s.post ** 1.6)
export const ready = (s) => s.desk.done >= goal(s)
export const fulfilled = (s) => !!s.job && s.job.done >= jobs[s.job.id][3]
export const totalWins = (s) => s.wins.reduce((a, b) => a + b, 0)
export function rates(s, o = s.desk) {
  const temp = o === s.job
  const sizes = o.l.map(
    (x, i) =>
      x ** 1.45 * (temp ? (jobs[o.id][2] === i ? 0.55 : 1) : 1 + specialty(s, [0, 2, 1][i])),
  )
  const base = Math.min(...sizes) * 0.7 + sizes.reduce((a, b) => a + b) * 0.1
  const mod = temp
    ? 1 + specialty(s, 3)
    : (1 + s.research[0] * 0.25) *
      (1 + s.perks[0] * 0.3) *
      (1 + s.contracts * 0.04) *
      (1 + totalWins(s) * 0.005) *
      (1 + specialty(s, 5) + s.seals * 0.25)
  const post = temp ? -1 : s.post
  const boost =
    post === 1
      ? 1 + 0.2 * Math.floor(Math.min(...o.l) / 3)
      : post === 3 && o.policy === 1
        ? 2 / 1.4
        : post === 4
          ? 1 + 0.25 * Math.floor(o.l[2] / 4)
          : post === 5 && Math.max(...o.l) - Math.min(...o.l) <= 1
            ? 1.75
            : post === 6
              ? 1 + 0.02 * s.research.reduce((a, b) => a + b, 0)
              : 1
  const speed = base * mod * [1, 1.4, 0.75][o.policy] * boost
  const fee =
    2 *
    [1, 0.5, post === 3 ? 3 : 2][o.policy] *
    (temp ? 1 : 1 + s.research[1] * 0.4 + specialty(s, 4)) *
    (post === 2 ? 1 + o.l[1] * 0.04 : 1)
  return { speed, money: fee * speed, fee }
}
export function quote(s, o, i) {
  const cost = Math.ceil(
    (o === s.job ? 1 : 0.9 ** s.research[2] * (1 - specialty(s, 6))) *
      [50, 75, 100][i] *
      1.85 ** (o.l[i] - 1),
  )
  const next = { ...o, l: [...o.l] }
  next.l[i]++
  const temp = o === s.job
  const more = rates(temp ? { ...s, job: next } : s, next).speed - rates(s, o).speed
  return { cost, more }
}
export function best(s, o = s.desk) {
  const options = [0, 1, 2]
    .map((i) => ({ ...quote(s, o, i), i }))
    .sort((a, b) => b.more / b.cost - a.more / a.cost)
  return options.find((q) => q.cost <= o.cash && q.more > 0) || options[0]
}
// Allocate one fixed budget to sequential upgrades, quoting each marginal gain
// again after the bottleneck moves. The preview does not mutate either office.
export function plan(s, key, share = 1) {
  const o = s[key],
    draft = { ...o, cash: o.cash * share, l: [...o.l] },
    state = { ...s, [key]: draft }
  for (let i = 0; i < 400; i++) {
    const next = best(state, draft)
    if (!upgrade(state, draft, next.i)) break
  }
  return { levels: draft.l, cost: o.cash * share - draft.cash, rate: rates(state, draft).speed }
}
export function upgrade(s, o, i) {
  const { cost } = quote(s, o, i)
  if (o.cash < cost) return false
  o.cash -= cost
  o.l[i]++
  return true
}
function work(s, o, seconds) {
  const r = rates(s, o),
    n = r.speed * seconds
  o.done += n
  o.cash += r.money * seconds
  if (o === s.desk) s.lifetime += n
  return { n, pay: r.money * seconds }
}
export function stampValue(s) {
  return (3 + Math.floor(rates(s).speed * 0.15)) * (s.taps % 10 === 9 ? 3 : 1)
}
export function stamp(s) {
  const n = stampValue(s)
  s.taps++
  return work(s, s.desk, n / rates(s).speed)
}
export function tick(s, now = Date.now()) {
  const elapsed = Math.max(0, (now - s.at) / 1000)
  const dt = Math.min(limit(s), elapsed)
  s.at = now
  const ink = (dt * s.postal.ranks[0]) / 600
  s.postal.ink += ink
  const gained =
    elapsed >= 60
      ? dt * 0.1 * (1 + s.perks[3] * 0.25 + specialty(s, 8)) * (s.post === 7 ? 2 : 1)
      : 0
  s.bank += gained
  if (s.job) work(s, s.job, dt)
  return { elapsed, dt, gained, ink, ...work(s, s.desk, dt) }
}
export function spendTime(s, amount, o = s.desk) {
  const t = Math.min(s.bank, amount)
  if (!o || !(t > 0)) return
  s.bank -= t
  return work(s, o, t)
}
function transfer(s) {
  s.desk = office()
  s.desk.cash = (s.desk.cash + 250 * s.perks[1]) * (1 + specialty(s, 7))
}
export function promote(s) {
  if (!ready(s) || s.post === posts.length - 1) return false
  transfer(s)
  s.post++
  return true
}
export function retire(s) {
  if (!award(s)) return false
  s.medals += award(s)
  s.careers++
  if (s.post === 7 && ready(s)) s.seals = Math.min(3, s.seals + 1)
  s.post = 0
  s.research.fill(0)
  transfer(s)
  return true
}
export function researchCost(s, i, perm = false) {
  return perm ? 2 ** s.perks[i] : projects[i][3] * 5 ** s.research[i]
}
export function research(s, i, perm) {
  const cost = researchCost(s, i, perm)
  const source = perm ? s : s.desk,
    k = perm ? 'medals' : 'cash',
    r = perm ? s.perks : s.research
  if (source[k] < cost || r[i] >= 10) return false
  source[k] -= cost
  r[i]++
  return true
}
export function offers(s) {
  return [0, 1, 2].map((i) => (i + s.contracts) % jobs.length)
}
export function sign(s, id) {
  if (s.job || !offers(s).includes(id)) return false
  s.job = { ...office(), id }
  return true
}
export const bounty = (s) => (jobs[s.job.id][3] >= 30000 ? 3 : jobs[s.job.id][3] >= 8000 ? 2 : 1)
export function collect(s) {
  if (!fulfilled(s)) return false
  s.medals += bounty(s)
  s.contracts++
  s.job = null
  return true
}
export function finish(s, i, won) {
  const duration =
    (won ? 105 : 12) *
    (1 + Math.min(0.75, s.wins[i] * 0.025)) *
    (1 + s.research[3] * 0.25 + specialty(s, 9)) *
    (s.post === 7 ? 2 : 1)
  const rewards = work(s, s.desk, duration)
  if (s.job) work(s, s.job, duration)
  if (won) s.wins[i]++
  s.games[i] = null
  return rewards
}
