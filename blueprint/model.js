import * as tech from './patents.js'
import * as world from './frontier.js'
import { discover } from './museum.js'
import * as life from './career.js'
import * as files from './records.js'
import { postOffice } from '../mail.js'
import { timetable, service } from '../rail.js'

export const key = 'bureau.blueprint.1'
export const rooms = [
  'Card index',
  'Claims press',
  'Mail chute',
  'Railway office',
  'Research lab',
  'Historical returns',
  'Records Department',
]
export const short = ['Index', 'Press', 'Mail', 'Railway', 'Lab', 'History', 'Records']
// Each project finishes one tool or delegates one of the three manual jobs.
export const intro = [
  {
    at: 6,
    cost: 6,
    station: 1,
    name: 'Hand stamp',
    title: 'Six forms. Six signatures.',
    copy: 'Accounting has authorized a rubber copy of your signature. One firm stamp will do.',
  },
  {
    at: 12,
    cost: 6,
    station: 0,
    name: 'Matching tags',
    title: 'The same names keep turning up.',
    copy: 'Fit the index with matching tags. It will find the owner of every item. You stamp and dispatch.',
  },
  {
    at: 20,
    cost: 8,
    station: 1,
    name: 'Triplicate plate',
    title: 'Three claims. One stroke.',
    copy: 'Fit a wider plate to the piston and stamp three claims at once. Dispatch the whole stack together.',
  },
  {
    at: 35,
    cost: 15,
    station: 1,
    name: 'Stamping clerk',
    title: 'The press is ready.',
    copy: 'Hire a clerk to run it. The index and press will prepare each stack of three. You handle dispatch.',
  },
  {
    at: 50,
    cost: 15,
    station: 2,
    name: 'Pneumatic chute',
    title: 'The mailroom has found a use for air.',
    copy: 'Fit the tube. Pull the lever once to launch five parcels. The valve still needs a human hand.',
  },
  {
    at: 75,
    cost: 25,
    station: 2,
    name: 'Automatic valve',
    title: 'One last pull of the lever.',
    copy: 'Connect the valve to the press. The line will return four items a minute, even while you’re away.',
  },
]
export function project(s) {
  const next = intro[s.stage]
  if (!s.early) return next
  return { ...next, at: s.n, cost: [3, 3, 4][s.auto] }
}
// The original preview and reformed offices retain their existing gate numbers.
export const gate = (s, n) => n + s.offset
export const watch = (s) => !active(s) && !s.pending && s.n === 7
export const batch = (s) =>
  active(s) ? 0 : Math.min(project(s).at - s.n, s.stage >= 5 ? 5 : s.stage >= 3 ? 3 : 1)
