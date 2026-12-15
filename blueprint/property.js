import { watch, batch } from './model.js'
const item = [
  [
    'Left glove',
    'Found on the 8:10. The owner has supplied a right glove as evidence.',
    'Mrs. Bell',
    '19 Station Road',
    'The pair have requested a little time alone.',
  ],
  [
    'Brass key',
    'Found in the lock. The door has declined to make a statement.',
    'Mr. Patel',
    '4 Garden Lane',
    'The door has agreed to reopen.',
  ],
  [
    'Black umbrella',
    'Found on a sunny day. Reported missing at the first drop of rain.',
    'Dr. Reed',
    '6 Market Street',
    'The forecast is now cautiously dry.',
  ],
]
const claims = [
  [
    'Left glove',
    'A second left glove. Mrs. Bell has been ruled out.',
    'The station porter',
    'Platform 2',
  ],
  ['Spare key', 'Identical to the original. Far more popular.', 'Mr. Patel', '4 Garden Lane'],
  [
    'School umbrella',
    'The name label has made this one unusually straightforward.',
    'Miss Vale',
    'The schoolhouse',
  ],
  ['Right glove', 'An urgent request from the other platform.', 'The station porter', 'Platform 2'],
  [
    'Clock key',
    'Please deliver before the town stops at half past three.',
    'The clockmaker',
    '1 High Street',
  ],
  [
    'Loan umbrella',
    'The umbrella belongs to the Bureau. The rain belongs to everybody.',
    'Margaret',
    'Accounts, upstairs',
  ],
  ['Left glove, again', 'It has a season ticket now.', 'Mrs. Bell', '19 Station Road'],
]
const singles = [
  ['Silk top hat', 'Found a full head above the crowd.', 'Mr. Marsh', '8 Regent Square', 4],
  ['Opera glasses', 'The owner was last seen in the back row.', 'Mrs. Short', 'Theatre Royal', 5],
  [
    'Sealed letter',
    'Addressed to the person who finds this letter.',
    'The postmaster',
    'Post Office',
    6,
  ],
  [
    'Pocket watch',
    'Runs six minutes ahead. Its owner has been waiting for it.',
    'The conductor',
    'Platform 4',
    3,
  ],
  [
    'Reading glasses',
    'Found inside a book about finding things.',
    'The librarian',
    'Central Library',
    5,
  ],
  ['Cabinet key', 'The cabinet contains the spare key.', 'Margaret', 'Accounts', 1],
  ['Bowler hat', 'A gust of wind has withdrawn its claim.', 'The mayor', 'Town Hall', 4],
  [
    'Rain umbrella',
    'The handle bears the initials of two rival hotels.',
    'The concierge',
    'Grand Hotel',
    2,
  ],
  [
    'Invitation',
    'The party has been postponed until this turns up.',
    'Mrs. Bell',
    '19 Station Road',
    6,
  ],
  ['Minute watch', 'Small enough to lose between the hours.', 'Dr. Reed', '6 Market Street', 3],
]
const bundles = [
  ['Porters’ gloves', 'Three porters. Three left hands unaccounted for.', 0],
  ['Hotel keys', 'Rooms 4, 5 and, according to the label, 5½.', 1],
  ['Theatre tickets', 'The play starts as soon as the audience arrives.', 6],
  ['School umbrellas', 'The class excursion has been declared a lake.', 2],
  ['Station clocks', 'All three disagree. Each has a witness.', 3],
  ['Choir hats', 'Already sorted by pitch.', 4],
  ['Spectacles', 'The owners were unable to describe them.', 5],
  ['Mail for the mayor', 'Each envelope says it is the most urgent.', 6],
  ['Clockmakers’ keys', 'The town has stopped at half past three again.', 1],
  ['Cricket gloves', 'A spectacular catch by the lost property desk.', 0],
  ['First-class hats', 'The tickets were in the hatbands all along.', 4],
  ['Watches for repair', 'Five owners complain of missing time.', 3],
  ['Library cards', 'Every one was being used as a bookmark.', 6],
  ['Spare keys', 'Found under five suspiciously similar mats.', 1],
  ['Platform umbrellas', 'A small weather system, bound for home.', 2],
]
export function property(s) {
  const n = s.n
  if (watch(s))
    return [
      'Silver pocket watch',
      'The hands are moving backwards. Someone has scratched a date inside the lid.',
      'E. Vale',
      'Platform 2 · 16 May 1894',
      3,
    ]
  if (n < 10) return [...(claims[n - 3] || item[n]).slice(0, 4), n % 3]
  if (n < 20) return singles[n - 10]
  const [name, text, k] = bundles[n < 50 ? Math.floor((n - 20) / 3) : 10 + Math.floor((n - 50) / 5)]
  return [name, text, 'Sorting office', 'Platform 2', k]
}
export function drawItem(canvas, s) {
  const k = property(s)[4],
    tagged = s.step > 0
  if (!canvas) return
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    dpr = Math.min(3, devicePixelRatio || 1)
  canvas.width = w * dpr
  canvas.height = h * dpr
  const c = canvas.getContext('2d')
  c.scale(dpr, dpr)
  const scale = Math.min(2, w / 285, h / 206)
  c.translate(w / 2, h / 2)
  c.scale(scale, scale)
  c.translate(-w / 2, -h / 2)
  const line = '#ccecff',
    highlight = '#ffcb5c',
    white = '#fffdf4',
    blue = '#10436f'
  c.lineCap = 'round'
  c.lineJoin = 'round'
  function path(shape, stroke = line, weight = 1, fill) {
    const p = new Path2D(shape)
    if (fill) {
      c.fillStyle = fill
      c.fill(p)
    }
    c.strokeStyle = stroke
    c.lineWidth = weight
    c.stroke(p)
  }
  function text(value, x, y, tone = line, align = 'left') {
    c.fillStyle = tone
    c.textAlign = align
    c.font = '11px ui-monospace,monospace'
    c.fillText(value, x, y)
  }
  c.save()
  c.translate(w / 2, h / 2)
  c.globalAlpha = 0.47
  c.setLineDash([5, 4])
  path('M-113 0H113 M0 -80V80')
  c.setLineDash([])
  c.beginPath()
  c.arc(0, 0, 72, 0, Math.PI * 2)
  c.stroke()
  c.restore()
  c.save()
  c.translate(w / 2, h / 2 - 1)
  const dim = Math.min(w / 2 / scale - 20, 117)
  c.save()
  c.translate(-dim, 0)
  path('M0 -70V70 M-4 -66L4 -74 M-4 74L4 66 M-6 -70H19 M-6 70H19')
  c.rotate(-Math.PI / 2)
  text(
    ['215 mm', '68 mm', '910 mm', '48 mm', '176 mm', '135 mm', '162 mm'][k],
    0,
    -7,
    line,
    'center',
  )
  c.restore()
  if (batch(s) > 1) {
    for (let i = batch(s) - 1; i > 0; i--) {
      const y = 40 + i * 6
      path(`M-58 ${y}h116v13h-116z M-50 ${y + 9}h100`, line, 1.1, blue)
    }
  }
  c.save()
  c.rotate(k > 2 ? -0.12 : k === 0 ? -0.18 : k === 1 ? 0.61 : 0.35)
  if (k === 0) {
    if (s.n === 6) c.scale(-1, 1)
    path(
      'M-22 43Q-29 34 -37 15L-53 -9C-59 -20 -48 -25 -41 -16L-28 -2L-32 -46Q-33 -59 -24 -58Q-18 -58 -17 -47L-13 -20L-13 -62Q-12 -73 -5 -72Q2 -71 2 -61L3 -22L6 -54Q7 -64 15 -62Q21 -61 20 -50L19 -16L24 -37Q26 -46 33 -44Q39 -42 37 -31L34 6Q34 24 25 44Z',
      white,
      1.8,
      blue,
    )
    c.setLineDash([2.6, 3])
    path(
      'M-19 39L-32 11L-48 -13 M-25 -5L-28 -50 M-9 -18V-64 M7 -18L12 -54 M23 -9L31 -37 M29 1Q30 25 21 40 M-17 30Q-1 15 -28 -2',
      line,
      0.95,
    )
    c.setLineDash([])
    path('M-24 41H28V66H-24Z M-24 47H28 M-24 61H28', white, 1.6, blue)
    for (let i = -20; i < 28; i += 4) path('M' + i + ' 48v12', line, 0.85)
    path('M-9 4L0 -5L9 4L0 13Z M-4 4L0 0L4 4L0 8Z', line, 1.1)
  } else if (k === 1) {
    path('M-7 -18A26 26 0 1 1 7 -18V65H-22V54H-14V46H-24V36H-7Z', white, 2, blue)
    path('M-9 -43A9 9 0 1 0 9 -43A9 9 0 1 0 -9 -43 M3 -20V60 M-11 -20H11 M-11 -15H11', line, 1.4)
  } else if (k === 3) {
    path(
      'M-6 -39v-11h12v11 M-10 -52h20v-6h-20Z M0 -58a10 10 0 1 1 .01 0 M-48 9a48 48 0 1 0 96 0a48 48 0 1 0 -96 0',
      white,
      2,
      blue,
    )
    path('M-43 9a43 43 0 1 0 86 0a43 43 0 1 0 -86 0', line, 1)
    c.save()
    c.translate(0, 9)
    for (let i = 0; i < 60; i++) {
      path(i % 5 ? 'M0 -41v2' : 'M0 -41v7', i % 5 ? line : white, i % 5 ? 0.7 : 2)
      c.rotate(Math.PI / 30)
    }
    path('M-18 -13L0 0L24 -23')
    path('M-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0', highlight, 2.4, white)
    text(watch(s) ? '1894' : 'BUREAU', 0, 23, highlight, 'center')
    c.restore()
  } else if (k === 4) {
    path(
      'M-43 25L-49 -45Q0 -58 49 -45L43 25 Q74 17 73 30Q70 49 0 49Q-70 49 -73 30Q-74 17 -43 25Z',
      white,
      2,
      blue,
    )
    path('M-43 25Q0 36 43 25 M-44 6Q0 17 44 6M-38 -36L-35 -1 M-45 11Q0 22 45 11', line, 1.3)
  } else if (k === 5) {
    path('M-59 5L-41 -50Q-34 -59 -22 -47 M59 5L41 -50Q34 -59 22 -47 M-11 6Q0 -4 11 6', white, 2)
    for (const x of [-36, 36]) {
      c.save()
      c.translate(x, 8)
      path('M-26 0a26 26 0 1 0 52 0a26 26 0 1 0 -52 0', white, 2, blue)
      path('M-16 0L0 -16M-10 2L2 -10 M-20 0a20 20 0 0 0 20 20', line, 1)
      c.restore()
    }
  } else if (k === 6) {
    path('M-65 -41H65V41H-65Z M-65 -41L0 9L65 -41M-65 41L-12 0M65 41L12 0', white, 2, blue)
    path('M-11 8a11 11 0 1 0 22 0a11 11 0 1 0 -22 0M-5 7l4 5l7 -8', highlight, 1.6, blue)
  } else {
    path('M0 -72V43C0 73 -27 73 -27 49', white, 5)
    path(
      'M-64 -4Q-57 -60 0 -61Q57 -60 64 -4Q48 -16 32 -4Q16 -16 0 -4Q-16 -16 -32 -4Q-48 -16 -64 -4Z',
      white,
      1.8,
      blue,
    )
    path('M0 -61Q-27 -54 -32 -4M0 -61Q27 -54 32 -4 M0 -61V-4', line, 1.2)
  }
  c.restore()
  const x = Math.min(dim - 5, 113)
  path('M22 15L57 -20H' + x, highlight, 1.2)
  c.fillStyle = highlight
  c.beginPath()
  c.arc(22, 15, 2.8, 0, 6.29)
  c.fill()
  text(
    watch(s)
      ? '1894'
      : batch(s) > 1
        ? '× ' + batch(s)
        : tagged
          ? 'MATCHED'
          : ['WOOL', 'BRASS', 'SILK', 'SILVER', 'FELT', 'GLASS', 'PAPER'][k],
    x,
    -27,
    highlight,
    'right',
  )
  c.restore()
}
