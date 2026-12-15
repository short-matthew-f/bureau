import { capacity } from './records.js'
import * as m from './model.js'
export function makeMap(s, cv, onFocus, onBuild) {
  const c = cv.getContext('2d')
  const zones = [
    [-605, 0],
    [0, 0],
    [0, -604],
    [-605, -604],
    [-1210, 0],
    [-1210, -604],
    [-605, 604],
  ]
  const style = { details: true },
    nodes = document.querySelector('#nodes')
  const reduced = () => !s.motion || matchMedia('(prefers-reduced-motion: reduce)').matches
  let w = 0,
    h = 0,
    ratio = 1,
    fit = 1,
    home = 1,
    planZoom = 1,
    view = 1,
    chartHeight = 0,
    planOffset = 0,
    planShift = 0,
    tree = false
  let cam = { x: 0, y: 0, z: 1 },
    manualView = false,
    trip = null,
    delivery = null,
    building = null,
    raf = 0,
    placed = false
  let t = 0,
    pressed = 0,
    feed = 0,
    outputFeed = 0,
    lastRun = 0,
    journey = 0,
    ghost = false,
    installed = -1
  const ink = '#082842',
    blue = '#10436f',
    white = '#fffbde',
    light = '#ccecff',
    grid = '#91c1e2',
    gold = '#ffcb5c',
    amber = '#e49234',
    red = '#ed613e',
    darkred = '#b33c2b',
    teal = '#57c3b8',
    deep = '#227e82',
    pale = '#a6e8d7',
    steel = '#6297ac',
    sky = '#b8dae1'
  const mono = 'Mono,monospace'
  const clamp = (x, a, b) => Math.min(b, Math.max(x, a)),
    smooth = (t) => t * t * (3 - 2 * t),
    mix = (a, b, u) => a + (b - a) * u
  const obj = (x, y, fn, rot = 0, scale = 1) => {
    c.save()
    c.translate(x, y)
    c.rotate(rot)
    c.scale(scale, scale)
    fn()
    c.restore()
  }
  function path(d, fill = null, stroke = ink, size = 2.4) {
    const p = new Path2D(d)
    if (ghost) {
      stroke = light
      fill = fill ? blue : null
      size = 1.4
    }
    if (fill) {
      c.fillStyle = fill
      c.fill(p)
    }
    if (stroke) {
      c.lineWidth = size
      c.strokeStyle = stroke
      c.stroke(p)
    }
  }
  const wire = (d, col = light, size = 1) => path(d, null, col, size)
  function box(x, y, b, h, col, edge = ink, lw = 2.4, r = 0) {
    if (ghost) {
      col = col ? blue : null
      edge = light
      lw = 1.4
    }
    c.beginPath()
    c.roundRect(x, y, b, h, r)
    if (col) {
      c.fillStyle = col
      c.fill()
    }
    if (edge) {
      c.strokeStyle = edge
      c.lineWidth = lw
      c.stroke()
    }
  }
  function dot(x, y, r, f, stroke = ink, s = 2) {
    if (ghost) {
      f = f ? blue : null
      stroke = light
      s = 1.4
    }
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    if (f) {
      c.fillStyle = f
      c.fill()
    }
    if (stroke) {
      c.lineWidth = s
      c.strokeStyle = stroke
      c.stroke()
    }
  }
  function txt(str, x, y, size = 11, col = light, align = 'center', bold = false) {
    if (ghost || cam.z * size < 10.5) return
    c.font = (bold ? 'bold ' : '') + size + 'px ' + mono
    c.fillStyle = col
    c.textAlign = align
    c.textBaseline = 'middle'
    c.fillText(str, x, y)
  }
  function visibleLabel(x, y, pad = 60) {
    const px = w / 2 + (x - cam.x) * cam.z,
      py = h / 2 + (y - cam.y) * cam.z
    return px > pad && px < w - pad && py > 46 && py < h - 50 && (px < w - 60 - pad || py < h - 150)
  }
  function bolt(x, y) {
    dot(x, y, 3.3, sky, ink, 1.3)
    wire('M' + (x - 1.4) + ' ' + (y + 1.4) + 'l2.8 -2.8', ink, 1.1)
  }
  function solid(x, y, b, h, face, side = deep, top = pale, d = 9) {
    path('M' + x + ' ' + y + 'l' + d + ' -' + d + 'h' + b + 'l-' + d + ' ' + d + 'Z', top)
    path('M' + (x + b) + ' ' + y + 'l' + d + ' -' + d + 'v' + h + 'l-' + d + ' ' + d + 'Z', side)
    box(x, y, b, h, face)
  }
  function vents(x, y, n, len, col = ink) {
    for (let i = 0; i < n; i++) box(x, y + i * 6, len, 2.6, col, null, 0, 1)
  }
  function plaque(x, y, b, str) {
    box(x, y, b, 21, ink, null, 0, 2)
    if (cam.z > 0.58) txt(str, x + b / 2, y + 11, 12, white, 'center', true)
    dot(x + 5, y + 10, 1.5, gold, null)
    dot(x + b - 5, y + 10, 1.5, gold, null)
  }
  function pipe(d, width = 13, col = teal) {
    wire(d, ink, width + 5)
    wire(d, col, width)
    c.save()
    c.translate(-1.5, -2)
    wire(d, '#ffffff68', width * 0.19)
    c.restore()
  }
  function wheel(x, y, r, turn, face = red) {
    obj(
      x,
      y,
      () => {
        dot(0, 0, r, ink)
        dot(0, 0, r - 4, face)
        dot(0, 0, r - 11, ink)
        for (let j = 0; j < 6; j++)
          obj(
            0,
            0,
            () => path('M-4 -5L-3 -' + (r - 9) + 'H3L4 -5Z', face, ink, 1),
            (j * Math.PI) / 3,
          )
        dot(0, 0, 10, amber)
        dot(0, 0, 5, white)
        dot(0, -r + 8, 2.5, white, null)
      },
      turn,
    )
  }
  function gauge(x, y, r, angle) {
    dot(x, y, r + 4, steel)
    dot(x, y, r, white)
    for (let i = 0; i < 11; i++)
      obj(x, y, () => wire('M0 -' + (r - 2) + 'v4', i > 7 ? red : ink, 1.7), i * 0.43 - 2.15)
    obj(x, y, () => wire('M0 3V-' + r * 0.7, darkred, 2.7), angle)
    dot(x, y, 3, ink, null)
  }
  function parcel(x, y, stamped = false, scale = 1) {
    obj(
      x,
      y,
      () => {
        solid(-28, -18, 56, 36, white, '#c39964', '#fff4ca', 5)
        wire('M-27 -15L0 4L27 -15M-27 17L-7 0M27 17L8 0', '#986647', 1.6)
        if (stamped) {
          obj(
            0,
            1,
            () => {
              dot(0, 0, 10, '#fff0c8', darkred, 2)
              wire('M-5 0l4 4l7 -8', darkred, 2.6)
            },
            -0.18,
          )
        } else {
          box(13, -14, 10, 9, teal, ink, 1.2)
          wire('M-22 -12h10M-22 -8h7', ink, 1)
        }
      },
      0,
      scale,
    )
  }
  function cross(x, y, r = 5) {
    obj(x, y, () => wire('M-' + r + ' 0H' + r + ' M0 -' + r + 'V' + r, grid, 0.95))
  }
  function dimension(x, y, b, label) {
    obj(x, y, () => {
      wire(
        'M0 -6V6 M' +
          b +
          ' -6v12 M-4 4l8 -8 M' +
          (b - 4) +
          ' 4l8 -8 M0 0H' +
          (b / 2 - 41) +
          'M' +
          (b / 2 + 41) +
          ' 0H' +
          b,
        grid,
        0.95,
      )
      txt(label, b / 2, 0, 12, light)
    })
  }
  function lead(x, y, dx, dy, value) {
    if (!style.details || cam.z < 0.93 || tree || ghost) return
    const end = x + dx,
      side = Math.sign(dx)
    if (Math.abs(end * cam.z) > w / 2 - 15) return
    const ly = y + dy
    wire('M' + x + ' ' + y + 'L' + (x + side * Math.abs(dy)) + ' ' + ly + 'H' + end, light, 1.05)
    dot(x, y, 2.6, gold, null)
    txt(value, end, ly - 10, 12, light, dx < 0 ? 'left' : 'right')
  }
  function foot() {
    box(-120, 119, 268, 15, '#061a355e', null, 0, 6)
    for (const x of [-103, 77]) {
      box(x, 98, 34, 27, steel)
      box(x - 5, 118, 44, 10, ink)
      bolt(x + 17, 112)
    }
    solid(-117, 79, 244, 26, deep, ink, teal)
    box(-111, 82, 234, 4, teal, null)
    for (const x of [-102, -53, 65, 114]) bolt(x, 94)
  }
  function press() {
    foot()
    pipe('M-108 62V-56Q-108 -82 -83 -82H-4', 12, teal)
    solid(-95, -54, 50, 115, teal, deep, pale)
    solid(58, -59, 53, 126, deep, ink, teal)
    solid(-68, -104, 143, 38, gold, amber, '#ffe6a2')
    box(-61, -99, 129, 4, '#fff2b6', null)
    for (const x of [-58, 65]) bolt(x, -82)
    plaque(-42, -96, 94, 'PRESS 02')
    for (let i = 0; i < 3; i++) box(-35 + i * 26, -120, 15, 9, steel)
    pipe('M84 -69V-112H39', 9, amber)
    gauge(-87, -49, 23, -0.7 + pressed * 1.65)
    vents(-88, -9, 6, 33)
    wheel(88, -23, 43, feed * 0.032)
    path('M-42 -66H48L35 -51H-29Z', amber)
    for (const x of [-33, 28]) {
      box(x, -52, 9, 46 + pressed * 36, sky)
      box(x + 2, -51, 2, 42 + pressed * 36, white, null)
    }
    box(-14, -53, 33, 53 + pressed * 36, steel)
    for (let j = 0; j < 4; j++) box(-17, -48 + j * 8, 39, 5, sky, ink, 1.5, 1)
    solid(-66, 48, 135, 15, amber, ink, gold, 6)
    for (let x = -57; x < 66; x += 18) path('M' + x + ' 49h9l-7 12h-9Z', ink, null)
    if (!delivery || journey === 0) parcel(2, 27, pressed > 0.9, 0.83)
    obj(0, pressed * 33, () => {
      solid(-45, -14, 96, 15, red, darkred, '#ffa877', 5)
      box(-39, 1, 84, 6, darkred)
      bolt(-36, -7)
      bolt(42, -7)
    })
    solid(64, 28, 45, 33, teal, deep, pale, 6)
    dot(77, 43, 7, gold)
    dot(96, 43, 6, red)
    for (const x of [-97, 97]) {
      box(x - 6, 66, 14, 9, steel)
      bolt(x, 71)
    }
    if (s.registry.method > 0) {
      const method = s.registry.method
      plaque(-48, 80, 99, ['', 'BULK', 'ASSESS', 'TRACE', 'FREIGHT'][method])
      if (method === 3) {
        dot(-64, 16, 14, sky, ink, 3)
        wire('M-76 16h24 M-64 4v24', red, 1.6)
      }
    }
    if (installed >= 0) {
      const a = building?.id === 1 ? clamp((t - building.start) / 650, 0, 1) : 1
      const dy = -72 * (1 - a) ** 3 + 8 * Math.sin(a * 3 * Math.PI) * (1 - a)
      if (installed === 0)
        obj(-153, dy, () => {
          solid(-28, -22, 58, 75, red, darkred, '#ffb178')
          pipe('M25 -8h14v35h17', 9, teal)
          for (let k = 0; k < 3; k++) {
            box(-20, -31 - k * 5, 42, 5, white, ink, 1.3)
          }
          for (const y of [-13, 16]) {
            box(-20, y, 42, 19, ink)
            for (const x of [-10, 11]) dot(x, y + 9, 7, gold)
          }
        })
      else
        obj(164, dy, () => {
          pipe('M-60 29H-28V-41H0', 11, amber)
          solid(-19, -55, 42, 57, teal, deep, pale)
          box(-12, -44, 27, 16, ink)
          vents(-9, -39, 2, 20, pale)
          box(-12, 1, 28, 6, gold)
          path('M-10 8L-24 53H27L14 8Z', '#92f3d650', pale, 1.4)
          parcel(0, 36, true, 0.72)
        })
    }
    lead(-95, -58, -120, -41, 'LOAD')
    lead(117, -37, 93, -35, 'FLYWHEEL')
    lead(122, 97, 89, 24, 'BED')
  }
  function cabinet() {
    foot()
    solid(-106, -87, 157, 155, amber, deep, '#ffe0a0', 14)
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 2; j++) {
        const x = -100 + j * 73,
          y = -80 + i * 47
        box(x, y, 68, 42, gold, ink, 1.9, 2)
        box(x + 13, y + 6, 42, 13, white, ink, 1.3)
        if (cam.z > 0.9)
          txt(['A–C', 'D–G', 'H–L', 'M–Q', 'R–U', 'V–Z'][i * 2 + j], x + 34, y + 13, 11, ink)
        box(x + 22, y + 24, 24, 7, deep, ink, 1.6, 2)
      }
    for (let i = 0; i < 4; i++)
      obj(
        -63 + i * 19,
        -89,
        () => {
          path('M-19 0V-21H-14V-28H8V-21H18V0Z', i % 2 === 0 ? teal : white)
          wire('M-12 -16h21M-12 -10h17', ink, 1)
        },
        -0.09 + i * 0.05,
      )
    solid(54, -31, 60, 95, teal, deep, pale, 12)
    vents(67, -15, 4, 30)
    plaque(60, 23, 49, '01')
    pipe('M95 -44V-96H66', 8, red)
    gauge(69, -89, 18, -0.63)
    parcel(134, 43, false, 0.75)
    parcel(169, 43, false, 0.72)
    lead(-97, 6, -118, -39, 'A–Z')
    lead(98, -96, 112, -16, 'INDEX ARM')
  }
  function proposed() {
    c.save()
    c.setLineDash([6, 5])
    box(-138, -137, 275, 276, null, light, 1.15)
    c.restore()
    for (let x of [-138, 137]) for (let y of [-137, 139]) cross(x, y)
    wire(
      'M-94 110H112V81H-94Z M-80 110V125H-55V110 M73 110V125H98V110 M-83 89H99 M-83 101H99',
      light,
      1.65,
    )
    wire(
      'M-85 63V-3H71V63Z M-75 11H58V31H-75Z M-72 43H20V53H-72Z M71 -3L86 -18V45L71 62 M-85 -3L-69 -18H86',
      light,
      1.9,
    )
    wire(
      'M-56 -18V-50Q-56 -103 -3 -103H84V-58H10Q-10 -58 -10 -38V-18 M-53 -28H-10 M-53 -34H-10 M57 -103V-58 M65 -103V-58',
      light,
      2.2,
    )
    c.save()
    c.setLineDash([3, 4])
    wire('M-33 -8V-40Q-33 -80 6 -80H113', grid, 1.25)
    c.restore()
    wire('M41 -87L50 -80L41 -73', gold, 2)
    for (let y = 0; y < 2; y++) dot(50, 43, 5 + y * 5, null, light, 1.25)
    lead(65, -100, 145, -13, 'AIR PIPE')
    lead(-70, 30, -145, 25, 'RECEIVER')
  }
  function chute() {
    foot()
    if (s.fits[2][0] === 0 || s.registry.method === 4) {
      pipe('M38 -6V-25Q38 -40 55 -40H104', 22, amber)
      box(92, -55, 9, 30, gold)
      wire('M58 -45l8 5l-8 5 M70 -45l8 5l-8 5', ink, 2)
    }
    pipe('M-33 -9V-42Q-33 -80 5 -80H76', 45, teal)
    box(55, -105, 9, 50, amber)
    box(73, -107, 13, 54, gold)
    box(-59, -39, 52, 11, gold)
    solid(-85, -3, 156, 67, red, darkred, '#ffaa74', 15)
    box(-73, 9, 133, 21, ink, ink, 1, 4)
    wire('M-67 14H53', darkred, 3)
    plaque(-73, 37, 96, 'POST  03')
    dot(49, 46, 11, teal)
    dot(49, 46, 5, pale, null)
    for (let i = 0; i < 3; i++) wire('M-24 -64l-7 -8M-16 -71l-7 -9M-5 -75l-3 -10', deep, 2)
    lead(65, -100, 145, -13, 'AIR PIPE')
    lead(-70, 30, -145, 25, 'RECEIVER')
  }
  function railway() {
    c.save()
    c.setLineDash([7, 6])
    box(-163, -111, 338, 239, null, grid, 1.2)
    c.restore()
    wire(
      'M-185 91H191 M-185 99H191 M-149 43H158L170 56H-149Z M-135 43V-72H-45V43 M-151 -72H-30L-43 -86H-139Z M-120 -57H-61V-12H-120Z M-91 -57V-12 M-45 -32H103Q142 -32 142 6Q142 38 104 42H-45 M-32 -32V42 M67 -32V42 M94 -32V42 M67 -32V-66L56 -79V-88H106V-79L94 -66V-32 M56 -79H106 M-12 -32V-47Q-12 -69 13 -69Q38 -69 38 -47V-32 M135 17H162V41H139',
      light,
      2,
    )
    for (let x = -162; x < 180; x += 25) wire('M' + x + ' 100l-5 7', grid, 1.6)
    for (const x of [-94, -26, 41, 111]) {
      dot(x, 61, 29, blue, light, 2)
      dot(x, 61, 23, null, grid, 1.2)
      for (let i = 0; i < 8; i++) obj(x, 61, () => wire('M0 -23V0', light, 1.25), (i * Math.PI) / 4)
      dot(x, 61, 6, blue, light, 1.7)
    }
    box(-99, 57, 217, 8, blue, light, 1.6, 4)
    wire('M-66 -24H62 M-41 -10H61 M-41 -4H61', grid, 1)
    txt('04', 13, 20, 22, light)
  }

  function lab() {
    foot()
    pipe('M-94 50V-70Q-94 -100 -64 -100H-50', 12, amber)
    pipe('M-31 -100H50Q87 -100 87 -62V22', 12, teal)
    for (let j = 0; j < 3; j++)
      obj((j - 1) * 79, 0, () => {
        box(-28, -59, 56, 112, sky, ink, 3, 20)
        box(-24, [-10, 9, -37][j], 48, [58, 39, 85][j], [teal, red, gold][j], null, 0, 12)
        wire('M-17 -38V29', white, 3)
        box(-16, -82, 32, 23, steel)
        box(-21, -72, 42, 9, gold)
        for (let k = 0; k < 4; k++)
          dot(6 * Math.sin(k * 8), 37 - k * 11, 4 - k * 0.65, pale, deep, 1)
        box(-31, 43, 62, 18, deep)
        bolt(-20, 51)
        bolt(20, 51)
      })
    gauge(0, -87, 19, s.study ? 1 : -0.5)
  }
  function archive() {
    foot()
    solid(-92, -78, 184, 145, amber, deep, gold)
    dot(0, -12, 86, ink)
    dot(0, -12, 79, teal)
    dot(0, -12, 70, white)
    for (let k = 0; k < 12; k++) obj(0, -12, () => wire('M0 -57V-65', ink, 3), (Math.PI * k) / 6)
    obj(0, -12, () => wire('M0 0V-48', red, 5), -feed * 0.001)
    wire('M0 -12L-24 7', ink, 6)
    dot(0, -12, 7, gold)
    box(-17, -110, 34, 16, deep)
    dot(0, -116, 13, gold)
    plaque(-54, 80, 108, 'YESTERDAY')
  }
  function locomotive() {
    solid(-138, -63, 88, 104, red, darkred, amber)
    box(-146, -77, 104, 14, deep)
    box(-126, -52, 61, 39, sky)
    wire('M-96 -52V-13', ink)
    box(-54, -35, 194, 82, teal, ink, 3, 24)
    box(98, -36, 19, 78, deep)
    box(-25, -34, 14, 77, gold)
    path('M52 -36V-67L42 -80H99L88 -67V-36Z', deep)
    box(39, -84, 63, 12, gold)
    gauge(13, -46, 17, 0.68)
    plaque(3, -10, 76, '08:10')
    box(-155, 34, 322, 18, red)
    for (const x of [-106, -32, 42, 116]) wheel(x, 69, 33, -feed * 0.02, red)
    box(-123, 65, 249, 8, steel)
    wire('M-184 105H187', ink, 10)
    wire('M-184 103H187', sky, 4)
  }
  function records() {
    const a = s.registry
    foot()
    solid(-108, -80, 215, 152, teal, deep, pale, 11)
    solid(-102, -112, 108, 32, gold, amber, white, 6)
    plaque(-95, -107, 94, 'FILES 07')
    for (let i = 0; i < 4; i++) {
      const x = -99 + (i % 2) * 55,
        y = -69 + Math.floor(i / 2) * 67
      box(x, y, 49, 60, ink)
      if (i > a.shelf) {
        vents(x + 8, y + 14, 5, 32, steel)
        continue
      }
      for (let k = 0; k < 3; k++) {
        const full = a.files / capacity(a) > (i * 3 + k) / (3 * (a.shelf + 1))
        box(x + 2, y + k * 19 + 2, 45, 17, full ? gold : sky, ink, 1.4)
        box(x + 16, y + k * 19 + 7, 17, 6, white, ink, 1)
      }
    }
    box(17, -62, 79, 119, deep)
    const lift = Math.sin(Math.PI * a.phase) ** 2 * 14
    for (let k = 0; k < a.staff; k++) {
      const x = 28 + k * 17
      box(x, -52, 9, 50, steel)
      box(x - 2, -49 + lift, 13, 13, gold)
    }
    wheel(56, 27, 27, outputFeed * 0.01, red)
    pipe('M19 -78V-100H88V-66', 10, amber)
    gauge(50, -92, 23, -1.6 + (a.files / capacity(a)) * 3.2)
    plaque(-49, 82, 98, a.files + '/' + capacity(a))
    if (a.level >= 2) dot(93, -103, 7, a.rare > 30 ? red : gold)
    if (a.level === 4) parcel(93, -137, true, 0.85)
    lead(-95, -35, -113, -31, 'ARCHIVE')
    lead(88, -26, 104, -25, 'CLERKS')
  }
  function upgrade(id) {
    if (id === 6) return
    const [part, level] = s.fits[id]
    if (part >= 0 && id !== 1) {
      const x = id === 0 ? -142 : 139
      obj(x, 0, () => {
        pipe('M0 -1V33H' + (x < 0 ? 53 : -59), 9, amber)
        solid(-23, -53, 46, 68, part ? red : teal, deep, part ? amber : pale, 6)
        if (part) gauge(0, -26, 14, 1.3)
        else {
          vents(-13, -44, 4, 26)
          dot(0, -1, 9, gold)
        }
        bolt(-16, 8)
        bolt(16, 8)
      })
    }
    if (level >= 0) {
      pipe('M-70 -80V-145H65V-90', 8, level ? amber : teal)
      plaque(-47, -156, 94, level ? 'II • B' : 'II • A')
    }
  }
  const built = (i) => (i < 3 ? s.auto > i : m.fitted(s, i))
  const stations = [cabinet, press, chute, locomotive, lab, archive, records]
  function drawRoom(i) {
    const open = built(i)
    installed = s.fits[1][0]
    if (!open || building?.id === i) {
      ghost = true
      if (i === 2) proposed()
      else if (i === 3) railway()
      else stations[i]()
      ghost = false
    }
    if (open) {
      c.save()
      if (building?.id === i) {
        const a = smooth(clamp((t - building.start) / 820, 0, 1))
        c.beginPath()
        c.rect(-210, 150 - 325 * a, 420, 340)
        c.clip()
      }
      stations[i]()
      upgrade(i)
      c.restore()
    }
  }
  function line(d, live, phase = feed) {
    c.save()
    if (live) {
      wire(d, ink, 33)
      wire(d, steel, 29)
      wire(d, '#193d57', 24)
      c.setLineDash([3, 11])
      c.lineCap = 'butt'
      c.lineDashOffset = -phase
      wire(d, sky, 18)
    } else {
      c.setLineDash([9, 6])
      wire(d, light, 2)
    }
    c.restore()
  }
  function belts() {
    if (m.visible(s, 1)) line('M-740 70H25', built(1))
    if (m.visible(s, 2))
      line('M0 70H207Q260 70 260 17V-489Q260 -534 215 -534H0', built(2), outputFeed)
    if (m.visible(s, 3)) line('M-71 -534H-513', built(3))
    if (m.visible(s, 6)) line('M-716 70H-806V674H-694', true, outputFeed * 0.4)
    if (m.visible(s, 4)) line('M-705 70H-1110', built(4))
    if (m.visible(s, 5)) {
      line('M-1210 -74V-499', built(5))
      line('M-730 -534H-1116', built(5))
    }
    if (s.pending && !m.visible(s, 5)) {
      // The spur terminates at the future archive, beyond the working office.
      c.save()
      c.globalAlpha = 0.56
      line('M-680 24H-790V-534H-1120', false)
      line('M-680 36H-802V-546H-1120', false)
      obj(-1210, -604, () => {
        c.setLineDash([12, 7])
        wire('M-105 94V-14A105 105 0 0 1 105 -14V94M-114 94H114', light, 3)
        dot(0, -14, 82, null, light, 3)
        wire('M0 -75V-14L42 16', light, 4)
        c.setLineDash([])
        marker('1894', 0, 78, gold, 90)
      })
      c.restore()
    }
    if (!m.active(s)) return
    for (const [x, y, a] of [
      [-387, 70, 0],
      [-266, 70, 0],
      [-190, 70, 0],
      [175, 70, 0],
      [260, -124, -1.57],
      [260, -268, -1.57],
      [173, -534, 3.14],
    ]) {
      obj(
        x,
        y,
        () => {
          box(-12, -13, 24, 26, ink, null, 0, 2)
          wire('M-4 -6l7 6l-7 6', gold, 3)
        },
        a,
      )
    }
    if (cam.z > 0.85 && visibleLabel(-320, 36, 42 * cam.z)) txt('TO PRESS', -320, 36, 13, light)
    if (m.visible(s, 3) && cam.z > 0.92 && visibleLabel(-302, -575, 75 * cam.z))
      txt(built(3) ? 'TO RAILWAY' : 'PROPOSED LINK', -302, -575, 12, light)
    parcel(-440 + (feed % 300), 43, false, 0.72)
    if (!delivery) {
      const [x, y] = point(0.12 + 0.76 * ((outputFeed % 600) / 600))
      parcel(x, y, true, 0.8)
    }
    if (m.visible(s, 6)) {
      const a = s.registry
      if (a.slips && a.files < capacity(a)) parcel(-806, 140 + a.phase * 440, false, 0.64)
    }
  }
  function bounds() {
    const visible = zones.filter((_, i) => m.visible(s, i))
    if (s.pending && m.active(s)) visible.push(zones[5])
    const xs = visible.map((p) => p[0]),
      ys = visible.map((p) => p[1])
    return {
      l: Math.min(0, ...xs) - 274,
      r: 335,
      u: Math.min(0, ...ys) - 197,
      b: Math.max(...ys, 0) + 417,
    }
  }
  function dimensions() {
    const { l, r, u, b } = bounds()
    // Avoid zero or negative camera scales during a transient viewport resize.
    const height = Math.max(150, h)
    fit = Math.min(Math.max(1, w - 20) / (r - l), (height - 82) / (b - u))
    home = Math.min(w / 412, (height - 46) / 373, 1.55)
    // Reserve fixed-size finger targets for both tiers below the machine.
    chartHeight = h < 240 ? 134 : h < 310 ? 152 : h < 460 ? 174 : 196
    nodes.style.height = chartHeight + 'px'
    const space = h - chartHeight
    const inset = clamp(space - 66, 0, 54)
    // On short phones the illustration fits between the plate and zoom controls.
    planShift = space < 120 && w < 390 ? 21 : 0
    planOffset = (chartHeight - inset) / 2
    nodes.classList.toggle('compact', h < 240)
    nodes.classList.toggle('tight', space < 120)
    planZoom = m.active(s)
      ? Math.min(Math.max(1, w - 22) / 430, Math.max(0.14, (space - inset - 12) / 284), 1)
      : Math.min(Math.max(1, w - 18) / 448, (height - 112) / 462, 1)
  }
  function drawGrid() {
    const x = cam.x - w / (2 * cam.z),
      y = cam.y - h / (2 * cam.z),
      r = cam.x + w / (2 * cam.z),
      bottom = cam.y + h / (2 * cam.z)
    for (const gap of [16, 80]) {
      if (gap * cam.z < 7) continue
      c.beginPath()
      for (let i = Math.ceil(x / gap) * gap; i < r; i += gap) {
        c.moveTo(i, y)
        c.lineTo(i, bottom)
      }
      for (let i = Math.ceil(y / gap) * gap; i < bottom; i += gap) {
        c.moveTo(x, i)
        c.lineTo(r, i)
      }
      c.strokeStyle = gap === 16 ? '#8ec8f618' : '#9bd0ff35'
      c.lineWidth = 0.85 / cam.z
      c.stroke()
    }
    const b = bounds()
    for (const k of [0, 11])
      box(b.l + k, b.u + k, b.r - b.l - 2 * k, b.b - b.u - 2 * k, null, '#b1daf78c', k ? 1 : 1.5)
    for (let j = b.l + 30; j < b.r - 24; j += 20)
      for (const y of [b.u + 11, b.b - 11])
        wire('M' + j + ' ' + y + 'v' + (j % 100 === 0 ? 10 : 4) * (y < 0 ? 1 : -1), grid, 0.85)
  }
  function marker(label, x, y, color, maxWidth = 160) {
    const z = cam.z
    obj(
      x,
      y,
      () => {
        const width = Math.min(label.length * 7.5 + 18, maxWidth)
        box(-width / 2, -12, width, 24, ink, color, 1, 2)
        c.fillStyle = color
        c.font = '12px Mono, monospace'
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.fillText(label, 0, 0, width - 10)
      },
      0,
      1 / z,
    )
  }
  const labels = [
    'Matching tags',
    'Stamping clerk',
    'Mail chute',
    'Railway charter',
    'Bureau research',
    'Missing century',
  ]
  let showingNodes = false
  function chart(i, focus) {
    if (i === 6) {
      const a = s.registry
      wire('M0 125V177', pale, 2)
      marker(
        cam.z < 0.4 ? 'Files' : a.files + ' / ' + capacity(a) + ' filed',
        0,
        193,
        a.files === capacity(a) ? gold : pale,
        Math.max(60, cam.z * 430),
      )
      return
    }
    const z = cam.z,
      one = !m.active(s)
    const detail = focus && !trip && z >= planZoom * 0.85
    if (detail && !one) {
      const [x, y] = zones[i]
      const dx = cam.x - x,
        end = cam.y - y + (h / 2 - chartHeight) / z
      const mid = (end + 122) / 2
      wire(`M0 122 V${mid} H${dx} V${end + 3 / z}`, pale, 1.6 / z)
      dot(0, 122, 3.6 / z, ink, pale, 1.5 / z)
      showingNodes = true
      return
    }
    const base = labels[i]
    const center = detail ? 178 : 206
    const available = [0, 1].some(
      (index) =>
        !m.fitted(s, i, index) && !m.requirement(s, i, index) && s.cash >= m.cashFor(i, index, s),
    )
    const accent = available || one ? gold : pale
    wire('M0 125V' + center, accent, 2)
    dot(0, 122, 5, ink, accent)
    if (!detail) {
      if (z < 0.45 && view === -1) {
        if (one || available) marker('Plans', 0, 231, gold)
        else {
          wire('M0 185V223H-72V247M0 223H72V247', pale, 2 / z)
          for (const dx of [-72, 72])
            box(dx - 51, 247, 102, 32, m.fitted(s, i) ? deep : ink, pale, 1 / z)
        }
      } else
        marker(
          one ? 'Build ' + base : available ? 'Plans · ready' : m.short[i] + ' plans',
          0,
          center,
          accent,
        )
      return
    }
    if (built(i)) {
      marker('Installed', 0, center, pale)
      return
    }
    const project = m.project(s)
    if (!project) return
    marker('Proposed · ' + project.name, 0, center, gold, 235)
    wire('M0 210V263', gold, 2)
    marker('Install · $' + project.cost, 0, 280, gold)
  }
  let recordsVisible = false
  function draw() {
    if (!w || !h || !placed || !cv.clientWidth) return
    if (recordsVisible !== m.visible(s, 6)) {
      recordsVisible = m.visible(s, 6)
      dimensions()
      if (view === -1 && !trip && !manualView && !fingers.size) cam = focusPoint(-1)
    }
    c.setTransform(ratio, 0, 0, ratio, 0, 0)
    c.fillStyle = blue
    c.fillRect(0, 0, w, h)
    c.lineJoin = 'round'
    c.lineCap = 'round'
    c.save()
    c.translate(w / 2, h / 2)
    c.scale(cam.z, cam.z)
    c.translate(-cam.x, -cam.y)
    drawGrid()
    const diagram = tree && m.active(s) && !trip && cam.z >= planZoom * 0.85
    if (diagram) c.globalAlpha = 0.25
    belts()
    if (diagram) c.globalAlpha = 1
    if (m.active(s)) {
      if (!m.visible(s, 6) && m.rush(s)) {
        c.save()
        c.rotate(-0.05)
        txt('FILE A COPY?', -574, 354, 18, gold)
        wire('M-632 310Q-612 353 -660 383l16 -1M-660 383l1 -15', gold, 2)
        c.restore()
      }
      if (m.visible(s, 6) && s.registry.level >= 2) {
        obj(
          -348,
          548,
          () => {
            txt('Dated tomorrow?', 0, 0, 20, gold)
            wire('M-85 14Q0 6 89 13', gold, 2)
          },
          -0.1,
        )
      }
    }
    showingNodes = false
    for (let i = 0; i < zones.length; i++) {
      if (!m.visible(s, i)) continue
      const [x, y] = zones[i]
      if (
        Math.abs(cam.x - x) > w / (cam.z * 2) + 250 ||
        cam.y - y > h / (cam.z * 2) + 392 ||
        y - cam.y > h / (cam.z * 2) + 180
      )
        continue
      obj(x, y, () => {
        if (cam.z < 0.145 && view === -1 && !trip) {
          obj(0, 0, () => drawRoom(i), 0, 1.12)
          marker(m.short[i], 0, -260, built(i) ? gold : light, 540 * cam.z)
          return
        }
        if (diagram && i !== view) return
        drawRoom(i)
        if (tree && i !== view && h < 300 && !trip) return
        const compact = cam.z < home * 0.75 || view === -1
        if (compact && (!tree || i !== view))
          marker(
            i + 1 + ' ' + (cam.z < 0.37 ? m.short[i] : m.rooms[i]),
            0,
            cam.z < 0.3 ? -200 : -156,
            built(i) ? gold : light,
            Math.max(58, 550 * cam.z),
          )
        chart(i, tree && i === view)
      })
    }
    if (!diagram && m.active(s) && s.queue >= 0.999) {
      const n = Math.floor(s.queue + 1e-6)
      for (let j = 0; j < n; j++) {
        parcel(159 + j * 4, 39 - j * 16, true, 0.72)
        parcel(127 + j * 4, -576 - j * 14, true, 0.66)
      }
      if (cam.z > 0.55) marker(n + '/' + m.tray, 165, -51, s.queue >= m.tray ? gold : light)
    }
    nodes.hidden = !showingNodes
    if (delivery && journey > 0) {
      const [x, y] = point(journey)
      parcel(x, y, true, 0.83 * (1 - smooth(clamp((journey - 0.94) / 0.06, 0, 1)) * 0.99))
    }
    c.restore()
    if (running()) queue()
  }
  function running() {
    return (
      m.active(s) &&
      !reduced() &&
      !document.hidden &&
      cv.clientWidth > 0 &&
      !document.querySelector('dialog[open]')
    )
  }
  function focusPoint(i, plans = false) {
    if (i < 0) {
      const { l, r, b, u } = bounds()
      return { x: (l + r) / 2, y: (b + u) / 2 - (m.visible(s, 6) ? 32 : 18) / fit, z: fit }
    }
    const [x, y] = zones[i]
    if (plans && m.active(s))
      return { x: x + planShift / planZoom, y: y + planOffset / planZoom, z: planZoom }
    return { x, y: y + (plans ? 103 : 12), z: plans ? planZoom : home }
  }
  function world(x, y) {
    return { x: cam.x + (x - w / 2) / cam.z, y: cam.y + (y - h / 2) / cam.z }
  }
  function anchor(point, p, z) {
    manualView = true
    const { l, r, u, b } = bounds()
    // A panel resize can leave the current zoom just outside the new limits.
    // Let the player move back into range without jumping on the next drag.
    cam.z = clamp(z, Math.min(cam.z, fit), Math.max(cam.z, home * 2.8))
    cam.x = clamp(point.x - (p.x - w / 2) / cam.z, l + 150, r - 180)
    cam.y = clamp(
      point.y - (p.y - h / 2) / cam.z,
      Math.min(cam.y, u + 130),
      Math.max(cam.y, b - 76),
    )
  }
  function hit(p) {
    if (!nodes.hidden && p.y >= h - chartHeight) return
    const a = world(p.x, p.y)
    for (let i = 0; i < zones.length; i++) {
      if (!m.visible(s, i) || (!nodes.hidden && view !== i)) continue
      const [x, y] = zones[i]
      if (
        Math.abs(a.x - x) < Math.max(187, 35 / cam.z) &&
        a.y - y > (view === -1 && cam.z < 0.3 ? -330 : -193) &&
        a.y - y < (view === -1 && cam.z < 0.3 ? 264 : 371)
      )
        return { id: i, plans: a.y - y > 133 && !(view === -1 && cam.z < 0.145) }
    }
  }
  function nearest() {
    if (cam.z < fit * 1.13) return -1
    const aim = tree ? planOffset / cam.z : 78
    const dist = zones.map(([x, y], i) =>
      m.visible(s, i) ? Math.hypot(cam.x - x, cam.y - y - aim) : Infinity,
    )
    return dist.indexOf(Math.min(...dist))
  }
  function queue() {
    if (!raf) raf = requestAnimationFrame(frame)
  }
  function release() {
    if (delivery) delivery.follow = false
    trip = null
  }
  function fly(i, plans = false, instant = false) {
    release()
    if (!cv.clientWidth) return
    resize(false)
    manualView = false
    view = i
    tree = plans && i >= 0 && i !== 6
    const next = focusPoint(i, tree),
      dist = Math.hypot(cam.x - next.x, cam.y - next.y)
    if (!placed || instant || reduced()) {
      cam = next
      placed = true
      draw()
      return
    }
    trip = {
      from: { ...cam },
      next,
      start: performance.now(),
      duration: clamp(540 + dist * 0.76, 520, 1500),
      valley: Math.min(cam.z, next.z, Math.max(fit * 1.06, home / (1 + dist / 470))),
    }
    queue()
  }
  function resize(reset = true) {
    if (!cv.clientWidth || !cv.clientHeight) return
    const oldW = w,
      oldH = h
    w = cv.clientWidth
    h = cv.clientHeight
    dimensions()
    if (w !== oldW || h !== oldH) {
      ratio = Math.min(2.5, devicePixelRatio || 1)
      cv.width = Math.round(w * ratio)
      cv.height = Math.round(h * ratio)
      if (reset) {
        trip = null
        if (manualView || fingers.size) {
          // A different details panel moves the lower edge of the canvas.
          // Keep the drawing fixed to its top edge. On rotation retain the center.
          if (w === oldW) cam.y += (h - oldH) / (2 * cam.z)
        } else cam = focusPoint(view, tree)
      }
    }
    draw()
  }
  function point(v) {
    const a = clamp(v, 0, 1) * 1035
    if (a < 201) return [a + 2, 27 + 8 * Math.min(1, a / 60)]
    if (a < 262) {
      const r = ((a - 201) * Math.PI) / 122
      return [203 + 39 * Math.sin(r), -4 + 39 * Math.cos(r)]
    }
    if (a < 778) return [242, 258 - a]
    if (a < 848) {
      const r = ((a - 778) * Math.PI) / 140
      return [197 + 45 * Math.cos(r), -520 - 45 * Math.sin(r)]
    }
    return [197 - (a - 848) * 1.08, -565 - 18 * smooth((a - 848) / 187)]
  }
  function frame(now) {
    raf = 0
    if (!trip && !delivery && !building && now - t < 40) {
      if (running()) queue()
      return
    }
    t = now
    if (running()) {
      const r = m.rates(s)
      const elapsed = Math.min(100, now - lastRun) / 60000
      // A full outbox pauses the press between dispatches.
      const paused = r.blocked && s.part >= r.output / r.input
      if (!paused) feed += elapsed * r.input * 300
      outputFeed += elapsed * r.output * 600
      if (!delivery) {
        const phase = (feed % 300) / 300
        pressed =
          smooth(clamp((phase - 0.68) * 10, 0, 1)) * (1 - smooth(clamp((phase - 0.81) * 6, 0, 1)))
      }
    }
    lastRun = now
    if (trip) {
      const u = clamp((now - trip.start) / trip.duration, 0, 1),
        v = smooth(u),
        { from, next, valley } = trip
      cam.x = mix(from.x, next.x, v)
      cam.y = mix(from.y, next.y, v)
      cam.z =
        mix(from.z, next.z, v) - (Math.min(from.z, next.z) - valley) * Math.sin(Math.PI * u) ** 2
      if (u === 1) trip = null
    }
    if (delivery) {
      const u = clamp(((now - delivery.start) / delivery.duration) * 3200, 0, 3200)
      pressed = u < 285 ? smooth(u / 285) : u < 495 ? 1 : 1 - smooth(clamp((u - 495) / 430, 0, 1))
      journey = smooth(clamp((u - 610) / 2210, 0, 1))
      if (delivery.follow) {
        const p = point(journey),
          a = smooth(clamp((u - 460) / 850, 0, 1)),
          b = smooth(clamp((u - 2160) / 1040, 0, 1))
        cam.x = mix(mix(0, p[0] * 0.84, a), 0, b)
        cam.y = mix(mix(0, p[1], a), -604, b)
        cam.z = home * (1 - 0.28 * a * (1 - b))
      }
      if (u >= 3200) {
        const follow = delivery.follow
        delivery = null
        journey = 0
        pressed = 0
        if (!m.active(s)) feed = 0
        if (follow) onFocus(2, false, true)
      }
    }
    if (building && now - building.start >= 820) building = null
    draw()
    if (delivery || trip || building) queue()
  }
  function send(follow = false) {
    if (reduced()) {
      if (follow) onFocus(2, false, true)
      return
    }
    if (delivery && !follow) return
    if (follow) fly(1, false, true)
    delivery = { start: performance.now(), follow, duration: follow ? 3400 : 2600 }
    queue()
  }
  function install(id) {
    if (!reduced()) {
      building = { id, start: performance.now() }
      queue()
    }
  }
  function panDone() {
    const i = nearest()
    const threshold = tree ? Math.min(80, (0.8 * planOffset) / cam.z) : 80
    const open = i >= 0 && i !== 6 && cam.y - zones[i][1] > threshold && cam.z >= planZoom * 0.85
    if (i !== view || open !== tree) {
      view = i
      tree = open
      onFocus(i, open, false, true)
    }
    draw()
  }
  function zoom(p, factor) {
    release()
    anchor(world(p.x, p.y), p, cam.z * factor)
    panDone()
  }
  let lastTouch = -Infinity
  const fingers = new Map()
  let startMove = null,
    moved = false,
    double = null
  const pos = (e) => {
    const r = cv.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
  function touchBase() {
    const [a, b] = [...fingers.values()]
    if (!a) return null
    return b
      ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(1, distance(a, b)) }
      : { ...a, d: 1 }
  }
  function rebase() {
    const p = touchBase()
    startMove = p && { p, point: world(p.x, p.y), z: cam.z }
  }
  cv.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !m.active(s)) return
    release()
    if (!fingers.size) moved = false
    else moved = true
    cv.setPointerCapture(e.pointerId)
    lastTouch = performance.now()
    fingers.set(e.pointerId, pos(e))
    rebase()
    cv.classList.add('grab')
  })
  cv.addEventListener('pointermove', (e) => {
    if (!fingers.has(e.pointerId)) {
      if (e.pointerType === 'mouse' && !delivery && !trip) {
        const index = hit(pos(e))
        cv.style.cursor = index ? 'pointer' : ''
      }
      return
    }
    lastTouch = performance.now()
    fingers.set(e.pointerId, pos(e))
    const p = touchBase()
    if (!moved && distance(p, startMove.p) < 4) return
    moved = true
    double = null
    anchor(startMove.point, p, (startMove.z * p.d) / startMove.p.d)
    // Once clamped at an edge, reversing direction should move immediately.
    rebase()
    draw()
  })
  function endTouch(e) {
    if (!fingers.delete(e.pointerId)) return
    if (fingers.size) {
      rebase()
      return
    }
    cv.classList.remove('grab')
    if (!moved && e.type === 'pointerup') {
      const p = pos(e),
        id = hit(p),
        now = performance.now()
      if (id && (id.id !== view || id.plans !== tree)) {
        double = null
        onFocus(id.id, id.plans)
        return
      }
      if (double && now - double.when < 350 && distance(double, p) < 30) {
        zoom(p, cam.z < home * 1.4 ? 1.75 : home / cam.z)
        double = null
      } else double = { ...p, when: now }
    }
    if (moved) panDone()
  }
  for (const evt of ['pointerup', 'pointercancel', 'lostpointercapture'])
    cv.addEventListener(evt, endTouch)
  cv.addEventListener(
    'wheel',
    (e) => {
      if (!m.active(s)) return
      e.preventDefault()
      zoom(pos(e), Math.exp(-clamp(e.deltaY, -120, 120) * 0.008))
    },
    { passive: false },
  )

  cv.addEventListener('click', (e) => {
    if (!m.due(s)) return
    const a = world(pos(e).x, pos(e).y),
      [x, y] = zones[s.auto]
    if (Math.abs(a.x - x) < 170 && a.y - y >= 141 && a.y - y <= 339) onBuild()
  })
  new ResizeObserver(() => resize()).observe(cv)
  return {
    fly,
    start() {
      if (running()) queue()
    },
    draw,
    install,
    send,
    focus(id, plans) {
      view = id
      tree = plans
      dimensions()
      draw()
    },
    scale(f) {
      if (!f) fly(view, tree)
      else zoom({ x: w / 2 - (tree ? planShift : 0), y: h / 2 - (tree ? planOffset : 0) }, f)
    },
    get busy() {
      return (
        manualView ||
        fingers.size > 0 ||
        !!trip ||
        !!delivery ||
        performance.now() - lastTouch < 5000
      )
    },
    get moving() {
      return !!(delivery?.follow || trip)
    },
  }
}