export function work(s) {
  const count = batch(s)
  return [0, 1, 2].map((i) => s.n + (!watch(s) && i < s.step ? count : 0))
}
// Each row is a socket. Funding it once buys the right to switch its fitting.
export const trees = [
  [
    [
      ['Card carousel', '14 IDs/min', 'Raise intake from 8 to 14 items per minute.'],
      ['Fine print', '+$0.50/item', 'Keep 8 identifications per minute and collect a tracing fee.'],
    ],
    [
      ['Central registry', '×2 intake', 'Duplicate the index in a second town.'],
      [
        'Family files',
        '×1.5 fees',
        'Identify the relatives of missing objects and collect a family fee.',
      ],
    ],
  ],
  [
    [
      [
        'Twin feed',
        '8 stamps/min',
        'Keep both shifts running at eight stamps a minute. A second chute can clear the backlog.',
      ],
      [
        'Value scanner',
        '$3 per item',
        'Appraise each find. Three claims per minute, triple the base fee.',
      ],
    ],
    [
      ['Power press', '×2 stamps', 'Double stamping capacity with a second piston.'],
      ['Audit desk', '×1.75 fees', 'Bill for an extraordinarily thorough paper trail.'],
    ],
  ],
  [
    [
      [
        'Second chute',
        '12 parcels/min',
        'Add another pneumatic tube and double the six-parcel limit.',
      ],
      [
        'Registered mail',
        '+$1 per item',
        'Keep the six-parcel limit and charge for proof of delivery.',
      ],
    ],
    [
      ['Sorting loft', '×2 dispatch', 'A night crew works above the ceiling.'],
      ['Express post', '×1.5 fees', 'The postmark guarantees it left before you sent it.'],
    ],
  ],
  [
    [
      [
        'Full trains',
        '+50% returns',
        'Wait for every seat. Return more items but only one in three makes its connection.',
      ],
      [
        'Leave early',
        'All connections',
        'Give up the extra carriages. Every item makes its connection.',
      ],
    ],
    [
      ['Night freight', '×1.6 returns', 'Carry mail on the sleeper service.'],
      ['Through tickets', '×2 links', 'Count the onward journey as a second connection.'],
    ],
  ],
  [
    [
      [
        'Predictive loss',
        '×1.5 returns',
        'Identify tomorrow’s lost items today. Applies to the entire Bureau.',
      ],
      ['Retroactive claims', '×2 fees', 'Charge for all the time the object spent missing.'],
    ],
    [
      [
        'Glove conservation',
        '×2 returns',
        'For every left glove there must be a right. Even if we have to make one.',
      ],
      [
        'Night theories',
        '24h offline',
        'Extend the offline limit from 12 hours to 24 and add 50% to fees.',
      ],
    ],
  ],
  [
    [
      ['Archive lift', '×2 returns', 'Fetch a century’s paperwork in one trip.'],
      ['Antiquities', '×3 fees', 'Calculate interest from the original date of loss.'],
    ],
    [
      ['Time exchange', '×2 links', 'Route time itself through the station.'],
      ['Lost property tax', '×2 fees', 'The past has been very late with its payments.'],
    ],
  ],
]
const prices = [
  [35, 220],
  [20, 150],
  [28, 180],
  [0, 300],
  [110, 500],
  [0, 950],
]
export const cashFor = (id, tier, s) =>
  Math.ceil(prices[id][tier] * (s && life.has(s, 4) ? 0.8 : 1) * (s ? tech.benefits(s).cost : 1))
