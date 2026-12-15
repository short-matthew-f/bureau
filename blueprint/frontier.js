import { benefits, scopes, ranks } from './patents.js'

// One live assignment. Its predecessors supply permanent equipment, never extra chores.
export const chapters = {
  2: {
    names: ['Pulp Coast', 'Type Valley', 'Parcel Isles'],
    short: ['Paper', 'Printing', 'Delivery'],
    intro:
      'Move nine civil servants between three regions. The slowest region limits the whole country.',
    lesson:
      'Pulp Coast supplies paper. Type Valley prints labels. Parcel Isles finishes returns. Move staff away from surplus. Regional policy trades speed for income or resilience.',
    modes: ['Assembly', 'Mutual aid', 'Public auction'],
    terms: [
      'The slowest region sets the pace. Balance the three capacities.',
      'Pool 60% of surplus capacity. Fees fall 35%.',
      'Auction excess stock. Double fees, 30% fewer returns.',
    ],
    files: [
      ['The national umbrella', 'It takes three provinces to close it.'],
      ['A census of one', 'Every citizen has listed the same missing hat.'],
      ['Boundary dispute', 'The border has moved. Nobody signed it out.'],
      ['The missing capital', 'The capital is abroad on official business.'],
    ],
  },
  3: {
    names: ['Port Lacuna', 'Cape Elsewhere', 'Isle of Maybe'],
    short: ['Lacuna', 'Cape', 'Isle'],
    intro:
      'Trade cargo between three customs houses. A busy port needs a partner with room for its exports.',
    lesson:
      'Each port sends goods to the next. A route handles the smaller of its exports and its partner’s import capacity. Reverse the lanes, then reduce duties where a queue is forming.',
    modes: ['Clockwise', 'Reverse', 'Free trade'],
    terms: [
      'Trade with the next port.',
      'Trade with the previous port.',
      'Use the stronger partner on each route. Fees fall 40%.',
    ],
    files: [
      ['Consulate in a suitcase', 'Its handle has requested diplomatic immunity.'],
      ['The disputed sea', 'Please return the water separately.'],
      ['Passport for a fog', 'The photograph is unusually accurate.'],
      ['The international date line', 'Customs has seized tomorrow.'],
    ],
  },
  4: {
    names: ['Yesterday', 'Today', 'Tomorrow'],
    short: ['Past', 'Present', 'Future'],
    intro: 'Store time during a slow shift. Spend it after upgrading a more productive one.',
    lesson:
      'Banking stores 20 minutes per hour, up to 12 hours. Send saved time to one era at its current rate. An advance borrows an hour once per posting. Repay it from the bank to reform.',
    modes: ['Bank time', 'Ordinary time', 'Overtime'],
    terms: [
      '80% speed. Save 20 min per hour.',
      'All eras run at normal speed.',
      '150% speed. Fees fall 55%.',
    ],
    files: [
      ['The borrowed afternoon', 'A clerk remembers going home before arriving.'],
      ['Leap second', 'An extra second has been here for six weeks.'],
      ['Conditional Tuesday', 'Tuesday will occur if sufficient interest is shown.'],
      ['The first application', 'It was stamped in 1894. The applicant has yet to be born.'],
    ],
  },
  5: {
    names: ['Memories', 'Chances', 'Identities'],
    short: ['Memories', 'Chances', 'Identities'],
    intro: 'Rebuild lost parts of a life. Every restoration needs two different ingredients.',
    lesson:
      'Each lab divides its output between its own and the previous recipe. A shortage in either ingredient stalls that recipe. Change the split to match demand. A specialist accelerates one recipe at the expense of the others.',
    modes: ['Archivist', 'Optimist', 'Biographer'],
    terms: [
      'Memories +60%, other recipes −15%.',
      'Chances +60%, other recipes −15%.',
      'Identities +60%, other recipes −15%.',
    ],
    materials: ['Names', 'Moments', 'Faces'],
    files: [
      ['The name on the tip of a tongue', 'The claimant is certain it begins with something.'],
      ['The road untaken', 'Deliver it to the fork.'],
      ['My previous self', 'Both versions have brought identification.'],
      ['An ordinary Monday', 'Someone would give anything to have it back.'],
    ],
  },
  6: {
    names: ['First light', 'The long dark', 'Last echo'],
    short: ['Light', 'Dark', 'Echo'],
    intro: 'Bring three cosmic receivers into phase. Find the owner of the last unclaimed thing.',
    lesson:
      'A turn advances the selected dial and the next one by a quarter. Match all three signals to restore the circuit. Aligned receivers handle twice as much. A bearing hint is always free.',
    modes: ['Survey', 'Resonance', 'Deep field'],
    terms: [
      'Balanced reception.',
      'Aligned receivers gain another 50%. Others lose 40%.',
      'Double reception at the least sensitive receiver. Fees fall 30%.',
    ],
    files: [
      ['Undelivered sunrise', 'The recipient star has moved.'],
      ['The far side of forever', 'Leave the parcel with the nearest neighbour.'],
      ['The empty envelope', 'Inside is an entire sky, folded once.'],
      ['File 000 · The Bureau', 'The last unclaimed object in existence appears to be our office.'],
    ],
  },
}
export const file = (s) => chapters[s.post.id].files[s.post.round % 4]
export const finalFile = (s) => s.post?.id === 6 && s.post.round % 4 === 3
export const endings = [
  [
    'Return the Bureau',
    'To the employee on the first shift.',
    'A glove arrives on an empty desk. This time there is a note inside. “I knew you’d find us.” — Margaret',
  ],
  [
    'Leave it open',
    'For the next person who loses something.',
    'The lights stay on. Somewhere a child remembers which pocket to check. Margaret puts the kettle on.',
  ],
  [
    'Misfile it',
    'Under Things That Have Always Been Here.',
    'The universe has no record of the Bureau. Every morning, without fail, the post arrives.',
  ],
]
export const chapterAfter = (s) =>
  !s.post
    ? s.career + 1 >= ranks[2]
      ? 2
      : s.career + 1 >= 3
        ? 1
        : 0
    : Math.min(6, s.post.id + Number(s.post.round === 3))
