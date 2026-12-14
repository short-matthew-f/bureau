// Retirement commissions, field assignments and the Office of Missing Tomorrows.
// All three run on the office clock, including a capped offline shift.
import * as director from './director.js'
export const commissions = [
  null,
  ['Flying squad', 'Open every posting with all stations at level 5.'],
  ['Carbon charter', 'Begin every career with three levels of Carbon copies.'],
  ['Customs union', 'Fast track pays full fees. Appraisal runs at balanced speed.'],
  ['Return ticket', 'Each hour of Lost Time buys two hours of work at either office.'],
  [
    'Sunlight accord',
    'Keep Solar alignment at any level. Aligned stations elsewhere gain 30% speed.',
  ],
  ['Open borders', 'Begin each career with the speed of three extra branches.'],
  [
    'Second chances',
    'Field teams start fully staffed. Each Galactic or Universal dispatch gives Tomorrow an hour.',
  ],
]
export const state = () => ({
  patents: Array(8).fill(false),
  field: field(),
  future: {
    published: 0,
    loan: 0,
    stock: [0, 0, 0],
    staff: [2, 2, 2],
    machines: [0, 0, 0],
    law: 0,
  },
})
export function restore(s) {
  if (s.service === undefined) {
    s.service = state()
    // Honour retirements that are still on file. Do not alter existing desks.
    for (const [post] of [...s.book.history].reverse()) {
      for (let i = post; i; i--)
        if (!s.service.patents[i]) {
          s.service.patents[i] = true
          break
        }
    }
    return
  }
  const { patents, field: f, future: t } = s.service
  const int = (n, max) => Number.isInteger(n) && n >= 0 && n <= max
  const list = (a, n, ok) => Array.isArray(a) && a.length === n && a.every(ok)
  if (
    !list(patents, 8, (x) => typeof x === 'boolean') ||
    patents[0] ||
    !int(f.round, 1e9) ||
    !(typeof f.reserve === 'number' && f.reserve >= 0 && f.reserve <= 3) ||
    !int(f.speed, 200) ||
    !int(f.seats, 2) ||
    !int(t.loan, 2) ||
    !int(t.published, 1e9) ||
    !list(t.staff, 3, (x) => int(x, 20)) ||
    sum(t.staff) !== clerks(t) ||
    !list(t.machines, 3, (x) => int(x, 8)) ||
    !list(t.stock, 3, (x) => typeof x === 'number' && x >= 0) ||
    !director.valid(t) ||
    !int(t.law, Math.min(volumes.length, Math.floor(t.published / 4)))
  )
    throw Error('Invalid service record')
}
export const sum = (a) => a.reduce((x, y) => x + y, 0)
export const law = (s, id) => s.seals > 0 && s.service.future.law === id
export function available(s, goal, target) {
  const reached = s.desk.done >= goal / 4 && s.book.progress >= target / 4
  const choices = []
  for (let i = s.post - (reached ? 0 : 1); i > 0; i--) if (!s.service.patents[i]) choices.push(i)
  return choices
}
export function field(full = false) {
  return { round: 0, reserve: full ? 3 : 0, speed: 0, seats: 0 }
}
export const interval = (s) =>
  (s.service.field.round === 0 ? 120 : Math.min(2400, 300 + 300 * s.post)) * (law(s, 2) ? 0.5 : 1)