export function fresh(at = Date.now()) {
  return {
    book: life.charter(),
    patents: tech.blank(),
    post: null,
    legacy: 0,
    endings: 0,
    v: 2,
    queue: 0,
    backlog: false,
    registry: files.registry(),
    stage: 0,
    pending: false,
    early: false,
    offset: 65,
    at,
    n: 0,
    step: 0,
    auto: 0,
    cash: 0,
    part: 0,
    links: 0,
    career: 0,
    total: 0,
    access: Array(6).fill(false),
    fits: Array.from({ length: 6 }, () => [-1, -1]),
    trains: [],
    study: null,
    read: 0,
    motion: true,
    caseLimit: false,
    caseTimes: Array.from({ length: 10 }, () => []),
    sound: true,
    seenCases: 0,
    announcedCases: 0,
    nudges: 0,
    wins: Array(10).fill(0),
    games: Array(10).fill(null),
    stars: Array.from({ length: 10 }, () => []),
    postal: postOffice(),
  }
}
export function restore(raw) {
  const s = JSON.parse(raw, (k, x) => {
    if (
      ['__proto__', 'constructor', 'prototype'].includes(k) ||
      (typeof x === 'string' && /[<>"&]/.test(x))
    )
      throw Error()
    return x
  })
  // Keep purchased machines, in-flight paperwork and any offer already earned.
  if (s.v === 1 && Number.isInteger(s.auto) && s.auto >= 0 && s.auto <= 3) {
    if (s.auto < 3 && s.n > [3, 6, 10][s.auto]) throw Error('Invalid opening')
    s.early = s.auto < 3 && s.n === [3, 6, 10][s.auto]
    s.stage = 2 * s.auto + Number(s.early)
    s.pending = (s.n > 7 || s.auto === 3) && s.fits[5][0] < 0 && !s.career
    s.offset = s.auto === 3 || s.stage === 5 ? 0 : 65
    s.v = 2
  }
  if (!('book' in s)) s.book = life.charter(s.career)
  s.caseLimit = s.caseLimit === true
  s.caseTimes = Array.from({ length: 10 }, (_, i) =>
    Array.isArray(s.caseTimes?.[i]) ? s.caseTimes[i].filter(Number.isFinite).slice(-5) : [],
  )
  s.patents ??= tech.blank()
  s.post ??= null
  s.legacy ??= 0
  s.endings ??= 0
  s.access ??= Array(6).fill(false)
  if (!('registry' in s)) {
    s.registry = files.registry()
    s.registry.slips = s.auto === 3 ? Math.max(0, s.n - (s.offset ? 75 : 10)) : 0
    s.queue = 0
    s.backlog = false
  }
  const num = (x) => Number.isFinite(x) && x >= 0,
    int = (x) => Number.isSafeInteger(x) && x >= 0
  const list = (a, n, fn) => Array.isArray(a) && a.length === n && a.every(fn)
  if (
    !list(s.access, 6, (x) => typeof x === 'boolean') ||
    s.v !== 2 ||
    !life.valid(s) ||
    !tech.validPatents(s) ||
    !world.valid(s) ||
    !int(s.legacy) ||
    !files.valid(s.registry) ||
    !num(s.queue) ||
    s.queue > tray ||
    typeof s.backlog !== 'boolean' ||
    !int(s.stage) ||
    s.stage > 6 ||
    s.auto !== Math.floor(s.stage / 2) ||
    ![0, 65].includes(s.offset) ||
    typeof s.pending !== 'boolean' ||
    typeof s.early !== 'boolean' ||
    (s.early && (s.stage % 2 !== 1 || s.n !== [3, 6, 10][s.auto])) ||
    ![s.cash, s.links, s.part, s.at, s.postal.ink].every(num) ||
    s.part >= 1 ||
    ![s.n, s.career, s.total, s.auto, s.step, s.read].every(int) ||
    s.auto > 3 ||
    s.step > 2 ||
    (s.auto < 3 &&
      (s.step < s.auto || s.n > project(s).at || s.cash + project(s).at - s.n < project(s).cost)) ||
    !list(
      s.fits,
      6,
      (row) => list(row, 2, (x) => [-1, 0, 1].includes(x)) && (row[0] >= 0 || row[1] === -1),
    ) ||
    !Array.isArray(s.trains) ||
    s.trains.length > 3 ||
    !s.trains.every((v) => typeof v === 'boolean') ||
    !list(s.wins, 10, int) ||
    !list(s.games, 10, (g, i) => g === null || (g.id === i && g.level === s.wins[i])) ||
    !list(s.stars, 10, Array.isArray) ||
    !list(s.postal.ranks, 4, int) ||
    (s.study &&
      (!num(s.study.left) || ![0, 1].includes(s.study.option) || ![0, 1].includes(s.study.tier)))
  )
    throw Error('Invalid blueprint')
  life.sync(s)
  if (!files.valid(s.registry)) throw Error('Invalid cabinet')
  // Older careers have no inbox. Treat any game already started as seen.
  if (!int(s.seenCases))
    s.seenCases = s.games.reduce((mask, g, i) => (g || s.wins[i] ? mask | (1 << i) : mask), 0)
  if (!int(s.announcedCases)) s.announcedCases = s.seenCases
  if (!int(s.nudges)) s.nudges = 0
  return s
}
export const due = (s) => s.auto < 3 && s.n === project(s).at
export const fitted = (s, i, tier = 0) => (i === 6 ? visible(s, 6) : s.fits[i][tier] !== -1)
export const active = (s) => s.auto === 3
export const limit = (s) =>
  ((s.fits[4][1] === 1 ? 24 : 12) +
    (s.registry.method === 4 || life.has(s, 20) ? 8 : 0) +
    4 * life.has(s, 21) +
    12 * (s.book.order === 3) +
    6 * life.set(s, 3) +
    tech.benefits(s).hours) *
  3600 *
  (life.has(s, 27) ? 2 : 1)
export const tray = 4
export const rush = (s) => active(s) && !s.career && !fitted(s, 1) && s.n >= gate(s, 14)
export const assistSize = (s) =>
  (s.registry.method === 4 || life.has(s, 20) ? 5 : 1) + 3 * life.has(s, 23)
export function visible(s, i) {
  if (s.book.region) return i === 6
  if (i < 3) return i < s.auto || (i === s.auto && due(s))
  if (!active(s)) return false
  if (i === 6) return fitted(s, 1) && s.n >= gate(s, 40)
  if (i === 3) return s.n >= gate(s, 60)
  if (i === 4) return fitted(s, 3) && [0, 1, 2].filter((j) => fitted(s, j)).length >= 2
  return i === 5 && fitted(s, 4) && fitted(s, 0) && fitted(s, 2)
}
export const caseGates = [3, 3, 2, 3, 4, 0, 0, 2, 5, 5]
export const department = (s, i) => active(s) && (s.access[caseGates[i]] || fitted(s, caseGates[i]))
export const wins = (s) => s.wins.reduce((sum, n) => sum + n, 0)
export function rates(s, method = s.registry.method) {
  if (s.post) return world.production(s, life.factors(s), method)
  if (s.book.region) return life.routes(s, method)
  const mult = life.factors(s)
  const [a, b, c, d, e, f] = s.fits
  const caps = [
    (a[0] === 0 ? 14 : 8) *
      (life.has(s, 2) ? 1.5 : 1) *
      (s.book.order === 1 ? 3 : 1) *
      (a[1] === 0 ? 2 : 1),
    [rush(s) ? 8 : 4, 8, 3][b[0] + 1] *
      (life.has(s, 1) ? 1.5 : 1) *
      (s.book.order === 1 ? 3 : 1) *
      (b[1] === 0 ? 2 : 1),
    (c[0] === 0 ? 12 : 6) *
      (c[1] === 0 ? 2 : 1) *
      (method === 4 || life.has(s, 20) ? 2 : 1) *
      (life.has(s, 22) ? 1.5 : 1),
  ]
  const fee =
    ((b[0] === 1 ? 3 : 1) + (a[0] === 1 ? 0.5 : 0) + (c[0] === 1 ? 1 : 0)) *
    (a[1] === 1 ? 1.5 : 1) *
    (b[1] === 1 ? 1.75 : 1) *
    (c[1] === 1 ? 1.5 : 1) *
    (e[0] === 1 ? 2 : 1) *
    (e[1] === 1 ? 1.5 : 1) *
    (f[0] === 1 ? 3 : 1) *
    (f[1] === 1 ? 2 : 1) *
    [1, 0.65, 1.8, 1, life.has(s, 20) ? 1 : 0.85][method] *
    mult.fee
  const boost = tech.benefits(s).boost
  caps.forEach((v, i) => (caps[i] = v * boost[i]))
  const base = Math.min(...caps)
  const schedule = s.trains.length === 3
  const speed = active(s)
    ? base *
      mult.speed *
      [1, 1.5, 0.7, 0.8, 1][method] *
      (1 + 0.3 * s.career + 0.005 * wins(s)) *
      (d[0] === 0 ? 1.5 : 1) *
      (d[1] === 0 ? 1.6 : 1) *
      (e[0] === 0 ? 1.5 : 1) *
      (e[1] === 0 ? 2 : 1) *
      (f[0] === 0 ? 2 : 1) *
      (schedule ? 1.25 : 1)
    : 0
  const link = d[0] < 0 ? 0 : (d[0] === 0 ? 1 / 3 : 1) * (d[1] === 1 ? 2 : 1) * (f[1] === 0 ? 2 : 1)
  const input = (Math.min(caps[0], caps[1]) * speed) / base
  const dispatch = (caps[2] * speed) / base
  const draining = s.queue > 0 && dispatch > input
  const output = draining ? dispatch : speed
  return {
    caps,
    fee,
    speed,
    input,
    dispatch,
    draining,
    output,
    blocked: s.queue >= tray && input > dispatch,
    income: speed * fee,
    link: link * mult.rail,
    tight: caps.indexOf(base),
  }
}
export function manual(s) {
  if (active(s) || due(s)) return false
  if (watch(s)) {
    if (s.step === 0) s.step = 1
    else {
      s.pending = true
      s.step = s.auto
    }
    return true
  }
  if (++s.step === 3) {
    const count = batch(s)
    s.n += count
    s.cash += count
    s.total += count
    s.step = s.auto
  }
  return true
}
export function install(s) {
  if (!due(s)) return false
  const { cost } = project(s)
  if (s.cash < cost) return false
  s.cash -= cost
  s.early = false
  s.stage++
  s.auto = Math.floor(s.stage / 2)
  s.step = Math.min(s.auto, 2)
  return true
}
export function requirement(s, id, tier) {
  if (id === 6) return 'Visit Records'
  if (!active(s) || !visible(s, id)) return 'Continue the return line'
  if (fitted(s, id, tier)) return ''
  if (tier === 1) {
    if (!fitted(s, id)) return 'Fit the first branch'
    if (id < 3 && !fitted(s, 3)) return 'Open the railway'
    if (id === 3 && s.trains.length < 3) return 'Certify the railway timetable'
    if (id === 4 && s.links < 80) return 'Make 80 rail connections'
    if (id === 5 && s.n < 450) return 'Return 450 items'
  } else {
    if (id === 1 && s.n < gate(s, 30)) return `Reach ${gate(s, 30)} returns`
    if ((id === 0 || id === 2) && !fitted(s, 1)) return 'Choose a press fitting'
    if (id === 0 && s.n < gate(s, 40)) return `Reach ${gate(s, 40)} returns`
    if (id === 5 && s.links < 120) return 'Make 120 rail connections'
  }
  if (id === 4 && s.study) return 'Research in progress'
  return ''
}
export function quote(s, id, tier, option) {
  const owned = fitted(s, id, tier),
    cost = owned ? 0 : cashFor(id, tier, s)
  const next = { ...s, fits: s.fits.map((r) => r.slice()) }
  next.fits[id][tier] = option
  const rule = requirement(s, id, tier)
  return {
    cost,
    rule,
    owned,
    now: rates(s),
    next: rates(next),
    ok: !rule && s.cash >= cost && s.fits[id][tier] !== option,
  }
}
export const studyTime = (s, tier) =>
  (tier ? 180 : 90) / (life.has(s, 30) ? 2 : 1) / (s.book.order === 3 ? 2 : 1)
export function fit(s, id, tier, option) {
  if (![0, 1].includes(option) || ![0, 1].includes(tier) || !trees[id]) return false
  const p = quote(s, id, tier, option)
  if (!p.ok) return false
  s.cash -= p.cost
  if (id === 4 && !p.owned) s.study = { tier, option, left: studyTime(s, tier) }
  else s.fits[id][tier] = option
  return true
}
function credit(s, n, r) {
  s.n += n
  s.total += n
  s.cash += n * r.fee
  s.links += n * r.link
  files.collect(s, n)
}
export function sendTime(s, i, borrow = false) {
  const p = s.post
  if (p?.id !== 4 || ![0, 1, 2].includes(i) || (borrow ? p.loan !== 0 : p.bank < 1)) return false
  const minutes = borrow ? 60 : Math.min(120, Math.floor(p.bank))
  if (borrow) p.loan = 1
  else p.bank -= minutes
  const r = rates(s)
  const n = Math.floor(minutes * r.rates[i])
  p.done[i] += n
  credit(s, n, r)
  return true
}
export function assist(s) {
  if (!active(s) || s.book.region) return false
  credit(s, assistSize(s), rates(s))
  return true
}
export const reportSize = (s) => 40 + tech.benefits(s).reports
export function recordsAction(s, kind, id) {
  if (!visible(s, 6)) return false
  if (kind === 'visit') {
    s.registry.visited = true
    return true
  }
  if (kind !== 'report') return files.purchase(s, kind, id)
  const a = s.registry
  const cost = files.nextStudy(a)[1]
  if (a.level !== 4 || a.files < cost || ![0, 1].includes(id)) return false
  a.files -= cost
  a.forecast++
  if (id === 0) credit(s, reportSize(s), rates(s))
  else s.cash += 80 * rates(s).fee
  return true
}
// Split only at a change of rate or a delivery that a clerk can process.
// Once the cabinets fill, even an overnight absence is a single calculation.
export function tick(s, now = Date.now()) {
  const elapsed = Math.max(0, (now - s.at) / 1000),
    before = { ...s }
  const filed = s.registry.files,
    found = s.registry.found
  s.at = Math.max(now, s.at)
  let remaining = Math.min(elapsed, limit(s))
  const dt = remaining
  if (active(s)) {
    s.postal.ink += (dt * (6 * s.postal.ranks[0] + tech.benefits(s).ink)) / 3600
    while (remaining > 0) {
      const r = rates(s),
        a = s.registry
      const untilRush = !s.career && !fitted(s, 1) && !rush(s) ? gate(s, 14) - s.n : Infinity
      // Once enough paperwork is waiting, skip to the last delivery before
      // the cabinet fills. The overflow bonus starts on the following item.
      const need = files.capacity(a) - a.files
      const nextDelivery = !need
        ? Infinity
        : a.slips < need
          ? 1
          : Math.max(
              1,
              Math.ceil(((need - a.phase) * r.output) / files.filing(a) + s.part - 1e-9) - 1,
            )
      const untilEmpty = r.draining ? (s.queue * 60) / (r.dispatch - r.input) : Infinity
      const step = Math.min(
        remaining,
        s.study?.left ?? Infinity,
        untilEmpty,
        ((Math.min(untilRush, nextDelivery) - s.part) * 60) / r.output,
      )
      const amount = s.part + (step * r.output) / 60
      const count = Math.floor(amount + 1e-9)
      files.fileSlips(a, step)
      if (s.post) world.work(s, r, step)
      else if (s.book.region) r.rates.forEach((v, i) => (s.book.region.done[i] += (v * step) / 60))
      credit(s, count, r)
      s.part = Math.max(0, amount - count)
      const queue = s.queue + ((r.input - r.output) * step) / 60
      s.queue = queue < 1e-8 ? 0 : queue >= tray - 1e-8 ? tray : queue
      if (s.queue >= 1 - 1e-8) s.backlog = true
      remaining -= step
      if (s.study) {
        s.study.left -= step
        if (s.study.left <= 1e-9) {
          const { tier, option } = s.study
          s.fits[4][tier] = option
          s.study = null
        }
      }
    }
  }
  if (active(s) && s.n !== before.n) inspect(s)
  return {
    elapsed,
    dt,
    filed: s.registry.files - filed,
    found: s.registry.found - found,
    backlog: !before.backlog && s.backlog,
    n: s.n - before.n,
    cash: s.cash - before.cash,
    links: s.links - before.links,
    discovery: !!before.study && !s.study,
  }
}
export const caseSeconds = (s) =>
  105 * (1 + tech.benefits(s).case / 100) * (life.has(s, 9) ? 1.5 : 1) * (life.set(s, 4) ? 1.25 : 1)
export function completeCase(s, id, won) {
  s.games[id] = null
  if (!won) return
  const r = rates(s),
    count = Math.ceil((r.speed * caseSeconds(s)) / 60)
  const cash = s.cash
  if (s.post) r.rates.forEach((v, i) => (s.post.done[i] += (count * v) / r.output))
  credit(s, count, r)
  s.wins[id]++
  return { n: count, pay: s.cash - cash }
}
export function train(s) {
  const i = s.trains.length,
    k = s.career + 1
  if (!fitted(s, 3) || i >= 3) return null
  const roster = k + (s.book.order === 3 ? 7 : 0)
  const t = service(i, roster),
    full = timetable(i, true, roster),
    early = timetable(i, false, roster)
  return { ...t, full, early }
}
export function certify(s, wait) {
  const t = train(s)
  if (!t || wait !== t.full.connects) return false
  s.trains.push(wait)
  return true
}
export const target = life.target
export const reformable = (s) =>
  s.n >= target(s) && (s.post ? world.complete(s) : s.book.region ? life.covered(s) : fitted(s, 5))
export const inspect = (s) => discover(s, life.quota, limit(s) / 3600)
export function reform(s, order = 0) {
  if (!reformable(s) || !life.choices(s).includes(order)) return false
  inspect(s)
  const old = { ...s }
  const b = s.book
  const award = life.award(s)
  if (b.order && life.mandateBonus(s) && !b.finished.includes(b.order)) b.finished.push(b.order)
  b.history.unshift([b.order, s.n, award])
  b.history.length = Math.min(b.history.length, 10)
  b.seals += award
  b.order = order
  s.access = s.access.map((seen, i) => seen || fitted(s, i))
  Object.assign(s, {
    auto: 3,
    offset: 0,
    queue: 0,
    backlog: false,
    registry: files.registry(),
    step: 2,
    n: 30,
    part: 0,
    links: 0,
    cash: 20,
    career: s.career + 1,
    fits: fresh().fits,
    study: null,
    trains: [],
  })
  life.begin(s, old)
  if (s.career >= tech.ranks[2]) world.begin(s, old)
  inspect(s)
  return true
}
export function preview(s, order = 0) {
  const next = structuredClone(s)
  return reform(next, order) ? next : null
}
// One recommendation at a time. A proposed task never depends on a future purchase.
export function priority(s) {
  if (!active(s))
    return {
      id: s.auto,
      title: due(s) ? project(s).name : 'Return the next item',
      action: due(s) ? 'install' : 'work',
    }
  if (s.post)
    return reformable(s)
      ? { id: 0, action: 'reform', title: world.reviewTitle(s) }
      : world.goal(s, rates(s))
  if (s.book.region) {
    if (reformable(s)) return { id: 0, action: 'reform', title: 'Review regional reform' }
    return life.regionalGoal(s)
  }
  if (!fitted(s, 1) && s.backlog && s.n < gate(s, 30))
    return { id: 2, title: 'Inspect the mail backlog', action: 'queue' }
  if (!fitted(s, 1))
    return s.n < gate(s, 30)
      ? { id: 1, title: `Reach ${gate(s, 30)} returns for a press fitting`, action: 'help' }
      : { id: 1, title: 'Choose a press fitting' }
  const a = s.registry
  if (
    visible(s, 6) &&
    ((a.level === 3 && files.ready(s)) || (a.level === 4 && !a.forecast) || !reformable(s))
  ) {
    if (a.level === 4 && !a.forecast)
      return { id: 6, title: 'Read tomorrow’s claim', action: 'records', task: 'report' }
    const [name, need] = files.nextStudy(a)
    if (!a.visited && a.files < need && a.level === 0)
      return { id: 6, title: 'Follow the paper trail', action: 'records', task: 'visit' }
    if (files.ready(s) && a.level < 4)
      return { id: 6, title: 'Study · ' + name, action: 'records', task: 'study' }
    if (files.capacity(a) < need && s.cash >= files.price(a, 'shelf'))
      return { id: 6, title: 'Expand record storage', action: 'records', task: 'shelf' }
    if (
      a.level >= 1 &&
      a.level < 4 &&
      a.staff < 4 &&
      s.cash >= files.price(a, 'staff') &&
      a.slips >= 5 &&
      a.files < files.capacity(a)
    )
      return { id: 6, title: 'Hire a records clerk', action: 'records', task: 'staff' }
  }
  if (s.n >= gate(s, 60) && !fitted(s, 3)) return { id: 3, title: 'Open the railway' }
  if (!fitted(s, 2) && s.fits[1][0] === 0) return { id: 2, title: 'Clear the mail bottleneck' }
  if (!fitted(s, 0) && s.n >= gate(s, 40)) return { id: 0, title: 'Expand the card index' }
  if (!fitted(s, 2)) return { id: 2, title: 'Choose a mail fitting' }
  if (!fitted(s, 3))
    return { id: 1, title: `Return ${gate(s, 60)} items for the railway`, action: 'help' }
  if (!s.study && !fitted(s, 4)) return { id: 4, title: 'Begin Bureau research' }
  if (train(s)) return { id: 3, title: 'Certify the railway timetable', action: 'train' }
  if (visible(s, 5) && !fitted(s, 5) && s.links >= 120)
    return { id: 5, title: 'Recover the missing century' }
  if (reformable(s)) return { id: 5, title: 'Review Bureau reform', action: 'reform' }
  const r = rates(s)
  for (const id of [...new Set([r.tight, 4, 3, 1, 0, 2, 5])]) {
    if (!requirement(s, id, 1) && !fitted(s, id, 1))
      return { id, tier: 1, title: 'Expand ' + rooms[id] }
  }
  if (s.study) return { id: 4, title: 'Research in progress', action: 'study' }
  if (!fitted(s, 5)) return { id: 3, title: 'Make 120 rail connections', action: 'help' }
  return { id: 5, title: 'Reach ' + target(s) + ' returns for reform', action: 'help' }
}

// Wins expire individually. A break ends as soon as the oldest win expires.
export function allowance(s, id, now = Date.now()) {
  if (!s.caseLimit) return { wait: 0, label: '' }
  const wins = s.caseTimes[id].filter((t) => t > now - 3600000)
  if (wins.length < 5) return { wait: 0, label: 5 - wins.length + ' left' }
  const wait = Math.min(...wins) + 3600000 - now
  return { wait, label: 'Next level in ' + Math.ceil(wait / 60000) + ' min' }
}
