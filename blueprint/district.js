import { operational, permanent } from './upgrade-labels.js'
import * as c from './career.js'
import * as m from './model.js'
import { fmt, money, time } from '../ui.js'
import { moving } from '../motion.js'
const towns = c.towns
const points = [
  [85, 125],
  [333, 127],
  [258, 374],
  [150, 271],
]
const rails = [
  'M150 271H110Q85 271 85 246V125',
  'M150 271L271 149Q291 127 333 127',
  'M150 271H258Q296 271 296 309V350Q296 374 258 374',
]
const buildings = [
  'M-19 18H19M-10 18L-6-13H6L10 18M-10-13H10V-22H-10ZM-13-22L0-32L13-22M-8 5L9 13M-6-5L7 1M-24-22L-14-18M24-22L14-18',
  'M-29 17H29M-26 13V-9H26V13M-30-9H30V-15H-30ZM-20 13V4a7 7 0 0 1 14 0V13M6 13V4a7 7 0 0 1 14 0V13M-14-15V-24M14-15V-24',
  'M-32 15L-10-21L4 0L15-13L32 15ZM-18-8L-11-4L-6-10M6 15V3M-6 15V7M-9 15H10',
  'M-28 16H28M-23 10H23V-8H-23ZM-29-8L0-25L29-8ZM-15-8V10M0-8V10M15-8V10M-5-16H5',
]
export function district(
  s,
  { dialog, button, row, modal, save, sound, slip, archiveDesk, review },
) {
  const $ = (id) => document.getElementById(id)
  const root = $('district')
  let selected = 3,
    key = '',
    x = 0,
    y = 0,
    z = 1,
    drag = false
  const touches = new Map()
  function view() {
    const el = $('land')
    if (el)
      el.setAttribute(
        'transform',
        `translate(${210 + x} ${246 + y}) scale(${z}) translate(-210 -246)`,
      )
  }
  function zoom(f) {
    if (!f) {
      x = y = 0
      z = 1
    } else z = Math.max(1, Math.min(3, z * f))
    x = Math.max(-208 * (z - 1), Math.min(208 * (z - 1), x))
    y = Math.max(-232 * (z - 1), Math.min(232 * (z - 1), y))
    view()
  }
  const distance = () => {
    const [a, b] = touches.values()
    return b ? Math.hypot(b.x - a.x, b.y - a.y) : 0
  }
  root.addEventListener('pointerdown', (e) => {
    if (s.post) return
    if (touches.size === 0) drag = false
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
    e.target.setPointerCapture(e.pointerId)
  })
  root.addEventListener('pointermove', (e) => {
    const a = touches.get(e.pointerId)
    if (!a) return
    const dx = e.clientX - a.x,
      dy = e.clientY - a.y
    if (!drag && Math.hypot(dx, dy) < 5) return
    drag = true
    const old = distance()
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (old > 0) zoom(distance() / old)
    else {
      const scale = Math.max(420 / root.clientWidth, 490 / root.clientHeight)
      x += dx * scale
      y += dy * scale
      zoom(1)
    }
  })
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    root.addEventListener(type, (e) => touches.delete(e.pointerId))
  root.addEventListener(
    'click',
    (e) => {
      if (!s.post && drag) e.stopPropagation()
    },
    true,
  )
  function paint() {
    const d = s.book.region,
      r = m.rates(s)
    const signature = [
      selected,
      moving(),
      d.sort,
      d.service,
      ...d.trains,
      ...d.depots,
      ...r.rates,
    ].join()
    if (key !== signature) {
      key = signature
      const tracks = rails
        .map(
          (path, i) => `<g><path d="${path}" class="bed"/><path d="${path}" class="rail"/>
   ${
     moving()
       ? Array.from({ length: Math.min(4, d.trains[i]) }, (_, j) => {
           const period = 2 + 75 / r.rates[i]
           return `<g><rect x="-10" y="-6" width="20" height="12" rx="2" fill="#f5b838" stroke="#082842" stroke-width="2"/><path d="M-6 -4v8M4 -4v8" stroke="#a34f28" stroke-width="3"/><animateMotion path="${path}" dur="${period}s" begin="-${(period * j) / Math.min(4, d.trains[i])}s" rotate="auto" repeatCount="indefinite"/></g>`
         }).join('')
       : ''
   }</g>`,
        )
        .join('')
      const pins = points
        .map(
          (
            [px, py],
            i,
          ) => `<g class="stop ${selected === i ? 'selected' : ''}" data-do="stop" data-id="${i}" transform="translate(${px} ${py})">
    <circle r="38"/><circle r="33" class="ring"/><path d="${buildings[i]}" class="landmark"/>
    <rect x="-71" y="39" width="142" height="46" rx="2"/>
    <text y="57">${towns[i] || 'Municipal hub'}</text><text id="railStat${i}" class="stat" y="75"></text></g>`,
        )
        .join('')
      root.innerHTML = `<svg viewBox="0 0 420 490" aria-label="Three town railway. Select a town on the drawing or with the buttons below.">
   <g id="land"><g fill="none" stroke="#66a2bd" stroke-width="1.25" opacity=".46">
   ${[0, 9, 18, 27, 36].map((n) => `<path transform="translate(${-n} ${n})" d="M-20 98Q30 22 112 63T265 34M458 195Q303 179 384 246T426 426M-30 384Q32 314 90 394T208 498"/>`).join('')}
   <path d="M210 9L194 172L382 233L345 456M1 222L180 186L202 458" stroke-dasharray="6 4"/></g>
   <path d="M-5 30Q288 84 201 183T228 301T421 458" stroke="#579dbe" fill="none" stroke-width="13" opacity=".6"/>
   <path d="M-5 30Q288 84 201 183T228 301T421 458" stroke="#a9daec" fill="none" stroke-width="1.6" stroke-dasharray="5 4"/>
   ${tracks}${pins}
   <g transform="translate(47 422)" stroke="#cdeafa" fill="none"><circle r="19"/><path d="M0-28L7 6L0 0L-7 6Z" fill="#ffca58"/><path d="M-25 0H25M0 0V24"/></g></g></svg>`
      view()
      $('places').innerHTML = [3, 0, 1, 2]
        .map(
          (i) =>
            `<button data-do="stop" data-id="${i}" ${selected === i ? 'aria-current="location"' : ''}>${towns[i] || 'Hub'}</button>`,
        )
        .join('')
    }
    towns.forEach(
      (_, i) =>
        ($('railStat' + i).textContent =
          d.trains[i] +
          ' train' +
          (d.trains[i] === 1 ? '' : 's') +
          ' · ' +
          Math.min(100, Math.floor((100 * d.done[i]) / c.quota(s, i))) +
          '%'),
    )
    $('railStat3').textContent = fmt(r.load) + ' / ' + fmt(r.supply) + ' sorted'
    $('plate').textContent = 'R–01 · REGION'
    $('nodes').hidden = $('lineStatus').hidden = true
    $('plans').textContent = 'Routes'
    const i = selected,
      p = m.priority(s)
    const hub = i === 3
    const note = hub
      ? c.mandates[s.book.order][0] +
        ' · ' +
        fmt(s.n, 0) +
        ' / ' +
        fmt(m.target(s), 0) +
        ' returns. ' +
        d.done.filter((n, i) => n >= c.quota(s, i)).length +
        '/3 towns served.'
      : fmt(r.rates[i]) +
        '/min · ' +
        (r.load > r.supply
          ? 'Expand the municipal sorter.'
          : r.wagons[i] >= r.limits[i]
            ? 'Depot full. Expand it or move a spare train.'
            : 'Room for freight. Add a train to this route.')
    slip(
      hub
        ? c.serviceNames[d.service] +
            ' · ' +
            c.fleet(d) +
            ' trains · ' +
            (m.reformable(s) ? 'Ready' : time(c.arrival(s, r)) + ' left')
        : fmt(Math.floor(d.done[i]), 0) + ' / ' + fmt(c.quota(s, i), 0) + ' delivered',
      towns[i] || 'Regional Operations',
      note,
      hub ? 'Network plan' : 'Manage route',
      'Records',
    )
    $('goal').textContent = '↗ ' + p.title
    $('office').textContent = 'Superintendent · ' + (s.career + 1)
  }
  const delivered = (i) => '<span data-town="' + i + '"></span> / ' + fmt(c.quota(s, i), 0)
  const balance = () => '<span id="railFunds">' + money(s.cash) + '</span> available'
  const eta = () => row('At current rates', '<span id="railTime"></span>')
  const hint = (kind, id) => '<small data-estimate="' + kind + '" data-index="' + id + '"></small>'
  function overview() {
    const d = s.book.region,
      r = m.rates(s),
      price = c.regionalCost(s, 'sort')
    dialog(
      'Network plan',
      operational('Trains, depots, sorting and service mode reset at reform.') +
        `<p>The railway now earns your income. When demand exceeds sorting capacity, each line gets a proportional share.</p>
  ${row('Routing demand', fmt(r.load) + ' / ' + fmt(r.supply))}${row('Returns', '<span id="railCount"></span> / ' + fmt(m.target(s), 0))}${eta()}
  <div class="routeModes">${c.serviceNames.map((label, i) => `<button data-do="service" data-id="${i}" aria-pressed="${i === d.service}">${label}</button>`).join('')}</div>
  <p class="fine">${['Normal capacity and fees.', '45% larger trains. Fees fall 45%.', 'Double fees. Returns slow 30%.'][d.service]} ${fmt(r.speed)}/min · $${fmt(r.fee, 2)} each.</p>` +
        towns
          .map((t, i) => button('route', t + '<small>' + delivered(i) + '</small>', false, i))
          .join('') +
        (isFinite(price)
          ? button(
              'sort',
              'Expand sorting · ' + money(price) + hint('sort', 0),
              r.load > r.supply,
              0,
            )
          : '') +
        permanent('Follow you to every office', 'Patents') +
        button('engineering', 'Machine patents · ' + s.book.seals + ' Seals') +
        button('career', 'Charter and Museum') +
        button('close', 'Back to network'),
      'Hub · ' + balance(),
    )
    update()
  }
  function manage(i) {
    selected = i
    paint()
    const d = s.book.region,
      r = m.rates(s)
    const buy = (kind, label) =>
      isFinite(c.regionalCost(s, kind, i))
        ? button(kind, label + ' · ' + money(c.regionalCost(s, kind, i)) + hint(kind, i), false, i)
        : ''
    dialog(
      towns[i],
      operational('Train and depot upgrades reset at reform.') +
        row('Delivered', delivered(i)) +
        eta() +
        row('Train capacity', fmt(r.wagons[i]) + '/min') +
        row('Depot capacity', fmt(r.limits[i]) + '/min') +
        row('With office bonuses', fmt(r.rates[i]) + '/min') +
        `<p class="fine">${['Fast local deliveries.', 'A 65% fee premium on this route.', 'A 180% fee premium on this route.'][i]} All three towns need one train each.</p>` +
        buy('train', 'Add train') +
        buy('depot', 'Expand depot') +
        towns
          .map((name, j) =>
            i !== j && d.trains[j] > 1
              ? button(
                  'move',
                  'Borrow from ' + name + ' (' + d.trains[j] + ')' + hint('move', j),
                  false,
                  j,
                )
              : '',
          )
          .join('') +
        button('network', 'Network plan', true) +
        button('close', 'Back to route'),
      d.trains[i] + ' trains · ' + balance(),
    )
    update()
  }
  function update() {
    if (!modal.open || !$('railFunds')) return
    const now = c.arrival(s)
    $('railTime').textContent = now ? time(now) + ' to reform' : 'Ready for reform'
    $('railFunds').textContent = money(s.cash)
    if ($('railCount')) $('railCount').textContent = fmt(s.n, 0)
    for (const el of modal.querySelectorAll('[data-town]'))
      el.textContent = fmt(Math.floor(s.book.region.done[+el.dataset.town]), 0)
    for (const el of modal.querySelectorAll('[data-estimate]')) {
      const kind = el.dataset.estimate,
        i = +el.dataset.index
      const delta = now - c.forecast(s, kind, kind === 'move' ? selected : i, i)
      el.textContent =
        Math.abs(delta) < 2
          ? 'Same ETA'
          : time(Math.abs(delta)) + (delta > 0 ? ' sooner' : ' later')
    }
    for (const el of modal.querySelectorAll('[data-do="train"],[data-do="depot"],[data-do="sort"]'))
      el.disabled = s.cash < c.regionalCost(s, el.dataset.do, +el.dataset.id)
  }
  function act(cmd, id) {
    if (!s.book.region) return false
    switch (cmd) {
      case 'goto':
        modal.close()
        if (id === 6) archiveDesk()
        else overview()
        break
      case 'plans':
      case 'rates':
      case 'network':
        overview()
        break
      case 'secondary':
        archiveDesk()
        break
      case 'primary':
        selected === 3 ? overview() : manage(selected)
        break
      case 'goal': {
        const p = m.priority(s)
        if (p.action === 'reform') review()
        else if (p.kind === 'sort' || p.kind === 'review') overview()
        else manage(p.id)
        break
      }
      case 'stop':
        selected = id
        paint()
        break
      case 'route':
        manage(id)
        break
      case 'fit':
        zoom(0)
        break
      case 'in':
        zoom(1.4)
        break
      case 'out':
        zoom(0.714)
        break
      case 'train':
      case 'sort':
      case 'depot':
      case 'move':
      case 'service': {
        if (!c.route(s, cmd, cmd === 'move' ? selected : id, id)) return true
        sound.knock('metal')
        if (cmd === 'service' || cmd === 'sort') overview()
        else manage(selected)
        paint()
        save()
        break
      }
      default:
        return false
    }
    return true
  }
  return {
    paint,
    act,
    update,
    reset() {
      key = ''
      selected = 3
      x = y = 0
      z = 1
    },
  }
}