export function begin(s, old) {
  const id = chapterAfter(old)
  const round = old.post?.id === id ? old.post.round + 1 : 0
  const seed = s.career % 3
  s.post = {
    id,
    round,
    levels: [0, 0, 0],
    done: [0, 0, 0],
    mode: 0,
    staff: [3, 3, 3],
    duties: [1, 1, 1],
    split: [2, 2, 2],
    bank: 0,
    loan: 0,
    dials: [0, 0, 0],
    briefs: [],
    express: 0,
    verdict: -1,
  }
  if (s.book.laws.includes(5)) s.post.levels.fill(1)
  if (s.book.laws.includes(3)) s.post.levels[seed]++
  if (s.book.laws.includes(26)) s.post.levels[(seed + 1) % 3]++
  s.cash += price(s, 0) * 2
}
export function valid(s) {
  const p = s.post
  const int = (v, n) => Number.isInteger(v) && v >= 0 && v <= n
  const triple = (v, n) => Array.isArray(v) && v.length === 3 && v.every((x) => int(x, n))
  return (
    int(s.endings, 7) &&
    (p === null ||
      (!!p &&
        s.book.region &&
        s.career >= 14 &&
        int(p.id, 6) &&
        p.id >= 2 &&
        int(p.round, p.id === 6 ? 1e6 : 3) &&
        triple(p.levels, 10) &&
        int(p.mode, 2) &&
        triple(p.staff, 7) &&
        p.staff.every(Boolean) &&
        p.staff.reduce((a, b) => a + b, 0) === 9 &&
        triple(p.duties, 2) &&
        triple(p.split, 3) &&
        p.split.every(Boolean) &&
        triple(p.dials, 3) &&
        Number.isFinite(p.bank) &&
        p.bank >= 0 &&
        p.bank <= 720 &&
        int(p.express, 100) &&
        int(p.loan, 2) &&
        Array.isArray(p.done) &&
        p.done.length === 3 &&
        p.done.every((v) => Number.isFinite(v) && v >= 0) &&
        Array.isArray(p.briefs) &&
        p.briefs.length <= 3 &&
        p.briefs.every((x) => int(x, 2)) &&
        (p.verdict === -1 || int(p.verdict, 2))))
  )
}
const scale = (s) => 100 * 3 ** (s.post.id - 2)
const base = (s) => scale(s) * (1 + 0.3 * s.career)
export const target = (s) =>
  Math.round(
    base(s) *
      [0, 0, 98000, 450000, 1080000, 3200000, 4400000][s.post.id] *
      (1 + 0.16 * (s.post.round % 4) + 0.12 * Math.min(5, Math.floor(s.post.round / 4))),
  )
export const quota = (s, i) => Math.ceil(target(s) * [0.32, 0.24, 0.18][(i + s.post.round) % 3])
export const price = (s, i) =>
  s.post.levels[i] === 10
    ? Infinity
    : Math.ceil(
        base(s) *
          12 *
          (2.85 + 0.17 * (s.post.id - 2)) ** s.post.levels[i] *
          benefits(s).cost *
          (s.book.laws.includes(30) ? 0.9 : 1),
      )
