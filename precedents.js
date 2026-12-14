// Casebook persists independently of the station budget. One posting is active.
import { studies, schedules, timetable, service } from './rail.js'
export { studies }
export const names = [
  'The commuter glove',
  'The missing eight minutes',
  'A town in duplicate',
  'The wandering border',
  'The world, folded',
  'A reply from yesterday',
  'The merger of homes',
  'The last unclaimed thing',
]
export const subjects = [
  '',
  'Connections',
  'Verified titles',
  'Visas',
  'Households',
  'Local decisions',
  'Agreements',
  'Free objects',
]
export const summaries = [
  'Half a pair is claiming the other half. Decide what counts as proof.',
  'A passenger wants eight minutes back. Leave early to save connections or wait for full trains.',
  'Two towns own the same train. Fit the strongest ownership records into one cabinet.',
  'Each office recognizes different passports. Negotiate reciprocal recognition across the border.',
  'A returned border folded the map. Move crews to the districts that need them most.',
  'Head office replies after the parcels arrive. Delegate decisions before the signal goes out.',
  'Branches disagree on the definition of home. Merge compatible rules under one roof.',
  'Someone has claimed everything, including the Bureau. Decide what may remain unclaimed.',
]
// Label, throughput multiplier, qualifying share, description. The final option
// is taught by the player. It switches to volume once the service target is met.
export const modes = [
  [],
  schedules.map((a) => [a.name, a.capacity, a.catch / 4, a.text]),
  [
    ['Short index', 1.25, 0.08, 'One shelf per town. Most entries still need proof.'],
    ['Full histories', 0.78, 0.33, 'Trace every deed back to its first owner.'],
    ['Linked index', 1.1, 0.31, 'Cross-reference disputed titles only.'],
  ],
  [
    ['Open gates', 1.32, 0.1, 'Most visitors travel without papers.'],
    ['Reciprocity', 0.8, 0.4, 'Inspect both ends of each crossing.'],
    ['Shared visa', 1.12, 0.36, 'One signature clears both directions.'],
  ],
  [
    ['Express routes', 1.45, 0.08, 'Serve the busiest stops first.'],
    ['Door to door', 0.81, 0.32, 'Reach families beyond the central depots.'],
    ['Relief crews', 1.2, 0.31, 'Send spare crews to the longest queues.'],
  ],
  [
    ['Ask Earth', 1.35, 0.07, 'Process routine mail and await central permission.'],
    ['Local authority', 0.85, 0.29, 'Assign a clerk to each remote settlement.'],
    ['Signal window', 1.15, 0.29, 'Delegate only when a reply would arrive late.'],
  ],
  [
    ['One definition', 1.3, 0.09, 'File promptly under the largest branch.'],
    ['Hear appeals', 0.74, 0.38, 'Preserve each branch’s local exceptions.'],
    ['Joint charter', 1.08, 0.36, 'Keep the compatible exceptions together.'],
  ],
  [
    ['Assign owners', 1.3, 0.1, 'Everything must have a destination.'],
    ['Leave it be', 0.78, 0.34, 'Spend time recognizing things that belong to themselves.'],
    ['Free association', 1.16, 0.32, 'Reserve a place for everything that wants none.'],
  ],
]
export const appeals = [
  null,
  null,
  [
    'The third mayor',
    'A third mayor has arrived, wearing both chains of office. He offers the services of his duplicate staff.',
  ],
  [
    'Excess baggage',
    'The border has brought six customs officers home as souvenirs. Their papers are in order.',
  ],
  [
    'Continental drift',
    'A spare continent was found under the map. Its entire postal service is available on Mondays.',
  ],
  [
    'Second shift',
    'The Sun has set twice on the same office. Payroll has authorized a second shift.',
  ],
  [
    'A branch of one’s own',
    'A galaxy recognizes its reflection as an independent branch. Both copies have offered to help.',
  ],
  [
    'The end of the queue',
    'We have finally found the end of the queue. It is staffed by everyone who has ever waited.',
  ],
]
export const shares = [0, 1 / 6, 0.19, 0.24, 0.18, 0.17, 0.21, 0.22]
export const benefits = [
  ['Second cabinet', 2, 'Two more file spaces. Run both investigations together.'],
  ['Bound precedents', 4, 'Begin future careers with your discovered rulings.'],
  ['Municipal deputy', 6, 'Delegate the first office on retirement and begin at Regional.'],
  ['Training manual', 12, 'Certified postings start with their expert rule in future careers.'],
]
export function book() {
  return {
    files: [null, null],
    auto: [true, true],
    order: -1,
    drawer: false,
    archive: [false, false],
    benefits: [false, false, false, false],
    appeals: Array(8).fill(0),
    progress: 0,
    bypass: 0,
    packed: 0,
    mode: 0,
    rank: 0,
    answers: [],
    path: [],
    best: Array(8).fill(0),
    history: [],
    challenge: false,
    ending: 0,
  }
}
const int = (x, n) => Number.isInteger(x) && x >= 0 && x <= n
export function restore(s) {
  if (s.book === undefined) {
    const b = (s.book = book())
    b.progress = s.desk.done * shares[s.post]
    b.path = Array(s.post).fill(0)
    return
  }
  const b = s.book,
    flags = (a, n) => Array.isArray(a) && a.length === n && a.every((x) => typeof x === 'boolean')
  const codes = (a, n, max = 3) => Array.isArray(a) && a.length <= n && a.every((x) => int(x, max))
  if (
    !b ||
    !flags(b.auto, 2) ||
    !flags(b.archive, 2) ||
    !flags(b.benefits, 4) ||
    typeof b.drawer !== 'boolean' ||
    typeof b.challenge !== 'boolean' ||
    !Array.isArray(b.files) ||
    b.files.length !== 2 ||
    !b.files.every(
      (v, i) => v === null || (typeof v === 'number' && v >= 0 && v <= studies[i].seconds),
    ) ||
    !int(b.order + 1, 2) ||
    (b.order !== -1 && !known(b, b.order)) ||
    !int(b.mode, 2) ||
    !int(b.rank, 3) ||
    (b.mode === 2 && b.rank < 3) ||
    !codes(b.appeals, 8, 2) ||
    b.appeals.length !== 8 ||
    !codes(b.best, 8) ||
    b.best.length !== 8 ||
    !codes(b.answers, 3, 1) ||
    !codes(b.path, 8) ||
    !int(b.ending, 7) ||
    ![b.progress, b.bypass, b.packed].every((x) => typeof x === 'number' && x >= 0) ||
    !Array.isArray(b.history) ||
    b.history.length > 12 ||
    !b.history.every(
      (row) =>
        codes(row, 6, 1e30) &&
        row.length === 6 &&
        row[0] > 0 &&
        row[0] < 8 &&
        row[1] < 4 &&
        row[2] < 3,
    )
  )
    throw Error('Invalid casebook')
}
export const known = (b, i) => b.files[i] === studies[i].seconds
export const running = (b, i) => b.files[i] !== null && !known(b, i)
export const slots = (b) => (b.drawer || b.benefits[0] ? 5 : 3)
export const used = (b) => studies.reduce((n, t, i) => n + (running(b, i) ? t.size : 0), 0)
export const researchRate = (o) => 1 + 0.25 * (o.l[1] - 1)
export const remaining = (s, i) => (studies[i].seconds - s.book.files[i]) / researchRate(s.desk)
export function begin(s, i, auto) {
  const b = s.book,
    t = studies[i]
  if (!t || b.files[i] !== null || s.desk.cash < t.cost || used(b) + t.size > slots(b)) return false
  s.desk.cash -= t.cost
  b.files[i] = 0
  b.auto[i] = auto
  return true
}
export function complete(s, dt) {
  const b = s.book
  for (let i = 0; i < 2; i++)
    if (running(b, i)) {
      b.files[i] += dt * researchRate(s.desk)
      if (b.files[i] >= studies[i].seconds - 1e-8) {
        b.files[i] = studies[i].seconds
        b.archive[i] = true
        if (b.auto[i]) b.order = i
        b.best[0] = b.archive.filter(Boolean).length
      }
    }
}
export function buy(s, i) {
  const b = s.book,
    t = benefits[i]
  if (!t || b.benefits[i] || s.medals < t[1]) return false
  s.medals -= t[1]
  b.benefits[i] = true
  return true
}
export function pairs(s) {
  const mix = [0.5, 0.5, 0.35, 0.65, 0.4, 0.6, 0.35, 0.55][s.post]
  if (!s.careers) return mix
  return s.careers % 2 ? (s.post % 2 ? 0.75 : 0.25) : mix
}
export function chapter(s) {
  const b = s.book
  b.progress = b.bypass = b.packed = b.rank = b.mode = 0
  b.answers = []
  if (s.post > 0 && s.post < 7 && b.benefits[3] && b.best[s.post] === 3) {
    b.mode = 2
    b.rank = 3
  }
}
export function restart(s, award, won, challenge) {
  const b = s.book,
    next = book()
  const ending = won ? verdict(s) : 0
  next.history = [
    [s.post, ending, b.mode, award, s.careers + 1, Math.floor(s.desk.done)],
    ...b.history,
  ].slice(0, 12)
  next.best = b.best
  next.archive = b.archive
  next.benefits = b.benefits
  next.ending = b.ending | (ending ? 1 << (ending - 1) : 0)
  next.challenge = challenge
  if (b.benefits[1]) {
    next.files = studies.map((t, i) => (b.archive[i] ? t.seconds : null))
    next.order = next.files.findIndex(Boolean)
  }
  s.book = next
  s.post = b.benefits[2] ? 1 : 0
  if (s.post) next.path.push(0)
  chapter(s)
}
export function verdict(s) {
  const b = s.book
  if (b.answers.length < 3) return 1
  const votes = b.answers.reduce((n, v) => n + v, 0)
  return votes === 3 ? 3 : votes >= 1 ? 2 : 1
}
export const endings = ['', 'The universal parcel', 'A change of address', 'The right to be lost']
export function outcome(s) {
  const b = s.book
  const lines = [
    b.bypass >= 1
      ? 'A label on a suitcase matched the train. We delivered both to the passenger’s home.'
      : b.packed >= 1
        ? 'We wrapped a train and a suitcase together. The stationmaster requests air holes.'
        : 'A glove contained a ticket for a missing train. The owner wants the train back too.',
    b.mode === 2
      ? 'Eight minutes returned. The commuter has used them to miss a different train. Two towns now claim the locomotive.'
      : 'The locomotive belongs to two towns. Both have sent a truck.',
    'Both towns own the train. We have moved the border into the dining car.',
    'The border has obtained a passport and is travelling independently.',
    'All the continents fit in one envelope. We have been asked to post it to Mars.',
    'A letter from home has overtaken the planet it came from. It now lists two galaxies as next of kin.',
    'The galaxies agreed on a single definition of home. The universe has applied for it.',
    [
      '',
      'The universe fits in one parcel. The return address is on the inside.',
      'We have assigned the universe to itself. It has moved without leaving a forwarding address.',
      'For the first time in recorded history, something is officially allowed to be missing.',
    ][verdict(s)],
  ]
  return (
    lines[s.post] +
    (s.post === 7
      ? ' The left glove came back ' + (b.path[1] === 2 ? 'on the last train.' : 'in the envelope.')
      : '')
  )
}

