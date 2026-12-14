import { choice as lead } from './director.js'
import * as special from './assignments.js'
import * as orders from './orders.js'
import * as personnel from './personnel.js'
import * as service from './service.js'
import * as c from './precedents.js'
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
export const goal = (s) =>
  posts[s.post][2] * (s.post >= 4 && s.book.challenge ? workload(s.seals) : 1)
export const target = (s) => Math.ceil(goal(s) * c.shares[s.post])
export const grant = (s) =>
  Math.min(300 * (s.post + 1), Math.floor(Math.max(0, s.desk.done - goal(s)) / 4))
export const ready = (s) => s.desk.done + 1e-7 >= goal(s) && s.book.progress + 1e-7 >= target(s)
export const directives = [
  'The first station at capacity sets the pace. Studies can let paired items skip Claims or share a parcel.',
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
  [
    'The missing eight minutes',
    'A passenger has misplaced a connection. Restore 800 connections and return 4,800 items.',
    2,
    4800,
  ],
]
export function office() {
  return { cash: 125, done: 0, l: [1, 1, 1], policy: 0 }
}
export function fresh(now = Date.now()) {
  return {
    v: 1,
    personnel: personnel.file(),
    orders: orders.fresh(),
    special: special.fresh(),
    taps: 0,
    book: c.book(),
    service: service.state(),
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
export function award(s) {
  if (s.post === 7 && ready(s)) return (40 + 20 * s.seals) * (s.book.challenge ? 2 : 1)
  if (!s.post) return 0
  // Deputy careers must do some work before qualifying again.
  if (s.post === 1 && s.book.benefits[2] && s.desk.done < 600) return 0
  return (
    Math.floor(s.post ** 1.6) +
    Number(s.desk.done >= goal(s) / 4) +
    Number(s.desk.done >= goal(s) * 0.75) +
    Number(s.book.rank === 3)
  )
}
export const fulfilled = (s) =>
  !!s.job && s.job.done >= jobs[s.job.id][3] && (s.job.id !== 6 || s.job.links >= 800)
export const totalWins = (s) => s.wins.reduce((a, b) => a + b, 0)
export function rates(s, o = s.desk) {
  const temp = o === s.job
  const sizes = o.l.map(
    (x, i) =>
      x ** 1.45 * (temp ? (jobs[o.id][2] === i ? 0.55 : 1) : 1 + specialty(s, [0, 2, 1][i])),
  )
  const post = temp ? -1 : s.post
  const b = s.book
  const pair = c.pairs(s)
  const automated = post > 0 && b.mode === 2 && b.progress + 1e-7 >= target(s)
  const mode = automated ? 0 : b.mode
  const entry = post > 0 ? c.modes[post][mode] : null
  const load = c.studies.reduce((n, t, i) => n + (c.running(b, i) ? t.load / 60 : 0), 0)
  const caps = [...sizes]
  if (!temp) {
    // Effective station capacity in items. A clerk stays on duty during a study.
    caps[0] *= post < 2 ? 2 : 1.15
    if (!post && o.l[1] > 1) caps[1] = 1.25 * (o.l[1] - 1) ** 1.45 * (1 + specialty(s, 2))
    if (post === 1) caps[1] *= 2
    caps[1] = Math.max(0.25, caps[1] - load) / (b.order === 0 ? 1 - pair : 1)
    caps[2] *= (post === 0 ? 1.5 : 1) / (b.order === 1 ? 1 - pair / 2 : 1)
    if (post === 1) caps[2] *= entry[1]
  }
  const base = temp
    ? Math.min(...sizes) * 0.7 + sizes.reduce((a, b) => a + b) * 0.1
    : Math.min(...caps)
  const mod = temp
    ? (1 + specialty(s, 3)) * (lead(s, 2) === 2 ? 2 : 1) * (service.law(s, 11) ? 3 : 1)
    : (1 + s.research[0] * 0.25) *
      (1 + s.perks[0] * 0.3) *
      (1 + s.contracts * 0.04) *
      (1 + totalWins(s) * 0.005) *
      (1 + specialty(s, 5) + s.seals * 0.25)
  const aligned = Math.max(...o.l) - Math.min(...o.l) <= 1
  const patents = s.service.patents
  const customs = !temp && patents[3]
  const boost =
    post === 1
      ? 1 + 0.2 * Math.floor(Math.min(...o.l) / 3)
      : post === 3 && o.policy === 1
        ? 2 / 1.4
        : post === 4
          ? 1 + 0.25 * Math.floor(o.l[2] / 4)
          : post === 5 && (aligned || patents[5])
            ? 1.75
            : post === 6
              ? 1 + 0.02 * s.research.reduce((a, b) => a + b, 0)
              : 1
  const caseBonus = temp ? 1 : 1 + 0.02 * b.best.reduce((a, n) => a + n, 0)
  const factor =
    mod *
    (temp ? 1 : 1 + network(s) * 0.12 + (patents[6] ? 0.36 : 0)) *
    (temp
      ? 1
      : (lead(s, 1) === 2 ? 1.25 : 1) *
        [1, 0.8, 1.4][s.service.future.loan] *
        (1 + s.service.field.speed / 100) *
        (1 + s.service.future.published * 0.03) *
        (post !== 5 && patents[5] && aligned ? 1.3 : 1)) *
    [1, 1.4, customs ? 1 : 0.75][o.policy] *
    boost *
    caseBonus *
    (post > 1 ? entry[1] : 1)
  const speed = base * factor
  const ratio = temp
    ? o.id === 6
      ? [1 / 6, 1 / 12, 1 / 4][o.policy]
      : 0
    : (entry?.[2] ?? 0) * (service.law(s, 5) ? 2 : 1)
  const fee =
    2 *
    (!temp && service.law(s, 9) ? 3 : 1) *
    [1, customs ? 1 : 0.5, post === 3 ? 3 : 2][o.policy] *
    (temp ? 1 : 1 + s.research[1] * 0.4 + specialty(s, 4)) *
    (post === 2 ? 1 + o.l[1] * 0.04 : 1)
  return {
    speed,
    money: fee * speed,
    fee,
    ratio,
    service: speed * ratio,
    capacities: caps.map((x) => x * factor),
    tight: caps.indexOf(Math.min(...caps)),
    automated,
    pair,
  }
}
export function quote(s, o, i) {
  const cost = Math.ceil(
    (o === s.job
      ? 1
      : (service.law(s, 3) ? 0.5 : 1) * 0.9 ** s.research[2] * (1 - specialty(s, 6))) *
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
  const useful = options.find((q) => q.cost <= o.cash && q.more > 1e-9)
  if (useful || options[0].more > 1e-9 || o === s.job) return useful || options[0]
  // If two stations tie, raise the more affordable constraint first.
  const r = rates(s, o)
  return options
    .filter((q) => r.capacities[q.i] <= r.speed + 1e-8)
    .sort((a, b) => a.cost - b.cost)[0]
}
// Allocate one fixed budget to sequential upgrades, quoting each marginal gain
// again after the bottleneck moves. The preview does not mutate either office.
export function plan(s, key, share = 1) {
  const o = s[key],
    draft = { ...o, cash: o.cash * share, l: [...o.l] },
    state = { ...s, [key]: draft }
  // A partially funded set can lose the Solar alignment bonus. Keep the fastest
  // affordable stopping point, even when a later purchase restores the bonus.
  let result = { levels: [...draft.l], cost: 0, rate: rates(state, draft).speed }
  for (let i = 0; i < 400; i++) {
    const next = best(state, draft)
    if (!upgrade(state, draft, next.i)) break
    const rate = rates(state, draft).speed
    if (rate >= result.rate)
      result = { levels: [...draft.l], cost: o.cash * share - draft.cash, rate }
  }
  return result
}
export function upgrade(s, o, i) {
  const { cost } = quote(s, o, i)
  if (o.cash < cost) return false
  o.cash -= cost
  o.l[i]++
  return true
}
function credit(s, o, r, n, dt = 0, offline = false) {
  if (o === s.desk && s.personnel) {
    personnel.track(s, goal(s), target(s), n, n * r.ratio, dt, offline)
    s.personnel.fees += r.fee * n
    if (s.orders.rules[1]) s.orders.held = Math.min(o.cash, s.orders.held) + 0.3 * r.fee * n
  }
  o.done += n
  o.cash += r.fee * n
  if (o === s.desk) {
    s.lifetime += n
    const b = s.book
    b.progress += n * r.ratio
    if (b.order === 0) b.bypass += n * r.pair
    if (b.order === 1) b.packed += (n * r.pair) / 2
  } else if (o.id === 6) o.links += n * r.ratio
}
// Studies and the automatic timetable can change the rate during a single absence.
// Jump to those boundaries, including when applying a case award or Lost Time.
function boundary(s, r) {
  const b = s.book
  return Math.min(
    ...[0, 1].filter((i) => c.running(b, i)).map((i) => c.remaining(s, i)),
    s.post && b.mode === 2 && !r.automated ? (target(s) - b.progress) / r.service : Infinity,
  )
}
function work(s, o, seconds, clock = false, offline = false) {
  const isDesk = o === s.desk
  const before = isDesk ? s.book.progress : 0
  let n = 0,
    pay = 0
  while (seconds > 0) {
    const r = rates(s, o)
    const dt = isDesk ? Math.min(seconds, boundary(s, r)) : seconds
    credit(s, o, r, r.speed * dt, clock ? dt : 0, offline)
    if (isDesk) c.complete(s, dt)
    n += r.speed * dt
    pay += r.money * dt
    seconds -= dt
  }
  return { n, pay, service: isDesk ? s.book.progress - before : 0 }
}
export function draft(s) {
  return {
    ...s,
    personnel: structuredClone(s.personnel),
    special: structuredClone(s.special),
    orders: { ...s.orders, rules: [...s.orders.rules] },
    service: structuredClone(s.service),
    book: structuredClone(s.book),
    desk: { ...s.desk, l: [...s.desk.l] },
  }
}
export function forecast(s, seconds, change) {
  const f = draft(s)
  if (change) change(f)
  return { ...work(f, f.desk, seconds), rate: rates(f).speed }
}
export function eta(s, returns = goal(s), service = target(s)) {
  const f = draft(s)
  let total = 0
  for (;;) {
    const r = rates(f)
    const left = Math.max(
      0,
      (returns - f.desk.done) / r.speed,
      service > f.book.progress ? (service - f.book.progress) / r.service : 0,
    )
    const next = boundary(f, r)
    if (left <= next) return total + left
    work(f, f.desk, next)
    total += next
  }
}
export const pending = (s) => s.post >= 2 && s.desk.done >= goal(s) / 3 && !s.book.appeals[s.post]
export const network = (s) => s.book.appeals.filter((x) => x === 2).length
export function resolveAppeal(s, choice) {
  if (!pending(s) || ![1, 2].includes(choice)) return false
  s.book.appeals[s.post] = choice
  if (choice === 1) {
    // A one-off team clears a fixed part of the queue, including its service cases.
    const n = goal(s) * 0.15
    credit(s, s.desk, { ...rates(s), ratio: c.shares[s.post] }, n)
  }
  return true
}
export function stampValue(s) {
  return (3 + Math.floor(rates(s).speed * 0.15)) * (s.taps % 10 === 9 ? 3 : 1)
}
export function stamp(s) {
  const n = stampValue(s)
  s.taps++
  const r = rates(s)
  credit(s, s.desk, r, n)
  return { n, pay: r.fee * n }
}
function delegate(s) {
  const a = s.orders,
    [smart, reserve, solar, contracts] = orders.eligible(s)
  if (!s.job && contracts && a.types) {
    const id = offers(s).find((id) => a.types & (1 << jobs[id][2]))
    if (id !== undefined && sign(s, id)) a.signed++
  }
  const align = solar && a.rules[2] && s.post === 5 && !s.service.patents[5]
  const buy = smart && a.rules[0]
  if ((!buy && !align) || ready(s)) return
  const o = s.desk,
    funds = Math.max(0, o.cash - (reserve && a.rules[1] ? a.held : 0))
  if (funds < 1) return
  const initial = rates(s).speed
  let p
  if (align) {
    const next = { ...o, l: [...o.l], cash: funds }
    const top = Math.max(...o.l)
    for (let i = 0; i < 400; i++) {
      const low = Math.min(...next.l)
      if ((!buy && top - low <= 1) || low >= 150) break
      let k = next.l.indexOf(low)
      if (!upgrade(s, next, k)) break
      if (Math.max(...next.l) - Math.min(...next.l) <= 1)
        p = { levels: [...next.l], rate: rates(s, next).speed, cost: funds - next.cash }
    }
  } else p = plan(s, 'desk', funds / o.cash)
  if (!p || p.rate < initial * 1.05 || p.cost > funds + 1e-6) return
  a.spent += p.cost
  a.bought += p.levels.reduce((n, x, i) => n + x - o.l[i], 0)
  o.l = p.levels
  o.cash = Math.max(0, o.cash - p.cost)
}
export function tick(s, now = Date.now()) {
  const elapsed = Math.max(0, (now - s.at) / 1000)
  const dt = Math.min(limit(s), elapsed)
  s.at = Math.max(now, s.at)
  const ink = (dt * s.postal.ranks[0]) / 600
  s.postal.ink += ink
  const gained =
    elapsed >= 60
      ? dt *
        (service.law(s, 1) ? 0.2 : 0.1) *
        (lead(s, 2) === 1 ? 1.5 : 1) *
        (1 + s.perks[3] * 0.25 + specialty(s, 8)) *
        (s.post === 7 ? 2 : 1)
      : 0
  s.bank += gained
  service.shift(s, dt)
  special.shift(s.special, dt)
  const b = s.book,
    a = s.orders,
    before = [b.bypass, b.packed, ...b.files]
  const earned = { n: 0, pay: 0, service: 0 }
  const spent = a.spent,
    signed = a.signed,
    bought = a.bought,
    auto = orders.active(s)
  let left = dt
  while (left > 0) {
    const step = auto ? Math.min(left, orders.period - a.elapsed) : left
    if (s.job) work(s, s.job, step)
    const r = work(s, s.desk, step, true, elapsed >= 60)
    for (const k of ['n', 'pay', 'service']) earned[k] += r[k]
    left -= step
    if (auto) {
      a.elapsed += step
      if (a.elapsed >= orders.period - 1e-8) {
        a.elapsed = 0
        delegate(s)
      }
    }
  }
  if (elapsed >= 60) s.personnel.away += dt
  personnel.sample(s, rates(s).speed)
  return {
    elapsed,
    dt,
    gained,
    ink,
    ...earned,
    spent: a.spent - spent,
    signed: a.signed - signed,
    bought: a.bought - bought,
    bypass: b.bypass - before[0],
    packed: b.packed - before[1],
    finished: [0, 1].filter((i) => c.known(b, i) && before[2 + i] !== b.files[i]),
  }
}
export const timeFactor = (s) => (s.service.patents[4] ? 2 : 1)
export function spendTime(s, amount, o = s.desk) {
  const t = Math.min(s.bank, amount)
  if (!o || !(t > 0)) return
  s.bank -= t
  return work(s, o, t * timeFactor(s))
}
function transfer(s, bonus = 0) {
  s.desk = office()
  if (s.service.patents[1]) s.desk.l.fill(5)
  s.service.field = service.field(s.service.patents[7])
  s.desk.cash = (s.desk.cash + 250 * s.perks[1]) * (1 + specialty(s, 7)) + bonus
  s.orders.held = s.orders.rules[1] ? s.desk.cash * 0.3 : 0
  c.chapter(s)
}
export function promote(s) {
  if (!ready(s) || s.post === posts.length - 1) return false
  personnel.transfer(s, true)
  const bonus = grant(s)
  s.book.path[s.post] = s.post ? s.book.mode : s.book.order + 1
  s.post++
  s.personnel.highest = Math.max(s.personnel.highest, s.post)
  transfer(s, bonus)
  return true
}
export const choices = (s) => service.available(s, goal(s), target(s))
export function retire(s, challenge = false, commission = choices(s)[0]) {
  const earned = award(s)
  if (!earned || (commission !== undefined && !choices(s).includes(commission))) return false
  if (commission) s.service.patents[commission] = true
  const won = s.post === 7 && ready(s)
  personnel.transfer(s, won)
  s.medals += earned
  if (won) s.seals = Math.min(3, s.seals + 1)
  if (won) service.produce(s, 3600 * (s.book.challenge ? 24 : 12))
  c.restart(s, earned, won, !!challenge && s.seals > 0)
  s.careers++
  s.research.fill(0)
  if (s.service.patents[2]) s.research[0] = 3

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
  if (!perm) s.orders.held = Math.max(0, s.orders.held - cost)
  r[i]++
  return true
}
export function offers(s) {
  return [0, 1, 2].map((i) => (i + s.contracts) % jobs.length)
}
export function sign(s, id) {
  if (s.job || !offers(s).includes(id)) return false
  s.job = { ...office(), id, links: 0 }
  return true
}
export const bounty = (s) =>
  s.job.id === 6 ? 4 : jobs[s.job.id][3] >= 30000 ? 3 : jobs[s.job.id][3] >= 8000 ? 2 : 1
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

export function dispatch(s, mask) {
  const a = service.assignment(s, mask),
    f = s.service.field
  if (!a?.valid || !service.teams(s) || ready(s)) return false
  // Teams do not generate fees. Cap work at the remaining quota to avoid grants.
  const n = Math.min(Math.max(0, goal(s) - s.desk.done), (goal(s) * a.returns) / 200)
  const q = Math.min(Math.max(0, target(s) - s.book.progress), (target(s) * a.service) / 200)
  if (!n && !q && !a.speed && !a.seats) return false
  personnel.track(s, goal(s), target(s), n, q)
  s.personnel.teams++
  if (s.post === 6 && !(mask & (mask - 1))) personnel.event(s, 2)
  s.desk.done += n
  s.lifetime += n
  s.book.progress += q
  f.speed += a.speed
  f.seats += a.seats
  f.reserve--
  f.round++
  if (s.seals && s.service.patents[7] && s.post >= 6) service.produce(s, 3600)
  return { n, q }
}
