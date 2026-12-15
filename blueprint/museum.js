import { fleet, covered, mandateBonus, sync } from './career.js'
export const sets = [
  ['Station lockers', '20% more returns'],
  ['Weatherby’s attic', '25% higher fees'],
  ['Unwritten records', '20% faster filing'],
  ['Odd hours', 'Six more offline hours'],
  ['Lost jurisdictions', '25% more returns per case'],
  ['Unclassified', 'One extra Seal per reform'],
]
// Each plate is an original single-ink engraving on a 64 unit square.
export const plates = [
  [
    'Original missing sock',
    'Its partner denies having met it.',
    'Automate the line.',
    'M30 6h22v27q1 9-7 14L24 57Q9 63 7 50Q6 44 14 40l16-9z M30 12h22M30 17h22M31 31q14 0 14 16M12 42q11 3 12 15',
  ],
  [
    'Platform zero',
    'Last stop before departure.',
    'Return 100 items in one run.',
    'M8 13h48v32H8zM15 45v12M49 45v12M32 18a8 11 0 1 1-.1 0M12 8h40M7 52h50',
  ],
  [
    'Key to a future door',
    'The lock is still at school.',
    'Choose a press fitting or a regional route.',
    'M32 21a12 12 0 1 0-12 12l23 23h12v-9h-7v-7h-7v-7zM16 17a4 4 0 1 0 .1 0M30 29l19 19',
  ],
  [
    'The last ticket',
    'One way. Destination optional.',
    'Open the railway or receive a promotion.',
    'M6 20L47 6l9 27-41 15zM13 23l30-10M17 29l17-6M20 34l10-3M38 10l9 26M12 54h40',
  ],
  [
    'Knotted rail',
    'A delay tied up in transit.',
    'Certify the timetable or select Express.',
    'M7 18h19c17 0 17 26 0 26S9 18 26 18h31M7 24h19c9 0 9 14 0 14s-9-14 0-14h31M12 14v14M49 14v14M19 49h19',
  ],
  [
    'The return bell',
    'Rings when no one is missing.',
    'Sign a reform.',
    'M12 43h40l-6-8V23a14 14 0 0 0-28 0v12zM26 44a6 6 0 0 0 12 0M29 9V5h6v4M9 23H4M55 23h5M10 12l-4-5M54 12l4-5',
  ],
  [
    'Umbrella for two rains',
    'Dry on the wrong side.',
    'Return 200 during the Umbrella Shortage.',
    'M5 31q27-45 54 0q-7-6-14 0q-13-6-25 0q-7-6-15 0M19 30q13-43 26 0M32 6v44q-8 16-12 0M9 39l-3 6M51 40l-3 6',
  ],
  [
    'Spectacles of hindsight',
    'Everything used to be clearer.',
    'Try Valuation.',
    'M5 35a12 12 0 1 0 24 0a12 12 0 1 0-24 0M35 35a12 12 0 1 0 24 0a12 12 0 1 0-24 0M29 33q3-6 6 0M5 32l7-17h8M59 32l-7-17h-8M12 34l5-5M42 34l5-5',
  ],
  [
    'Weatherby crest',
    'The family motto is pending.',
    'Recover an unusual item for the Estate.',
    'M11 8q21 6 42 0v22Q53 43 32 56Q11 43 11 30zM14 14l32 28M50 14L18 42M32 17l6 12-6 12-6-12z',
  ],
  [
    'Brass periscope',
    'Used to inspect the upstairs neighbours.',
    'Use Precision and recover five unusual items.',
    'M14 55V18Q14 8 25 8h25v14H30v33zM42 8v14M46 8v14M11 51h22v5H11zM15 30h15M15 34h15M50 6h5v18h-5z',
  ],
  [
    'The fourth shoe',
    'The centipede will call again.',
    'Hold $1,000.',
    'M9 15l15-3 7 14 10 7 13 4 4 9H6l2-20zM6 46v5h52v-5M23 24l9-3M27 29l9-4M32 34l8-5M8 37l10 9',
  ],
  [
    'Heirloom staircase',
    'Passed down one step at a time.',
    'Fulfil the Estate bonus.',
    'M7 54h49V8H45v9H35v9H25v9H15v9H7zM10 34L43 5M20 26v8M31 16v9M41 7v9M40 46h11',
  ],
  [
    'Forgotten word',
    'Everyone recognises the spelling.',
    'Complete Cross-reference.',
    'M5 13q14-5 27 4q13-9 27-4v38q-14-5-27 3q-13-8-27-3zM32 17v37M11 21l14 2M11 28l14 2M11 35l9 1M39 23l13-2M39 30l13-2M39 37l10-1',
  ],
  [
    'Blank carbon copy',
    'A perfect duplicate of nothing.',
    'Start a Paperless office.',
    'M19 6h31v41H19zM14 11H9v46h34v-5M14 17v35h23M24 12h19M24 17h12',
  ],
  [
    'Pencil stub',
    'Still has two novels left in it.',
    'Hire four clerks.',
    'M8 55l4-14L45 8l11 11-33 33zM12 41l11 11M17 46l32-32M39 14l11 11M10 50l3 3',
  ],
  [
    'Airtight folder',
    'Nothing gets out. Including the file.',
    'Store 60 records at once.',
    'M7 21V12h17l7 7h24v9M7 21l6 31h41l5-26H8M19 33h18v8H19zM22 37h11',
  ],
  [
    'Black ink permit',
    'Only legible in the dark.',
    'Buy a Paperless research exemption or complete its studies.',
    'M20 10h24v9H20zM24 19v6L12 35v18h40V35L40 25v-6M12 37h40M22 42h20v7H22zM25 14h14',
  ],
  [
    'Forecast envelope',
    'Received one day before posting.',
    'Answer an early report.',
    'M5 15h54v35H5zM5 15l27 23 27-23M5 50l19-19M59 50L40 31M26 21h12M32 15V7',
  ],
  [
    'Perfectly preserved Tuesday',
    'The lid says Monday.',
    'Research Misdated postmarks.',
    'M18 6h28v8H18zM22 14v6q-8 3-8 11v21q0 5 6 5h24q6 0 6-5V31q0-8-8-11v-6M14 27h36M14 47h36M24 32h16M32 32v10',
  ],
  [
    'Missing minute',
    'Located between two meetings.',
    'Open a 25-Hour Day office.',
    'M32 11a23 23 0 1 0 .1 0M32 11V5M26 5h12M47 14l5-5M32 18v16l11 5M16 34h4M44 34h4M32 46v4',
  ],
  [
    'Alarm for yesterday',
    'Always goes off too late.',
    'Make three early reports in one run.',
    'M32 15a19 19 0 1 0 .1 0M12 23Q-1 3 25 8zM52 23Q65 3 39 8zM32 22v13l-9 5M19 49l-5 8M45 49l5 8',
  ],
  [
    'Railway lantern',
    'Lit by the setting of the moon.',
    'Serve the Night Express.',
    'M21 16a11 11 0 0 1 22 0M16 17h32l6 7H10zM15 24l6 26h22l6-26M15 50h34v6H15zM32 28q-14 20 0 18t0-18',
  ],
  [
    'Bottle of dusk',
    'Contents settle at sunrise.',
    'Reach a 20-hour offline limit.',
    'M25 6h14v6H25zM27 12v12q-27 15-9 30h28q18-15-9-30V12M14 38q10-9 18 0t18 0M25 44h3M36 48h3',
  ],
  [
    'Sundial for trains',
    'Accurate only during delays.',
    'Fulfil the 25-Hour Day bonus.',
    'M5 40a27 13 0 1 0 54 0a27 13 0 1 0-54 0M17 40L36 8v32zM36 40l14 4M10 40h4M23 48l2-4M40 48l-2-4',
  ],
  [
    'Municipal boundary',
    'Fold along the dotted line.',
    'Become Superintendent.',
    'M6 13l16-5 20 7 16-5v40l-16 5-20-7-16 5zM22 8v40M42 15v40M10 24l7 2M24 32l7-4M33 27l7 4M46 22l7-3',
  ],
  [
    'Bellhaven lighthouse',
    'It was pointing inland.',
    'Meet the Bellhaven quota.',
    'M23 52l4-29h10l4 29M20 23h24L32 8zM25 24v-6M39 24v-6M25 34l14 5M22 42l18 5M9 52h46M7 22l10-3M47 19l10 3',
  ],
  [
    'Dunmere viaduct',
    'Returned in nine separate boxes.',
    'Meet the Dunmere quota.',
    'M5 20h54v6H5zM8 26v22h7v-9a6 6 0 0 1 12 0v9h9v-9a6 6 0 0 1 12 0v9h8V26M5 54h54M12 20v-6M24 20v-6M36 20v-6M48 20v-6',
  ],
  [
    'Northwick compass',
    'North has moved again.',
    'Meet the Northwick quota.',
    'M32 8a24 24 0 1 0 .1 0M32 13v6M32 45v6M13 32h6M45 32h6M17 46l10-19 20-10-10 20zM27 27l10 10',
  ],
  [
    'Folding locomotive',
    'Fits inside a standard envelope.',
    'Run nine trains.',
    'M8 41V19h17v10h27v12zM5 15h23v4H5zM37 29V16h10v13M34 12h16v4H34zM12 24h8v7h-8zM17 41a6 6 0 1 0 .1 0M41 41a6 6 0 1 0 .1 0M17 47h24M5 55h54',
  ],
  [
    'The whole district',
    'Stamped for local delivery.',
    'Meet all three quotas in one run.',
    'M12 14L52 24 26 51zM12 8a6 6 0 1 0 .1 0M52 18a6 6 0 1 0 .1 0M26 45a6 6 0 1 0 .1 0M32 23v15M25 30h14',
  ],
  [
    'Photograph of you',
    'The photographer is behind you.',
    'Own five Charter projects.',
    'M8 8h48v48H8zM13 13h38v31H13zM32 18a7 7 0 1 0 .1 0M21 44q11-20 22 0M23 50h18',
  ],
  [
    'Receipt for the moon',
    'No refunds after the full moon.',
    'Fulfil the Bureau Audit.',
    'M16 6h32v52l-8-6-8 6-8-6-8 6zM36 12a11 11 0 1 0 6 18q-17 1-6-18M21 40h22M21 45h11',
  ],
  [
    'Lightning arrears',
    'A storm with an outstanding balance.',
    'Fulfil the Umbrella Shortage.',
    'M28 31H14Q1 17 19 16Q32-5 43 16Q62 14 54 31H42M32 22l-9 19h9l-4 16 17-24H34l5-11z',
  ],
  [
    'Never-ending spool',
    'Issued to the railways department.',
    'Fulfil the Night Express.',
    'M12 10h40v7H12zM12 47h40v7H12zM18 17v30M46 17v30M18 22l28 6M18 29l28 6M18 36l28 6M46 42q12 1 10 14',
  ],
  [
    'Unclaimed halo',
    'Please bring proof of virtue.',
    'Solve a case or complete five reforms.',
    'M5 23a27 12 0 1 0 54 0a27 12 0 1 0-54 0M12 23a20 6 0 1 0 40 0a20 6 0 1 0-40 0M18 42l-5 8M32 42v12M46 42l5 8',
  ],
  [
    'Bureau in a bottle',
    'Actual size.',
    'Earn all six Mandate bonuses.',
    'M24 5h16v7H24zM27 12v9L13 34v22h38V34L37 21v-9M18 36l14-9 14 9zM22 37v12M29 37v12M36 37v12M43 37v12M18 50h28',
  ],
]
export function engraving(i) {
  return `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${plates[i][3]}"/></svg>`
}
export function discover(s, quota, hours) {
  if (s.auto !== 3) return
  const b = s.book,
    d = b.region,
    a = s.registry,
    o = b.order,
    bonus = (id) => b.finished.includes(id) || (o === id && mandateBonus(s))
  const tests = [
    true,
    s.n >= 100,
    d || s.fits[1][0] >= 0,
    d || s.fits[3][0] >= 0,
    s.post?.mode === 1 || d?.service === 1 || s.trains.length === 3,
    s.career,
    o === 1 && s.n >= 200,
    a.method === 2,
    o === 2 && a.found,
    a.method === 3 && a.found >= 5,
    s.cash >= 1000,
    bonus(2),
    a.level,
    o === 4,
    a.staff === 4,
    a.files >= 60,
    o === 4 && a.level === 4,
    a.forecast,
    a.level >= 3,
    o === 3,
    a.forecast >= 3,
    o === 5,
    hours >= 20,
    bonus(3),
    d,
    ...[0, 1, 2].map((i) =>
      s.post ? s.post.done[i] >= quota(s, i) : d && d.done[i] >= quota(s, i),
    ),
    s.post ? s.post.levels.every((n) => n >= 3) : d && fleet(d) >= 9,
    s.post ? s.post.done.every((n, i) => n >= quota(s, i)) : d && covered(s),
    b.laws.length >= 5,
    bonus(6),
    bonus(1),
    bonus(5),
    s.wins.some(Boolean) || s.career >= 5,
    b.finished.length === 6,
  ]
  tests.forEach((ok, i) => {
    if (ok && !b.found.includes(i)) b.found.push(i)
  })
}
export function exhibit(s) {
  const b = s.book
  if (!b.found.some((i) => !b.display.includes(i))) return false
  b.display = b.found.slice()
  sync(s)
  return true
}