// A paid shipment counts toward one quota and the return total, but earns
// no fees or filing proceeds. Concentrate it where it saves the most time.
export function shipment(s, i) {
  const p = s.post
  const count = Math.ceil(quota(s, i) * 0.08)
  const cost = Math.ceil(target(s) * (0.085 + 0.025 * p.express))
  return {
    count,
    cost,
    open: p.levels[i] === 10 && p.express < 100 && (s.n < target(s) || p.done[i] < quota(s, i)),
  }
}
export function signals(s) {
  const a = [1, 3, 2, 1][s.post.round % 4],
    b = [2, 1, 3, 3][s.post.round % 4],
    c = [0, 2, 1, 3][s.post.round % 4]
  return [(a + c) % 4, (a + b) % 4, (b + c) % 4]
}
export function bearing(s) {
  const p = s.post,
    goal = signals(s)
  for (let a = 0; a < 4; a++)
    for (let b = 0; b < 4; b++)
      for (let c = 0; c < 4; c++) {
        const v = [a, b, c]
        if (v.every((n, i) => (p.dials[i] + n + v[(i + 2) % 3]) % 4 === goal[i]))
          return v.findIndex(Boolean)
      }
  return -1
}
export function production(s, f, method) {
  const p = s.post,
    tech = benefits(s)
  const mode = p.mode
  const strength = p.levels.map(
    (n, i) =>
      (1 + 0.28 * n) *
      tech.boost[i] *
      [0.76, 1, 1.28][(i + p.round) % 3] *
      (s.book.laws.includes([2, 1, 22][i]) ? 1.2 : 1),
  )
  let rates = strength.slice(),
    fee = 1,
    detail = []
  const next = (i) => (i + 1) % 3
  switch (p.id) {
    case 2: {
      detail = strength.map((v, i) => (v * p.staff[i]) / 3)
      const floor = Math.min(...detail)
      rates = detail.map((v) =>
        mode === 1 ? floor + 0.6 * (v - floor) : floor * (mode === 2 ? 0.7 : 1),
      )
      fee = [1, 0.65, 2][mode]
      break
    }
    case 3: {
      detail = strength.map((v, i) => v * [1.55, 1.05, 0.66][p.duties[i]])
      rates = strength.map((v, i) =>
        Math.min(
          v,
          mode === 2 ? Math.max(detail[next(i)], detail[(i + 2) % 3]) : detail[(i + 1 + mode) % 3],
        ),
      )
      fee = (mode === 2 ? 0.6 : 1) * (0.55 + p.duties.reduce((sum, d) => sum + d, 0) * 0.25)
      break
    }
    case 4:
      rates = rates.map((v) => v * [0.8, 1, 1.5][mode])
      fee = mode === 2 ? 0.45 : 1
      break
    case 5: {
      detail = strength.map((v, i) => [(v * p.split[i]) / 4, (v * (4 - p.split[i])) / 4])
      rates = detail.map(
        ([own], i) => 2 * Math.min(own, detail[next(i)][1]) * (i === mode ? 1.6 : 0.85),
      )
      break
    }
    case 6: {
      const goal = signals(s)
      const weakest = strength.indexOf(Math.min(...strength))
      rates = strength.map(
        (v, i) =>
          v *
          (p.dials[i] === goal[i] ? (mode === 1 ? 3 : 2) : mode === 1 ? 0.6 : 1) *
          (mode === 2 && i === weakest ? 2 : 1),
      )
      fee = mode === 2 ? 0.7 : 1
    }
  }
  const votes = (i) => p.briefs.filter((x) => x === i).length
  const speedScale =
    scale(s) *
    (1 + 0.3 * s.career + 0.005 * s.wins.reduce((a, b) => a + b, 0)) *
    f.speed *
    (1 + 0.2 * votes(0)) *
    [1, 1.5, 0.7, 0.8, 1][method] *
    (method === 4 || s.book.laws.includes(20) ? 1.15 : 1) *
    (s.book.order === 1 ? 1.45 : s.book.order === 3 ? 0.8 : s.book.order === 5 ? 1.4 : 1) *
    (s.book.laws.includes(25) ? 1.15 : 1)
  rates = rates.map(
    (v, i) => v * speedScale * (1 + ((i + p.round) % 3 === 0 ? 0.35 * votes(2) : 0)),
  )
  fee *=
    f.fee * (1 + 0.6 * votes(1)) * [1, 0.65, 1.8, 1, s.book.laws.includes(20) ? 1 : 0.85][method]
  const speed = rates.reduce((a, b) => a + b, 0)
  return {
    rates,
    detail,
    strength,
    speed,
    output: speed,
    input: speed,
    dispatch: speed,
    fee,
    income: fee * speed,
    link: 0,
  }
}
export function work(s, r, seconds) {
  const p = s.post
  r.rates.forEach((v, i) => (p.done[i] += (v * seconds) / 60))
  if (p.id === 4 && p.mode === 0) p.bank = Math.min(720, p.bank + seconds / 180)
}
export const covered = (s) => s.post.done.every((v, i) => v >= quota(s, i))
export const requirement = (s) =>
  s.post.id === 4 && s.post.loan === 1
    ? 'Repay one hour'
    : s.post.id === 6 && bearing(s) !== -1
      ? 'Align the receivers'
      : ''
