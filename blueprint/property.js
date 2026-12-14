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
export const property = (n) => claims[n - 3] || item[n % 3]
export function drawItem(canvas, s) {
  const k = s.n % 3,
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
  text(['215 mm', '68 mm', '910 mm'][k], 0, -7, line, 'center')
  c.restore()
  c.save()
  c.rotate(k === 0 ? -0.18 : k === 1 ? 0.61 : 0.35)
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
  text(tagged ? 'MATCHED' : ['WOOL', 'BRASS', 'SILK'][k], x, -27, highlight, 'right')
  c.restore()
}