// A posting has three practical lessons. Everything needed to reproduce a lesson
// comes from the career and stage, so partial attempts never reroll on reload.
const clock = (n) =>
  String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0')
const sum = (a) => a.reduce((n, v) => n + v, 0)
function permute(items, seed) {
  const out = items.slice()
  for (let i = out.length - 1; i; i--) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    const j = seed % (i + 1)
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
export function exercise(s, mask = 0) {
  const b = s.book,
    i = b.rank,
    p = s.post,
    k = s.careers + 1,
    seed = 401 * k + 29 * i + 7 * p
  if (!p || i >= 3) return null
  const pick = (n) => !!(mask & (1 << n))
  const selected = (xs) => xs.filter((_, j) => pick(j))
  const count = selected([0, 1, 2, 3, 4, 5]).length
  if (p === 1) {
    const t = service(i, k),
      wait = mask === 2,
      result = timetable(i, wait, k)
    const safe = timetable(i, true, k).connects
    return {
      title: t.place,
      kind: 'rail',
      single: true,
      prompt:
        'Keep the connection, then fill as many seats as possible. A transfer exactly at departure counts.',
      line: [clock(t.start) + ' now', clock(t.leave) + ' connection'],
      seats: t.aboard,
      detail:
        t.travel +
        ' min ride + ' +
        t.transfer +
        ' min to change. ' +
        t.aboard +
        ' of 6 seats filled. The rest arrive at ' +
        clock(t.start + t.wait) +
        '.',
      options: [
        ['Leave now', clock(t.start)],
        ['Wait ' + t.wait + ' min', clock(t.start + t.wait)],
      ],
      feedback:
        'Ready at ' +
        clock(result.ready) +
        '. ' +
        (!result.connects
          ? 'The connection has gone.'
          : safe && !wait
            ? 'You had time to bring the others.'
            : 'Connection protected.'),
      ok: count === 1 && safe === wait,
    }
  }
  if (p === 2) {
    const cap = [5, 7, 9][i]
    const files = permute(
      [
        [
          [2, 5],
          [3, 7],
          [4, 10],
          [1, 1],
        ],
        [
          [2, 6],
          [3, 9],
          [4, 10],
          [5, 12],
          [1, 2],
        ],
        [
          [2, 4],
          [4, 11],
          [5, 12],
          [6, 15],
          [1, 4],
          [3, 9],
        ],
      ][i],
      seed,
    )
    const total = (xs) => [0, 1].map((j) => sum(xs.map((x) => x[j])))
    let best = 0
    for (let n = 1; n < 1 << files.length; n++) {
      const [size, proof] = total(files.filter((_, j) => n & (1 << j)))
      if (size <= cap) best = Math.max(best, proof)
    }
    const [size, proof] = total(selected(files))
    return {
      title: ['The founding deed', 'The duplicate mayor', 'The town that moved'][i],
      kind: 'archive',
      prompt:
        'Fit ' + best + ' verified titles into ' + cap + ' file spaces. A record must fit in full.',
      options: files.map(([a, v], j) => [
        ['Rail deeds', 'Census', 'Rent book', 'Tax roll', 'Parish map', 'Town seal'][j],
        a + ' spaces · ' + v + ' titles',
      ]),
      detail: 'The mayors agree that the filing cabinet is neutral territory.',
      feedback:
        size +
        ' / ' +
        cap +
        ' spaces · ' +
        proof +
        ' / ' +
        best +
        ' titles. ' +
        (size > cap
          ? 'The drawer will not close.'
          : proof < best
            ? 'Try a different set.'
            : 'All titles verified.'),
      ok: size <= cap && proof >= best,
    }
  }
  if (p === 3) {
    const offices = 'ABCDEF'.slice(0, 4 + i)
    const offers = permute(
      [
        ['AB', 'AC', 'BD', 'BC'],
        ['ABC', 'AD', 'BE', 'CE', 'BCD', 'DE'],
        ['AB', 'BCE', 'ADF', 'ACD', 'EF', 'BCF'],
      ][i],
      seed,
    )
    const missing = [...offices].filter((code) => !selected(offers).join('').includes(code))
    return {
      title: ['Ports of entry', 'The passport office', 'An independent border'][i],
      kind: 'treaty',
      prompt: 'Recognize every port with at most two treaties. Each treaty covers all its letters.',
      detail: 'Required ports · ' + [...offices].join('   '),
      options: offers.map((x, j) => [
        ['Coastal', 'Alpine', 'Polar', 'Island', 'Valley', 'River'][j] + ' pact',
        [...x].join(' + '),
      ]),
      feedback:
        count +
        ' / 2 signed. ' +
        (count > 2
          ? 'There are only two diplomats.'
          : missing.length
            ? 'Still missing ' + missing.join(', ') + '.'
            : 'All ports recognized.'),
      ok: !missing.length && count <= 2,
    }
  }
  if (p === 4) {
    const demand = permute(
      [
        [1, 2, 2],
        [2, 3, 2, 1],
        [1, 3, 2, 3, 2],
      ][i],
      seed,
    )
    const routes = permute(
      [
        [
          [1, 1, 0],
          [0, 1, 2],
          [1, 0, 2],
          [0, 2, 0],
        ],
        [
          [2, 1, 0, 0],
          [0, 2, 2, 1],
          [1, 2, 1, 0],
          [1, 1, 0, 1],
          [0, 2, 1, 1],
        ],
        [
          [1, 0, 1, 1, 0],
          [0, 2, 1, 0, 1],
          [0, 1, 0, 2, 1],
          [1, 1, 0, 1, 1],
          [0, 2, 2, 0, 0],
          [0, 0, 1, 2, 0],
        ],
      ][i].map((route) => permute(route, seed)),
      seed + 1,
    )
    const have = demand.map((_, j) => sum(selected(routes).map((line) => line[j])))
    const ok = have.every((n, j) => n === demand[j])
    return {
      title: ['The island depots', 'Polar night', 'The folded atlas'][i],
      kind: 'routes',
      prompt:
        'Combine routes to send exactly the requested crews to each district. Each row follows the map from left to right.',
      grid: have.map((n, j) => [n, demand[j]]),
      detail: 'Assigned / needed',
      options: routes.map((line, j) => ['Route ' + (j + 1), line.join('  ·  ')]),
      feedback: ok
        ? 'All districts covered.'
        : have.some((n, j) => n > demand[j])
          ? 'A district has extra crews.'
          : 'Some districts still need help.',
      ok,
    }
  }
  if (p === 5) {
    const offset = (k * 3 + i * 4) % 9
    const stations = permute(
      [
        ['Mercury', 3, 7],
        ['Mars', 6, 13],
        ['Europa', 11, 20],
        ['Titan', 18, 38],
        ['Pluto', 33, 68],
        ['Ceres', 9, 15],
      ].slice(0, i + 4),
      seed,
    )
    const signature = i + 1
    const ok = stations.every(
      ([, lag, deadline], j) => pick(j) === 2 * (lag + offset) + signature > deadline + 2 * offset,
    )
    return {
      title: ['Last collection', 'The reply window', 'An urgent eclipse'][i],
      kind: 'signal',
      prompt:
        'Select only stations that need local authority. A reply takes two signal trips plus ' +
        signature +
        ' min for approval. Arriving exactly on time is fine.',
      detail: 'One-way signal · time left',
      options: stations.map(([n, lag, d]) => [
        n,
        lag + offset + ' min · ' + (d + 2 * offset) + ' min',
      ]),
      feedback: ok
        ? 'Every reply will arrive in time.'
        : 'Check both legs of the signal and the approval time.',
      ok,
    }
  }
  if (p === 6) {
    const rules = permute(
      [
        ['Birthplace', 'AB', 6],
        ['Residence', 'CD', 7],
        ['First memory', 'BD', 9],
        ['Last orbit', 'AE', 5],
        ['Chosen home', 'CF', 6],
        ['Next of kin', 'EF', 4],
      ].slice(0, 4 + i),
      seed,
    )
    const fits = (rows) => new Set(rows.map((r) => r[1]).join('')).size === rows.length * 2
    const points = (rows) => sum(rows.map((r) => r[2]))
    let target = 0
    for (let n = 1; n < 1 << rules.length; n++) {
      const set = rules.filter((_, j) => n & (1 << j))
      if (fits(set)) target = Math.max(target, points(set))
    }
    const group = selected(rules)
    return {
      title: ['A home for two', 'Branch consolidation', 'The last exception'][i],
      kind: 'union',
      prompt:
        'Bring ' +
        target +
        ' branches into agreement. Each letter is a delegate who can sign just one definition of home.',
      detail: 'Delegates · branches represented',
      options: rules.map(([name, pair, value]) => [name, pair + ' · ' + value + ' branches']),
      feedback: fits(group)
        ? points(group) + ' / ' + target + ' branches in agreement.'
        : 'One delegate has signed twice.',
      ok: fits(group) && points(group) === target,
    }
  }
  const votes = [
    [
      'The glove',
      b.path[0] === 1
        ? 'A tag once proved ownership. The glove wants to remove it.'
        : 'The original glove has asked for a separate address.',
      'Return it to the pair',
      'Grant it an address',
    ],
    [
      'The eight minutes',
      b.path[1] === 2
        ? 'The last train made its connection. The extra time has no claimant.'
        : 'The railway owes eight minutes to someone who is no longer late.',
      'Give them to the clock',
      'Let the minutes go',
    ],
    [
      'The Bureau',
      b.path[6] === 2
        ? 'Every branch signed the charter. Nobody wants to own the universe.'
        : 'The only remaining claimant is the universe itself.',
      'Name it the owner',
      'Close the register',
    ],
  ][i]
  return {
    title: votes[0],
    kind: 'verdict',
    single: true,
    prompt: votes[1],
    detail: 'Your three rulings determine the ending. Each earns full credit.',
    options: [
      [votes[2], 'Assign'],
      [votes[3], 'Release'],
    ],
    feedback: mask === 1 ? 'A return address has been filed.' : 'The claim has been released.',
    ok: count === 1,
  }
}
export function certify(s, mask) {
  const b = s.book
  const task = exercise(s, mask)
  if (!task || !int(mask, (1 << task.options.length) - 1) || !task.ok) return false
  if (s.post === 7) b.answers.push(Number(mask === 2))
  b.rank++
  b.best[s.post] = Math.max(b.best[s.post], b.rank)
  if (b.rank === 3) b.mode = 2
  return true
}