export const done = (s) => s.n >= target(s) && covered(s) && !requirement(s)
export const complete = (s) =>
  covered(s) && !requirement(s) && (!finalFile(s) || s.post.verdict >= 0)
export const reviewTitle = (s) =>
  finalFile(s)
    ? 'Begin another universe'
    : chapterAfter(s) > s.post.id
      ? 'Promotion · ' + scopes[chapterAfter(s)]
      : 'Review reform'
export const brief = (s) =>
  s.post.briefs.length < 3 && s.n >= (target(s) * (s.post.briefs.length + 1)) / 4
export function operate(s, kind, i) {
  const p = s.post
  if (!p || ![0, 1, 2].includes(i)) return false
  switch (kind) {
    case 'develop': {
      const cost = price(s, i)
      if (s.cash < cost) return false
      s.cash -= cost
      p.levels[i]++
      break
    }
    case 'express': {
      const { count, cost, open } = shipment(s, i)
      if (!open || s.cash < cost) return false
      s.cash -= cost
      s.total += count
      s.n += count
      p.done[i] += count
      p.express++
      break
    }
    case 'policy':
      p.mode = i
      break
    case 'brief':
      if (!brief(s)) return false
      p.briefs.push(i)
      break
    case 'transfer': {
      const to = (i + 1) % 3
      if (p.id !== 2 || p.staff[i] < 2) return false
      p.staff[i]--
      p.staff[to]++
      break
    }
    case 'tariff':
      if (p.id !== 3) return false
      p.duties[i] = (p.duties[i] + 1) % 3
      break
    case 'divide':
      if (p.id !== 5) return false
      p.split[i] = (p.split[i] % 3) + 1
      break
    case 'turn':
      if (p.id !== 6 || bearing(s) < 0) return false
      for (const j of [i, (i + 1) % 3]) p.dials[j] = (p.dials[j] + 1) % 4
      break
    case 'repay':
      if (p.id !== 4 || p.loan !== 1 || p.bank < 60) return false
      p.loan = 2
      p.bank -= 60
      break
    case 'verdict':
      if (!finalFile(s) || !done(s) || p.verdict !== -1) return false
      p.verdict = i
      s.endings |= 1 << i
      break
    case 'legacy':
      if (!s.endings || s.book.seals < 20) return false
      s.book.seals -= 20
      s.legacy++
      break
    default:
      return false
  }
  return true
}
export function goal(s, r) {
  const p = s.post
  if (finalFile(s) && done(s)) return { title: 'Resolve File 000', action: 'verdict' }
  if (p.id === 6 && bearing(s) >= 0)
    return { title: 'Align ' + chapters[6].names[bearing(s)], action: 'tune', id: bearing(s) }
  if (p.loan === 1 && (p.bank >= 60 || p.mode !== 0))
    return { title: p.bank >= 60 ? 'Repay borrowed hour' : 'Bank time to repay', action: 'finance' }
  if (brief(s)) return { title: 'Decide a policy grant', action: 'brief' }
  const remaining = p.done.map((v, i) => (quota(s, i) - v) / r.rates[i])
  const slow = remaining.indexOf(Math.max(...remaining))
  if (p.bank >= 30)
    return { title: 'Send time to ' + chapters[4].names[slow], action: 'tune', id: slow }
  const options = p.levels.map((n, i) => i).filter((i) => price(s, i) <= s.cash)
  let id =
    options.includes(slow) && remaining[slow] > 0
      ? slow
      : options.sort((a, b) => price(s, a) - price(s, b))[0]
  if (id !== undefined) return { title: 'Expand ' + chapters[p.id].names[id], action: 'tune', id }
  const express = remaining[slow] > 0 ? slow : (3 - (p.round % 3)) % 3
  const load = shipment(s, express)
  if (load.open && load.cost <= s.cash)
    return { title: 'Express to ' + chapters[p.id].names[express], action: 'tune', id: express }
  const next = [0, 1, 2].sort((a, b) => price(s, a) - price(s, b))[0]
  if (isFinite(price(s, next)))
    return { title: 'Next · ' + chapters[p.id].names[next], action: 'tune', id: next }
  if (load.open) return { title: 'Plan express delivery', action: 'tune', id: express }
  return { title: 'Review ' + chapters[p.id].modes[p.mode], action: 'policy' }
}