export const nextTeam = (s) => Math.max(0, Math.ceil((1 - s.service.field.reserve) * interval(s)))
export const teams = (s) => Math.floor(s.service.field.reserve)
export function shift(s, seconds) {
  const f = s.service.field
  if (s.post) {
    // Only the first team gets the introductory two-minute rate.
    if (!f.round && f.reserve < 1) {
      const dt = Math.min(seconds, (1 - f.reserve) * interval(s))
      f.reserve += dt / interval(s)
      f.reserve += (seconds - dt) / ((300 + 300 * s.post) * (law(s, 2) ? 0.5 : 1))
    } else f.reserve += seconds / ((300 + 300 * s.post) * (law(s, 2) ? 0.5 : 1))
    f.reserve = Math.min(
      3,
      Math.abs(Math.round(f.reserve) - f.reserve) < 1e-10 ? Math.round(f.reserve) : f.reserve,
    )
  }
  if (s.seals) produce(s, seconds)
}
// Five offers per packet. Matching the dispatch condition rewards a combination.
// Some offices forbid a pair, others discount it or reward holding a seat open.
export const fields = [
  null,
  [
    'Relief train',
    'seats',
    ['Milk train', 'Night sleeper', 'School run', 'Ferry link', 'Rail replacement bus'],
    'The bus has requested a platform. The platform has requested a bus.',
  ],
  [
    'Mobile archive',
    'drawers',
    ['Births', 'Aliases', 'Title deeds', 'Witnesses', 'Obituaries'],
    'Two towns have filed for sole custody of the same Tuesday.',
  ],
  [
    'Border detail',
    'visas',
    ['Embassy', 'Harbour', 'Transit hall', 'Free port', 'Consulate'],
    'The border is abroad on business.',
  ],
  [
    'Relief convoy',
    'trucks',
    ['Flood plain', 'Dry lake', 'Hill district', 'Lower orbit', 'Offshore library'],
    'The emergency map has unfolded into a second emergency.',
  ],
  [
    'Relay crew',
    'channels',
    ['Mercury', 'Venus', 'Mars', 'Europa', 'Titan'],
    'A reply has arrived saying only “Duck.” The original message is still in transit.',
  ],
  [
    'Peace conference',
    'chairs',
    ['Archivists', 'Nomads', 'Replicas', 'Exiles', 'Translators'],
    'Every delegate has brought a different original copy of the treaty.',
  ],
  [
    'Last hearing',
    'witnesses',
    ['Time', 'The claimant', 'Nobody', 'The left glove', 'The Bureau'],
    'The witness swears to tell the whole truth. Please issue a larger room.',
  ],
]

export function assignment(s, mask = 0) {
  const p = s.post,
    f = s.service.field
  if (!p || !Number.isInteger(mask) || mask < 0 || mask > 31) return null
  const [title, unit, names, memo] = fields[p]
  let seed = (p * 17491 + s.careers * 911 + f.round * 7321) >>> 0
  function roll(n) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return (seed >>> 8) % n
  }
  const shuffle = () => {
    const a = [0, 1, 2, 3, 4]
    for (let j = 4; j; j--) {
      let k = roll(j + 1)
      ;[a[k], a[j]] = [a[j], a[k]]
    }
    return a
  }
  const [a, b, mediator] = shuffle(),
    jobs = shuffle()
  const cap = 5 + f.seats + (law(s, 4) ? 1 : 0)
  // Keep at least one solution to the office-specific bonus at every budget.
  const costs = shuffle().map((i) => [1, 1, 2, 2, 3][i])
  if (p === 6) {
    while (costs[a] + costs[b] + costs[mediator] > cap) {
      const j = [a, b, mediator].find((k) => costs[k] > 1)
      costs[j]--
    }
  }
  const on = (i) => !!(mask & (1 << i))
  let count = 0,
    cost = 0,
    returns = 0,
    service = 0,
    speed = 0,
    seats = 0
  const offers = names.map((name, i) => {
    let j = jobs[i],
      n = costs[i]
    if (j === 3 && f.seats === 2) j = 4
    if (j === 2 && f.speed >= 200) j = roll(2)
    const qty = n + roll(2)
    const r = [qty * 2, 0, 0, 0, qty][j],
      q = [0, qty * 2, 0, 0, qty][j],
      v = j === 2 ? Math.min(qty * 6, 200 - f.speed) : 0,
      h = Number(j === 3)
    if (on(i)) {
      count++
      cost += n
      returns += r
      service += q
      speed += v
      seats += h
    }
    return { name, n, r, q, v, h }
  })
  const both = on(a) && on(b),
    pair = names[a] + ' + ' + names[b]
  let bonus = false,
    blocked = false,
    rule
  switch (p) {
    case 1:
      rule = pair + ' share a platform. Save one seat together.'
      bonus = both
      if (bonus) cost--
      break
    case 2:
      rule = pair + ' cross-reference each other. Together clear 2% of the service quota.'
      bonus = both
      if (bonus) service += 4
      break
    case 3:
      rule =
        pair + ' refuse to meet. Choose at most one. Send three groups for 2% of the return quota.'
      blocked = both
      bonus = count >= 3
      if (bonus) returns += 4
      break
    case 4:
      rule = 'Use every truck for an extra 1.5% on both quotas.'
      bonus = cost === cap
      if (bonus) {
        returns += 3
        service += 3
      }
      break
    case 5:
      rule =
        'Relay via ' +
        names[a] +
        ' and leave a channel free for the reply. Clear 3% of the return quota.'
      bonus = on(a) && cost < cap
      if (bonus) returns += 6
      break
    case 6:
      rule = pair + ' need ' + names[mediator] + ' to mediate if seated together.'
      // The mediator must be present for a joint delegation.
      blocked = both && !on(mediator)
      bonus = both && !blocked
      if (bonus) service += 8
      rule += ' A joint delegation clears 4% of the service quota.'
      break
    case 7:
      rule = 'Hear just one of ' + pair + ' for 2.5% service, or both for 2.5% returns.'
      bonus = on(a) || on(b)
      if (both) returns += 5
      else if (bonus) service += 5
      break
  }
  return {
    title,
    unit,
    memo,
    rule,
    offers,
    cap,
    cost,
    returns,
    service,
    speed: Math.min(speed, 200 - f.speed),
    seats,
    bonus,
    blocked,
    valid: !blocked && cost <= cap && count > 0,
  }
}

