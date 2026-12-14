// Entries are append-only. IDs survive renamed awards, sorting and retirement.
export function file(s) {
  return {
    start: s?.taps ?? 0,
    partial: !!s?.desk.done,
    age: 0,
    first: [null, null],
    fast: Array(8).fill(null),
    highest: s
      ? Math.max(
          s.post,
          ...s.book.history.map((h) => h[0]),
          s.seals ? 7 : 0,
          s.book.best.findLastIndex(Boolean),
          s.service.patents.findLastIndex(Boolean),
        )
      : 0,
    away: 0,
    teams: 0,
    fees: 0,
    peak: 0,
    chart: [],
    events: [],
    earned: [],
    letters: [],
    read: 0,
    ink: 0,
  }
}
export function restore(s) {
  if (s.personnel === undefined) s.personnel = file(s)
  const p = s.personnel,
    num = (x) => Number.isFinite(x) && x >= 0,
    integer = (x, max) => Number.isInteger(x) && num(x) && x <= max,
    list = (a, n, f) => Array.isArray(a) && a.length === n && a.every(f),
    optional = (x) => x === null || num(x),
    ids = (a, n) =>
      Array.isArray(a) &&
      a.length <= n &&
      a.every((x) => integer(x, n - 1)) &&
      new Set(a).size === a.length
  if (
    ![p.start, p.age, p.away, p.teams, p.fees, p.peak].every(num) ||
    typeof p.partial !== 'boolean' ||
    !integer(p.highest, 7) ||
    !list(p.first, 2, optional) ||
    !list(p.fast, 8, optional) ||
    !ids(p.events, 6) ||
    !ids(p.earned, 134) ||
    !ids(p.letters, notes.length) ||
    !integer(p.read, p.letters.length) ||
    !integer(p.ink, 2) ||
    !Array.isArray(p.chart) ||
    p.chart.length > 36 ||
    !p.chart.every((row) => list(row, 3, num) && integer(row[1], 7))
  )
    throw Error('Invalid personnel file')
}
function add(a, id) {
  if (!a.includes(id)) a.push(id)
}
export function event(s, id) {
  add(s.personnel.events, id)
}
// Capture crossing times inside each constant-rate interval. Case credit and
// Lost Time advance the quotas instantly, without adding fictitious hours.
export function track(s, goal, target, n, q, dt = 0, offline = false) {
  const p = s.personnel
  if (!p) return
  const before = p.first.every((x) => x !== null)
  ;[goal - s.desk.done, target - s.book.progress].forEach((left, i) => {
    const amount = i ? q : n
    if (p.first[i] === null && left <= amount + 1e-7)
      p.first[i] = p.age + (left > 0 && amount ? Math.min(1, left / amount) * dt : 0)
  })
  p.age += dt
  if (!before && p.first.every((x) => x !== null)) {
    if (!p.partial && s.post && Math.abs(p.first[0] - p.first[1]) <= 5) event(s, 1)
    if (offline && s.post < 7 && (s.desk.done < goal || s.book.progress < target)) event(s, 4)
  }
}
export function transfer(s, complete) {
  const p = s.personnel
  if (complete) {
    if (!p.partial) {
      if (p.start === s.taps) event(s, 0)
      const t = Math.max(...p.first.map((x) => x ?? p.age))
      p.fast[s.post] = Math.min(p.fast[s.post] ?? Infinity, t)
    }
    if (s.post === 7 && s.book.answers.length === 3 && !s.book.answers.some(Boolean)) event(s, 3)
    if (s.post === 7 && s.book.challenge) event(s, 5)
  }
  p.highest = Math.max(p.highest, s.post)
  p.age = 0
  p.first = [null, null]
  p.partial = false
  p.start = s.taps
}
export function sample(s, rate) {
  const p = s.personnel,
    prev = p.chart.at(-1)
  p.peak = Math.max(p.peak, rate)
  if (
    !prev ||
    prev[1] !== s.post ||
    Math.abs(rate - prev[2]) >= prev[2] * 0.05 ||
    s.at - prev[0] >= 3600000
  ) {
    p.chart.push([s.at, s.post, rate])
    if (p.chart.length > 36) p.chart.shift()
  } else prev[2] = rate
}
const notes = [
  [
    'Personnel',
    'Terms of employment',
    'Welcome. Until your name badge arrives, please answer to “Excuse me.” The previous director went to lunch and has yet to be located.',
  ],
  [
    'Margaret · Accounting',
    'One left glove',
    'Please stop entering “lonely” in the depreciation column. I know. I had to sit with it at lunch.',
  ],
  [
    'Promotion notice',
    'Regional appointment',
    'The glove will be joining you on the train. It has asked for a window seat and, rather pointedly, a return ticket.',
  ],
  [
    'Incident report 08',
    'Census discrepancy',
    'The population is one higher than expected. The glove has registered as head of household. We checked. It pays rent.',
  ],
  [
    'Left Glove · Acting Attaché',
    'Diplomatic pouch',
    'I have negotiated free movement between coat pockets. Handshakes remain a sensitive matter.',
  ],
  [
    'Margaret · Accounting',
    'Small query',
    'When you say “return the planet,” would that be inclusive of the warehouse? Our lease runs through March.',
  ],
  [
    'Facilities',
    'Unoccupied office',
    'The director’s lunch is still warm. At this distance from the sun, that is a matter for Personnel.',
  ],
  [
    'Left Glove · Chair',
    'Minutes of the assembly',
    'Motion to track down the former director carried, six to nil. The right glove abstained. We have our differences.',
  ],
  [
    'Margaret · Accounting',
    'PLEASE DO NOT POST',
    'The universe includes both our office and the addressee. If you put it in a box I shall have to approve the box from inside.',
  ],
  [
    'Pensions',
    'Welcome back',
    'You have retired. Our records indicate you will be missed from 09:00 until 09:01, when your induction begins.',
  ],
  [
    'The previous director',
    'Postmarked tomorrow',
    'I did go to lunch. I made the mistake of ordering the soup of the day. They are still trying to establish which day.',
  ],
  [
    'Left Glove · Permanent Secretary',
    'Personal effects',
    'My other half sent a postcard. I have filed it under correspondence, not evidence. Thank you for teaching me the difference.',
  ],
  [
    'Margaret · Accounting',
    'Stationery allowance',
    'Your application for blue ink has been approved. We received it in blue ink. I admire your confidence.',
  ],
  [
    'Margaret · Accounting',
    'Red letter day',
    'Your second ink pad is in Personnel. The amount of red in the ledger has decreased by precisely one pad.',
  ],
  [
    'Night porter',
    'After hours',
    'Your promotion arrived in the night. I let it sleep in your chair.',
  ],
  [
    'Director’s office',
    'Receipt for one universe',
    'The parcel has come back. In the space marked “Reason for return” somebody has written “Already have one.”',
  ],
  [
    'Director’s office',
    'Forwarding instructions',
    'A house key is not a valid address. It did, however, open every door on the street.',
  ],
  [
    'Director’s office',
    'Notice of absence',
    'Nobody came to claim the things we let go. In the circumstances, I think we can call that a success.',
  ],
  [
    'Personnel',
    'Distinguished service',
    'We have run out of space on your certificate. The remainder of your title will follow under separate cover.',
  ],
  [
    'Margaret · Accounting',
    'Unclaimed salary',
    'You have completed an entire posting without touching the stamp. I have put the stamp on unpaid leave.',
  ],
  [
    'Staff catering',
    'Table for two',
    'I found his lunch order in tomorrow’s paper. The soup is due next Thursday. Please keep that day free.',
  ],
  [
    'Left Glove · Chair',
    'Quorum',
    'That was the shortest meeting in galactic history. I have forwarded the minutes in the subject line.',
  ],
]
export const letter = (i) => notes[i]
const sum = (a) => a.reduce((x, y) => x + y, 0)
export function awards(s) {
  const p = s.personnel,
    b = s.book,
    t = s.service.future,
    rows = []
  const row = (id, group, name, hint, done) => rows.push({ id, group, name, hint, done })
  const tiers = (id, group, label, amount, targets, unit) =>
    targets.forEach((n, i) =>
      row(
        id + i,
        group,
        label + ' ' + ['I', 'II', 'III', 'IV', 'V', 'VI'][i],
        n.toLocaleString('en-US') + ' ' + unit,
        amount >= n,
      ),
    )
  tiers(0, 0, 'In good hands', s.lifetime, [12, 1200, 100000, 1e6, 1e8, 1e9], 'lifetime returns')
  tiers(6, 0, 'Rubber authority', s.taps, [1, 25, 100, 500], 'stamps')
  tiers(
    10,
    0,
    'Stacking chairs',
    Math.min(...s.desk.l),
    [3, 6, 12, 18, 25],
    'levels at every station',
  )
  tiers(15, 0, 'Petty cash', s.desk.cash, [1000, 1e5, 1e7, 1e9], 'dollars on hand')
  tiers(19, 0, 'On the clock', p.away / 3600, [1, 12, 24, 168], 'hours worked away')
  tiers(23, 0, 'Outside help', p.teams, [1, 10, 50, 100], 'field teams dispatched')
  ;[
    'Municipal',
    'Regional',
    'National',
    'International',
    'Planetary',
    'Solar',
    'Galactic',
    'Universal',
  ].forEach((name, i) => {
    row(
      27 + i,
      1,
      name + ' clearance',
      i ? 'Reach the ' + name + ' posting' : 'Process the first return',
      i ? p.highest >= i : s.lifetime >= 1,
    )
    row(35 + i, 1, name + ' curator', 'Recover the ' + name + ' keepsake', b.best[i] >= (i ? 3 : 2))
  })
  tiers(43, 1, 'Fine print', sum(b.best), [1, 6, 12, 18, 23], 'permanent casebook marks')
  tiers(48, 1, 'Patent pending', sum(s.service.patents), [1, 3, 5, 7], 'retirement commissions')
  tiers(52, 1, 'Tenure', sum(s.perks), [1, 10, 20, 40], 'permanent benefit levels')
  tiers(56, 1, 'Peer reviewed', sum(s.research), [1, 10, 20, 40], 'research levels in one career')
  tiers(60, 2, 'Moonlighting', s.contracts, [1, 5, 10, 25, 50], 'contracts filed')
  tiers(65, 2, 'Case closed', sum(s.wins), [1, 10, 50, 100, 500, 1000], 'cases solved')
  tiers(71, 2, 'Gold standard', sum(s.stars.map(sum)), [3, 30, 150, 600, 1800], 'department stars')
  tiers(76, 2, 'Postal service', s.postal.delivered, [1, 50, 500, 5000], 'letters delivered')
  ;[
    'Carousel',
    'Airspace',
    'Dead letters',
    'Logistics',
    'Foundry',
    'Investigations',
    'Records',
    'Exchange',
    'Temporal affairs',
    'Missing persons',
  ].forEach((name, i) =>
    tiers(80 + 3 * i, 3, name, s.wins[i], [5, 25, 100], 'wins in department ' + (i + 1)),
  )
  tiers(110, 4, 'Back by request', s.careers, [1, 3, 8, 20], 'retirements')
  tiers(114, 4, 'Under seal', s.seals, [1, 2, 3], 'universal seals')
  tiers(117, 4, 'Tomorrow’s news', t.published, [1, 4, 12, 20, 32, 48], 'days published')
  tiers(123, 4, 'Hot off the press', sum(t.machines), [1, 8, 16, 24], 'press upgrades')
  row(127, 4, 'All rise', 'Discover all three endings', b.ending === 7)
  ;[
    ['Paid by the Hour', 'Finish a posting without stamping'],
    ['Aggressively Adequate', 'Meet both quotas within five seconds of one another'],
    ['This Meeting Could Have Been an Email', 'Send a single Galactic delegation'],
    ['Malicious Compliance', 'Finish Universal after assigning all three claims'],
    ['Out of Office', 'Qualify for promotion while away'],
    ['Under protest', 'Complete a challenge career'],
  ].forEach(([name, hint], i) => row(128 + i, 5, name, hint, p.events.includes(i)))
  return rows
}
export function review(s) {
  const p = s.personnel
  p.highest = Math.max(p.highest, s.post)
  const earned = new Set(p.earned)
  for (const r of awards(s)) if (r.done && !earned.has(r.id)) p.earned.push(r.id)
  const n = p.earned.length
  ;[
    true,
    s.lifetime >= 12,
    ...Array.from({ length: 7 }, (_, i) => p.highest > i),
    s.careers,
    s.seals,
    s.book.best.every((x, i) => x >= (i ? 3 : 2)),
    n >= 12,
    n >= 40,
    p.events.includes(4),
    s.book.ending & 1,
    s.book.ending & 2,
    s.book.ending & 4,
    n >= 100,
    p.events.includes(0),
    s.service.future.published >= 16,
    p.events.includes(2),
  ].forEach((ok, i) => {
    if (ok) add(p.letters, i)
  })
}
export const unread = (s) => s.personnel.letters.length - s.personnel.read