// Each volume changes the amount of raw material needed at the two hand-offs.
// The fourth publication adds a clerk and a law. Only one law can be in force.
export const volumes = [
  [
    'A week short',
    2,
    3,
    'Overtime',
    'Double offline Lost Time.',
    [
      'Monday was removed from the calendar by popular demand. Payroll has appealed.',
      'Tuesday has been working a double shift without authorization.',
      'A day ending in Y has turned up at the station. Please identify.',
      'The week now contains two Fridays. Nobody has reported the surplus.',
    ],
  ],
  [
    'Weather permitting',
    4,
    2,
    'Tailwind',
    'Field teams return twice as fast.',
    [
      'A cloud has filed a claim for the silver lining.',
      'The forecast is accurate for a town that was never built.',
      'Rain falls upwards. The ocean has asked for a receipt.',
      'We have returned the first snow to a child who missed it.',
    ],
  ],
  [
    'The city underneath',
    1,
    6,
    'Public works',
    'Halve station costs at the main office.',
    [
      'A subway map has applied for planning permission.',
      'Passengers remember a station between stops. The train remembers it too.',
      'The city council has been in session under Platform 4 since 1911.',
      'The city now appears on the map. The map now needs a subway.',
    ],
  ],
  [
    'An extra moon',
    5,
    3,
    'Tidal pool',
    'Send one more unit on each field assignment.',
    [
      'The tide has submitted two conflicting timesheets.',
      'An understudy has been attending the lunar eclipse rehearsals.',
      'Two moons in the pond. One in the sky. Please drain carefully.',
      'The second moon will cover bank holidays.',
    ],
  ],
  [
    'A census of ghosts',
    3,
    5,
    'Next of kin',
    'Every return earns twice the service credit.',
    [
      'The deceased have returned their census forms in person.',
      'Haunting counts as residence. Possession remains under review.',
      'The oldest ghost remembers being afraid of the dark.',
      'The last empty house has registered a forwarding address.',
    ],
  ],
  [
    'The book of almost',
    6,
    2,
    'Carbon paper',
    'Produce twice as many drafts.',
    [
      'An unwritten novel has accrued library fines.',
      'Its author remembers only the dedication.',
      'The missing middle has been found between two other books.',
      'The author would like to borrow the ending.',
    ],
  ],
  [
    'Before the beginning',
    2,
    7,
    'First light',
    'Double history production capacity.',
    [
      'The first sunrise has requested a wake-up call.',
      'An eyewitness remembers what came before time. Please specify when.',
      'The Big Bang was a door slamming. The door denies it.',
      'The universe has been issued a birth certificate. Weight pending.',
    ],
  ],
  [
    'The lost and found',
    5,
    5,
    'Homecoming',
    'Double tomorrow production capacity.',
    [
      'A visitor has asked for the clerk who opened the very first file.',
      'She has the claim tag. It is worn smooth where a thumb would rest.',
      'The drawer slides open. Inside is a single right glove.',
      'The pair leave hand in hand. We close the office for the afternoon.',
    ],
  ],
  [
    'The lunch register',
    7,
    1,
    'Expense account',
    'Triple return fees at the main office.',
    [
      'A table for one has been occupied since the first day of business.',
      'The bread rolls are fresh. The waiter is a listed building.',
      'Margaret has found an open tab in the budget for geological time.',
      'We settle the bill in instalments of continental drift.',
    ],
  ],
  [
    'The ministry of small hours',
    1,
    8,
    'Night edition',
    'Double every press capacity while helping the desk.',
    [
      'A woman has reported a missing hour. It was the one she had to herself.',
      'The hour has been working nights at a clock factory.',
      'It would like to go home but the last bus leaves at midnight.',
      'We move midnight to the next stop. She has time for a chapter.',
    ],
  ],
  [
    'Platform zero',
    4,
    4,
    'Express service',
    'Triple contract speed.',
    [
      'The train to nowhere has arrived. Passengers are asked to remain hypothetical.',
      'A little boy is waiting for a father who took the wrong tomorrow.',
      'The timetable folds neatly down the middle. Two platforms touch.',
      'They meet at the crease. We leave the map folded.',
    ],
  ],
  [
    'The long lunch',
    3,
    3,
    'Lunch cover',
    'Double all press capacity with at least three clerks at every stage.',
    [
      'We have recovered a Thursday with a suspiciously large lunch break.',
      'The previous director is visible through the steam. He looks about twelve minutes older.',
      'He has been holding a place for us. The glove has brought a spoon.',
      'The soup of the day is yesterday’s. For once, we let it go.',
    ],
  ],
]
export const clerks = (t) => 6 + Math.min(8, Math.floor(t.published / 4))
export function volume(t) {
  const index = Math.floor(t.published / 4)
  const [name, a, b, lawName, benefit, story] = volumes[index % volumes.length]
  return {
    index,
    name,
    a,
    b,
    lawName,
    benefit,
    text: story[t.published % 4],
    cost: Math.round(
      [4, 10, 18, 32][t.published % 4] *
        (1 + 1.9 * (Math.min(index, 5) ** 2 + 3 * Math.min(6, Math.max(0, index - 5)))),
    ),
  }
}
export function capacity(s, staff = s.service.future.staff) {
  const t = s.service.future
  return staff.map(
    (n, i) =>
      n *
      [12, 4, 1][i] *
      (1 + t.machines[i] * 0.5) *
      director.factor(s, staff, i) *
      (law(s, 6 + i) ? 2 : 1) *
      ((law(s, 10) && t.loan === 2) || (law(s, 12) && Math.min(...staff) >= 3) ? 2 : 1) *
      (1 + 0.1 * s.seals) *
      [1, 1.6, 0.75][t.loan],
  )
}
export function output(s, seconds, staff = s.service.future.staff) {
  const t = s.service.future,
    { a, b } = volume(t),
    [x, y, z] = capacity(s, staff).map((n) => (n * seconds) / 3600)
  const drafts = t.stock[0] + x,
    histories = Math.min(y, drafts / a),
    stock = t.stock[1] + histories
  const days = Math.min(z, stock / b)
  return [Math.max(0, drafts - histories * a), Math.max(0, stock - days * b), t.stock[2] + days]
}
export function produce(s, seconds) {
  s.service.future.stock = output(s, seconds)
}
export const publishable = (s) =>
  s.seals > 0 && s.service.future.stock[2] + 1e-8 >= volume(s.service.future).cost
export function publish(s) {
  if (!publishable(s)) return false
  const t = s.service.future
  t.stock[2] = Math.max(0, t.stock[2] - volume(t).cost)
  if (++t.published % 4 === 0 && t.published <= 32) t.staff[0]++
  return true
}
export function balance(s) {
  const n = clerks(s.service.future),
    { a, b } = volume(s.service.future)
  let best = -1,
    plan
  for (let i = 1; i < n - 1; i++)
    for (let j = 1; j < n - i; j++) {
      const staff = [i, j, n - i - j]
      const [x, y, z] = capacity(s, staff)
      const rate = Math.min(x / a / b, y / b, z)
      if (rate > best) {
        plan = staff
        best = rate
      }
    }
  return plan
}
export const price = (t, i) => [48, 16, 4][i] * 2 ** t.machines[i]
export function invest(s, i) {
  const t = s.service.future
  if (!s.seals || ![0, 1, 2].includes(i) || t.machines[i] >= 8 || t.stock[i] < price(t, i))
    return false
  t.stock[i] -= price(t, i)
  t.machines[i]++
  return true
}
// The limiting stage decides how long the remaining order will take. Existing
// inventory is consumed before requesting more work from upstream.
export function eta(s) {
  const t = s.service.future,
    { a, b, cost } = volume(t)
  const days = Math.max(0, cost - t.stock[2]),
    histories = Math.max(0, days * b - t.stock[1]),
    drafts = Math.max(0, histories * a - t.stock[0])
  const cap = capacity(s)
  return 3600 * Math.max(...[drafts, histories, days].map((n, i) => (n > 0 ? n / cap[i] : 0)))
}
export function move(s, from, to) {
  const t = s.service.future
  if (
    !s.seals ||
    ![0, 1, 2].includes(from) ||
    ![0, 1, 2].includes(to) ||
    from === to ||
    !t.staff[from]
  )
    return false
  t.staff[from]--
  t.staff[to]++
  return true
}
