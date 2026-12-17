import { operational, permanent } from './upgrade-labels.js'
import { release, watchUpdates } from '../updates.js'
import { office } from './charter.js'
import { engineering } from './engineering.js'
import { headquarters } from './headquarters.js'
import { scopes } from './patents.js'
import { district } from './district.js'
import * as m from './model.js'
import {
  capacity,
  filing,
  nextStudy,
  methods,
  reports,
  price,
  invoice,
  ready,
  drawers,
} from './records.js'
import { drafting } from './drafts.js'
import { makeMap } from './map.js'
import { property, drawItem } from './property.js'
import { departments } from './departments.js'
import { notices, caseButton, caseList, gameHint } from './notices.js'
import { games } from '../cases.js'
import { icon, fmt, money, time, pad } from '../ui.js'
import { audio, moving, animate } from '../motion.js'
const $ = (id) => document.getElementById(id)
const modal = $('modal')
const verbs = ['Identify', 'Stamp', 'Dispatch'],
  symbols = ['scan-line', 'stamp', 'send']
const icons = ['files', 'stamp', 'mail', 'route', 'flask-conical', 'clock-arrow-up', 'folders']
const notes = [
  'Welcome to the lost property desk. We have one employee. It’s you.',
  'The glove has been returned. We’ve authorized a fee of $1 per item.',
  'The hand stamp is legally indistinguishable from your signature. Keep it away from payroll.',
  'File 1894 · E. Vale, Platform 2, 16 May 1894. Silver pocket watch. Pending infrastructure.',
  'The office can now identify owners. The labels insist on being alphabetized.',
  'The clerk arrived at nine. The stamp arrived at nine fifteen. Neither accepts responsibility.',
  'Your first return line is running. The post office would appreciate a little warning next time.',
  'Congratulations. We have successfully mechanized the creation of a backlog. The press waits when all four mail slots are full.',
  'A claim slip for every return. A clerk for every pile. A cabinet for every clerk. I see where this is going.',
  'Tomorrow has reported an umbrella missing. It has asked us not to tell today.',
  'The spare socket is full. Switch fittings freely this run. After reform, the workshop starts fresh.',
  'A passenger has mislaid a connection. The train is still here. It’s the eight minutes that have gone.',
  'Research has established that most things are generally where somebody put them.',
  'The archive has returned a century to the wrong millennium. Please arrange collection.',
]
let broken = false,
  notice,
  hold = false,
  lastAt = 0,
  area = 1,
  tree = false,
  tier = 0,
  pick = 0
// A replay is a separate file, so a returning player can try the new opening.
const replay = new URLSearchParams(location.search).has('opening')
const saveKey = m.key + (replay ? '.opening' : '')
let lastSaved,
  superseded = false
const s = load()
function load() {
  try {
    const raw = localStorage.getItem(saveKey)
    lastSaved = raw
    if (raw) {
      try {
        return m.restore(raw)
      } catch {
        localStorage.setItem(saveKey + '.damaged', raw)
        const prior = localStorage.getItem(saveKey + '.backup')
        if (prior) {
          toast('Recovered your last blueprint checkpoint.')
          return m.restore(prior)
        }
        toast('Unreadable career set aside.')
      }
    }
  } catch {
    broken = true
  }
  return m.fresh()
}
// Both the installed app and the old blueprint link can be open at once.
// Never let a background page overwrite a newer career on its way out.
function currentFile() {
  if (superseded) return false
  if (lastSaved === undefined || localStorage.getItem(saveKey) === lastSaved) return true
  superseded = true
  const notice = document.createElement('dialog')
  notice.innerHTML =
    '<h2>Office open elsewhere</h2><p>Another window saved this office. Reload to continue from the latest save.</p><button class="primary wide">Reload office</button>'
  document.body.append(notice)
  notice.addEventListener('cancel', (e) => e.preventDefault())
  notice.querySelector('button').onclick = () => location.reload()
  notice.showModal()
  return false
}
function save() {
  m.inspect(s)
  try {
    if (!currentFile()) return false
    const record = JSON.stringify(s)
    localStorage.setItem(saveKey, record)
    lastSaved = record
    return true
  } catch {
    if (!broken) toast('Storage unavailable. This session may not be saved.')
    broken = true
    return false
  }
}
function checkpoint() {
  try {
    if (!currentFile()) return
    localStorage.setItem(saveKey + '.backup', JSON.stringify(s))
  } catch {}
}
const sound = audio(() => s.sound)
const statuses = () => [
  true,
  s.total >= 1,
  s.stage >= 1,
  s.pending || m.fitted(s, 5) || s.access[5],
  s.auto >= 1,
  s.auto >= 2,
  m.active(s),
  s.backlog,
  m.visible(s, 6),
  s.registry.level === 4,
  m.fitted(s, 1),
  s.n >= m.gate(s, 60),
  m.fitted(s, 4),
  m.fitted(s, 5),
]
function toast(msg) {
  clearTimeout(notice)
  $('toast').textContent = msg
  $('toast').classList.add('on')
  notice = setTimeout(() => $('toast').classList.remove('on'), 3100)
}
function dialog(title, body, tag = 'Municipal office') {
  modal.innerHTML = `<div class="spread"><small>${tag}</small><button data-do="close" class="link" aria-label="Close">${icon('x')}</button></div><h2 id="modal-title">${title}</h2>${body}`
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
const button = (cmd, title, main = false, id = '') =>
  `<button class="${main ? 'primary' : 'sub'} wide spread" data-do="${cmd}" data-id="${id}">${title}${icon('chevron-right', 16)}</button>`
const row = (a, b) => `<div class="planline"><span>${a}</span><b>${b}</b></div>`
function lockedStation(i) {
  const reason =
    i === 3
      ? 'Reach ' + m.gate(s, 60) + ' returns to open the railway.'
      : i === 4
        ? 'Fit the railway and at least two of the first three machines to open the lab.'
        : 'Fit the lab, Index and Mail to open Historical Returns.'
  toast(reason)
}
const map = makeMap(s, $('plan'), focus, file, lockedStation)
const cases = departments(s, {
  save,
  sound,
  dialog,
  toast,
  tick: () => advance(),
  leave: () => {
    render()
    if (m.active(s) && !s.book.region && !map.exploring) map.fly(area, tree, true)
  },
})
const alerts = notices(s, $('notice'), save)
const charterUI = office(s, {
  dialog,
  button,
  row,
  modal,
  save,
  render,
  sound,
  overview() {
    map.fly(-1, false, true)
    const image = $('plan').toDataURL()
    map.fly(area, tree, true)
    return image
  },
  sign(order) {
    checkpoint()
    if (!m.reform(s, order)) return false
    modal.close()
    regionUI.reset()
    hq.reset()
    focus(1, true, true, false, 0)
    save()
    return true
  },
})
const regionUI = district(s, {
  dialog,
  button,
  row,
  modal,
  save,
  sound,
  slip,
  archiveDesk,
  review: charterUI.review,
})
const workshop = engineering(s, { dialog, button, modal, save, sound, render, focus })
const hq = headquarters(s, {
  dialog,
  button,
  modal,
  save,
  sound,
  render,
  slip,
  archiveDesk,
  review: charterUI.review,
})
function changeMotion() {
  document.body.classList.toggle('still', !s.motion)
}
changeMotion()
function advance() {
  const r = m.tick(s)
  if (m.active(s)) $('meters').style.setProperty('--returned', s.part * 100 + '%')
  if (!cases.playing && r.backlog && r.elapsed < 4)
    toast('Margaret · We’ve mechanized the backlog.')
  if (!cases.playing && !alerts.active && !s.book.region && r.found && r.elapsed < 4)
    toast('Unusual property returned · Fee collected')
  if (
    !s.book.region &&
    r.n > 0 &&
    r.elapsed < 4 &&
    !cases.playing &&
    m.visible(s, 6) &&
    !s.registry.visited &&
    s.n - r.n < m.gate(s, 40)
  ) {
    toast('The index has sprouted a new wing · Records')
    if (!tree && !modal.open && !map.busy && area >= 0) focus(6)
  }
  if (r.discovery) {
    sound.chime(880)
    if (s.access[4] || m.fitted(s, 4, 1)) toast('Research complete. The ruling is now in force.')
  }
  return r
}
function focus(i, plans = false, instant = false, pan = false, level, option) {
  if (s.book.region) return render()
  if (!m.active(s)) {
    if (!m.due(s)) return
    if (s.stage % 2 === 0) {
      render()
      return
    }
    i = s.auto
    plans = true
  }
  if (i !== -1 && !m.visible(s, i)) return
  if (i === 6) {
    plans = false
    s.registry.visited = true
  }
  if (i !== area || tree !== plans || level != null) {
    tier =
      level ??
      (i === 4 && s.study
        ? s.study.tier
        : i >= 0 && i < 6 && m.fitted(s, i) && !m.requirement(s, i, 1) && !m.fitted(s, i, 1)
          ? 1
          : 0)
    pick =
      i < 0 || i === 6
        ? 0
        : i === 4 && s.study?.tier === tier
          ? s.study.option
          : Math.max(0, s.fits[i][tier])
  }
  if (option != null) pick = option
  area = i
  tree = plans && i >= 0
  render()
  if (pan) map.focus(area, tree)
  else map.fly(area, tree, instant)
}
function slip(tag, title, copy, main, other = '', estimate = '', disabled = false) {
  $('caption').textContent = tag
  $('heading').textContent = title
  $('copy').textContent = copy
  $('primary').innerHTML = main
  $('primary').disabled = disabled
  $('secondary').hidden = !other
  $('secondary').innerHTML = other
  $('estimate').hidden = !estimate
  $('estimate').innerHTML = estimate
}
let priorWork = [0, 0, 0]
function manual() {
  const { name: project, at, station } = m.project(s)
  const draft = m.due(s)
  const count = m.batch(s),
    odd = m.watch(s)
  const [name, text, owner, address] = draft ? [] : property(s)
  const number = String(s.n + 1).padStart(3, '0')
  $('serial').textContent = draft
    ? 'Drawing ' + pad(s.stage + 1) + ' · Complete'
    : odd
      ? 'Unlisted item'
      : count > 1
        ? 'Batch ' + number + '–' + String(s.n + count).padStart(3, '0')
        : 'Object ' + number
  $('object').hidden = draft
  $('tool').hidden = !draft
  $('sidetrack').hidden = !s.pending
  if (draft) $('tool').innerHTML = drafting(station, s.n)
  else {
    $('object').setAttribute('aria-label', name)
    drawItem($('object'), s)
  }
  const work = m.work(s)
  $('flow').innerHTML = verbs
    .map((verb, i) => {
      const auto = i < s.auto,
        current = !draft && s.step === i
      const state = auto ? 'auto' : current ? 'now' : ''
      const label = auto
        ? 'Auto'
        : draft
          ? 'On file'
          : current
            ? 'You'
            : i < s.step
              ? 'Done'
              : 'Pending'
      if (!s.stage && i === 1) verb = 'Sign'
      if (odd && s.step && i === 1) verb = 'File'
      const target = [12, 35, 75][i]
      const figure = work[i] ? drafting(i, work[i], auto) : icon(symbols[i], 24)
      return `<div class="${state}"><div class="diagram">${figure}</div><b>${verb}</b><span class="code">${label}</span><i style="width:${auto ? 100 : 100 * Math.min(work[i] / target, 1)}%"></i></div>`
    })
    .join('')
  if (moving())
    Array.from($('flow').children).forEach((box, i) => {
      for (const path of box.querySelectorAll('[data-work]')) {
        if (+path.dataset.work > priorWork[i] && i >= s.auto)
          animate(
            path,
            [
              { strokeDasharray: '1', strokeDashoffset: '1' },
              { strokeDasharray: '1', strokeDashoffset: '0' },
            ],
            520,
          )
      }
    })
  priorWork = work
  $('next').textContent = draft ? project + ' · Ready' : project
  $('remaining').textContent = s.n + ' / ' + at + ' returns'
  $('meter').max = at
  $('meter').value = s.n
  $('seal').hidden = draft || odd || s.step !== 2
  $('ram').hidden = $('seal').hidden || s.stage === 0 || s.auto === 2
  $('lever').hidden = draft || s.stage !== 5
  if (draft) return
  if (!$('seal').hidden) {
    $('seal').textContent = !s.stage ? 'Signed' : count > 1 ? 'Approved × ' + count : 'Approved'
    const stamped = s.stage > 0 && s.auto < 2
    if (stamped)
      animate(
        $('ram'),
        [
          { transform: 'translate(-50%,-200%)', opacity: 0 },
          { opacity: 1, offset: 0.18 },
          { transform: 'translate(-50%,0)', offset: 0.45 },
          { transform: 'translate(-50%,-7%)', offset: 0.57 },
          { transform: 'translate(-50%,0)', offset: 0.65 },
          { transform: 'translate(-50%,-190%)', opacity: 0 },
        ],
        620,
        0,
        'ease-in-out',
      )
    animate(
      $('seal'),
      [
        { transform: 'translate(-50%,-50%) rotate(-9deg) scale(1.65)', opacity: 0.1 },
        { transform: 'translate(-50%,-50%) rotate(-9deg) scale(.90)', offset: 0.55 },
        {},
      ],
      stamped ? 360 : 490,
      stamped ? 205 : 0,
    )
    if (stamped)
      for (const piece of $('flow').querySelectorAll('.ram'))
        animate(
          piece,
          [
            { transform: 'translateY(0)' },
            { transform: 'translateY(11px)', offset: 0.43 },
            { transform: 'translateY(11px)', offset: 0.57 },
            { transform: 'translateY(0)' },
          ],
          600,
        )
  }
  let copy =
    s.step === 0
      ? text
      : s.step === 1
        ? s.auto
          ? text + ' Matched to ' + owner + '.'
          : owner +
            ' filed a matching claim. ' +
            (s.stage ? 'Stamp' : 'Sign') +
            ' the form to authorize the return.'
        : 'Send to ' + owner + ' at ' + address + '.'
  let action = ['Identify owner', s.stage ? 'Press hand stamp' : 'Sign claim', 'Dispatch parcel'][
    s.step
  ]
  if (count > 1) {
    copy = s.step === 2 && s.auto < 2 ? 'All three claims approved. Send the stack together.' : text
    action =
      s.step === 1 ? 'Stamp 3 claims' : s.stage === 5 ? 'Pull lever · Send 5' : 'Dispatch 3 parcels'
  }
  if (odd && s.step) {
    copy = 'E. Vale · Platform 2 · 16 May 1894. The address is correct. The year is out of range.'
    action = 'File under pending infrastructure'
  }
  slip(
    odd && s.step
      ? 'Return refused · date out of range'
      : ['Intake · found property', 'Claimant identified', 'Approved for dispatch'][s.step],
    name,
    copy,
    icon(odd && s.step ? 'files' : symbols[s.step]) + action,
  )
  $('goal').innerHTML =
    icon('mail', 16) +
    (s.pending
      ? 'File 1894 · Pending infrastructure'
      : s.n === 1
        ? 'Margaret · $1 per return'
        : 'Correspondence') +
    ' · $' +
    s.cash
}
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumSignificantDigits: 3 })
function updateMeters() {
  const r = m.rates(s)
  const short = s.post || r.output >= 1000 || r.output * r.fee >= 1000
  const display = short ? compact.format : fmt
  $('number').textContent = display(s.n)
  $('funds').textContent = '$' + display(Math.floor(s.cash))
  $('speed').parentNode.firstChild.nodeValue = short ? 'Per min' : 'Returns'
  $('income').parentNode.firstChild.nodeValue = short ? 'Fees/min' : 'Fees'
  $('speed').textContent = display(r.output) + (short ? '' : '/min')
  $('income').textContent = '$' + display(r.output * r.fee) + (short ? '' : '/min')
  $('office').textContent = replay
    ? 'Opening replay'
    : s.book.region
      ? 'Superintendent · ' + (s.career + 1)
      : s.career
        ? 'Municipal Office · ' + (s.career + 1)
        : 'Municipal Office'
}
function nav() {
  lineStatus()
  const ids = [-1, ...m.rooms.map((_, i) => i).filter((i) => m.visible(s, i))]
  const key = ids.join() + '_' + area
  if ($('places').dataset.state !== key) {
    $('places').dataset.state = key
    $('places').innerHTML = ids
      .map(
        (i) =>
          `<button data-do="goto" data-id="${i}" ${i === area ? 'aria-current="location"' : ''}>${icon(i === -1 ? 'map' : icons[i], 17)}${i === -1 ? 'Plan' : m.short[i]}</button>`,
      )
      .join('')
  }
  $('goal').innerHTML = icon('arrow-up-right', 17) + m.priority(s).title
  // Keep the full-tree button mounted across production ticks.
  const plateState = [area, tree, tier, pick].join()
  if ($('plate').dataset.state === plateState) return
  $('plate').dataset.state = plateState
  $('plate').innerHTML =
    area < 0
      ? 'M–01 · Plan'
      : tree
        ? `<b>${pad(area + 1)}–B</b> ${m.short[area]} plans<button data-do="expanded" data-id="${area * 20 + 2 * tier + pick}">All 10 tiers ${icon('chevron-right', 14)}</button>`
        : `<b>${pad(area + 1)}</b> ${m.short[area]}`
}

// Keep the four targets mounted so status changes never steal a tap or keyboard focus.
const rows = m.trees[0].map((_, index) => {
  const row = document.createElement('div')
  row.setAttribute('role', 'group')
  row.setAttribute('aria-labelledby', 'tier-' + index)
  row.innerHTML = `<div id="tier-${index}" class="junction"></div>
   <button data-do="choose" data-id="${index * 2}"></button>
   <span aria-hidden="true">or</span>
   <button data-do="choose" data-id="${index * 2 + 1}"></button>`
  $('nodes').append(row)
  return { row, label: row.firstElementChild, chips: [...row.querySelectorAll('button')] }
})
function fittings(id) {
  rows.forEach(({ row, label, chips }, index) => {
    const installed = s.fits[id][index]
    const study = id === 4 && s.study?.tier === index ? s.study : null
    const rule = m.requirement(s, id, index)
    const cost = m.cashFor(id, index, s)
    const state =
      installed >= 0
        ? 'fitted'
        : study
          ? 'studying'
          : rule
            ? 'locked'
            : s.cash >= cost
              ? 'ready'
              : 'saving'
    row.dataset.state = state
    const status =
      installed >= 0
        ? 'Switch freely'
        : study
          ? 'Studying'
          : rule
            ? icon('lock', 12) + (index && !m.fitted(s, id) ? 'Fit tier 1 first' : rule)
            : (cost ? money(cost) : 'Free') + (s.cash >= cost ? ' · Ready' : '')
    const tag = `<b>Tier ${index + 1}</b>${status}`
    if (label.innerHTML !== tag) label.innerHTML = tag
    chips.forEach((chip, k) => {
      const [name, effect] = m.trees[id][index][k]
      const active = installed === k
      const studying = study?.option === k
      chip.classList.toggle('owned', active)
      chip.setAttribute('aria-pressed', String(tier === index && pick === k))
      chip.setAttribute(
        'aria-label',
        [name, effect, active ? 'Installed' : studying ? 'Studying' : rule]
          .filter(Boolean)
          .join(', '),
      )
      const html = `<strong>${active ? '✓ ' : ''}${name}</strong><span>${studying ? 'Studying…' : effect}</span>`
      if (chip.innerHTML !== html) chip.innerHTML = html
    })
  })
}
function branch() {
  const id = area,
    options = m.trees[id][tier],
    choice = s.fits[id][tier],
    current = choice === pick
  const estimate = m.quote(s, id, tier, pick)
  const { cost, rule, now, next } = estimate
  fittings(id)
  const [title, , desc] = options[pick]
  const studying = s.study && id === 4 && s.study.tier === tier && s.study.option === pick
  const label = studying
    ? 'Studying · ' + time(Math.ceil(s.study.left))
    : current
      ? 'Installed'
      : rule
        ? id === 4 && s.study
          ? 'Research in progress'
          : 'Locked' + (cost ? ' · ' + money(cost) : '')
        : estimate.owned
          ? 'Switch · Free'
          : (id === 4 ? 'Study' : cost ? 'Install' : 'Authorize') + (cost ? ' · $' + cost : '')
  const cashWait = cost > s.cash ? Math.ceil(((cost - s.cash) / now.income) * 60) : 0
  const sub =
    rule ||
    (!current && cashWait
      ? 'Ready in ' + time(cashWait)
      : current
        ? 'Installed'
        : estimate.owned
          ? 'Free switch'
          : id === 4
            ? time(Math.ceil(m.studyTime(s, tier))) + ' study'
            : 'Choose one fitting')
  const delta = `<span>${fmt(now.speed)} → <b>${fmt(next.speed)}/min</b></span><span>$${fmt(now.income)} → <b>$${fmt(next.income)}/min</b></span>`
  const active = s.fits[id].flatMap((option, i) => (option < 0 ? [] : [m.trees[id][i][option][0]]))
  const summary = current
    ? active.length === 2
      ? `<b>${active.join(' + ')}</b>`
      : `Tier 2 adds to ${active[0]}.`
    : tier && !m.fitted(s, id)
      ? 'Either tier 1 fitting leads to both options.'
      : delta
  const extra =
    id === 3
      ? ' ' + fmt(next.speed * next.link) + ' connections/min.'
      : id === 1 && pick === 0 && tier === 0 && next.tight === 2
        ? ' Mail can send ' + next.caps[2] + '/min.'
        : ''
  slip(
    'Tier ' + (tier + 1) + ' · ' + (tier && !m.fitted(s, id) ? 'Fit tier 1 first' : sub),
    title,
    current
      ? id === 1 && pick === 0 && !tier && next.tight === 2
        ? 'Mail can’t keep up. Add a second chute or switch to the scanner for free.'
        : desc
      : desc + extra + (tier ? '' : gameHint(s, id)),
    label,
    'Back',
    summary,
    !estimate.ok,
  )
  $('caption').insertAdjacentHTML('beforeend', operational('', 'Resets at reform'))
}
function detail() {
  const r = m.rates(s),
    p = m.priority(s)
  if (area === 6) {
    const a = s.registry,
      [name] = nextStudy(a),
      { files: need, cash } = invoice(a)
    const progress = a.files + '/' + capacity(a) + ' records · ' + filing(a) + '/min'
    const title = a.level === 4 ? 'Tomorrow’s post' : name
    const msg =
      a.files >= need
        ? (ready(s) ? 'Ready · Spend ' : 'Study costs ') +
          need +
          ' records' +
          (cash ? ' + $' + cash : '') +
          '.'
        : capacity(a) < need
          ? 'Expand the cabinet to hold ' + need + ' records.'
          : need - a.files + ' more records needed.'
    slip(
      progress,
      title,
      msg +
        ' ' +
        fmt(a.slips, 0) +
        ' slips waiting. ' +
        (a.level
          ? methods[a.method][0] + ' in effect.'
          : 'Each return leaves a slip for your clerk.'),
      'Open records',
      a.level ? 'Line settings' : 'Rates',
    )
    return
  }
  if (area === -1) {
    slip(
      'Municipal works · ' + s.n + ' returned',
      'One connected office',
      'Drag to pan. Pinch to zoom. Tap a station.',
      icon('arrow-up-right', 18) + p.title,
      'Rates',
    )
    return
  }
  if (tree) {
    branch()
    return
  }
  const open = m.fitted(s, area),
    reason = m.requirement(s, area, 0)
  const task = area === 3 && m.train(s)
  const next = open && !m.fitted(s, area, 1) && !m.requirement(s, area, 1)
  const name = m.rooms[area]
  let desc = [
    'Matching tags identify up to ' + r.caps[0] + ' owners a minute. Each match goes to the press.',
    'The press stamps ' +
      r.caps[1] +
      ' claims a minute. You can file one more by hand at any time.',
    'The chute sends ' +
      r.caps[2] +
      ' parcels a minute. ' +
      (r.tight === 2 ? 'This is the slowest step.' : 'The office keeps working while you’re away.'),
    open
      ? fmt(Math.floor(s.links)) +
        ' connections made. ' +
        (task
          ? 'Certify three departures for 25% more returns.'
          : 'All three departures certified.')
      : 'A passenger wants her lost eight minutes back. Choose how to run the trains.',
    open
      ? 'Research changes the whole Bureau. Switch between proven rulings freely.'
      : 'Accounting has found a research grant inside an unclaimed umbrella.',
    open
      ? 'Recover a lost century. Reform the Bureau after ' + m.target(s) + ' returns.'
      : 'The missing century can be retrieved with the index, mail and research teams.',
  ][area]
  if (area === 1 && m.rush(s))
    desc =
      'The second shift feeds 8 claims a minute. Mail can send 6. At ' +
      m.gate(s, 30) +
      ' returns, choose speed or higher fees.'
  if (area === 2 && s.queue > 0) desc = queueNote()
  const plans =
    area === 2 && !m.fitted(s, 1)
      ? 'Back to press'
      : reason
        ? 'View plans'
        : next
          ? 'View tier 2'
          : open
            ? 'View fittings'
            : 'Open plans'
  if (area === 1 && m.assistSize(s) > 1)
    desc = 'Hand delivery now sends ' + m.assistSize(s) + ' items at once.'
  if (area === 4 && s.study)
    desc =
      'Research in progress · ' +
      time(Math.ceil(s.study.left)) +
      ' remaining. Work continues while you’re away.'
  const reform = area === 5 && m.reformable(s)
  slip(
    area < 3
      ? (r.tight === area ? 'Sets the pace' : 'In service') +
          ' · ' +
          r.caps[area] +
          '/min before bonuses'
      : open
        ? 'In service'
        : reason || 'Proposed',
    name,
    desc,
    task
      ? 'Check timetable'
      : reform
        ? 'Review reform'
        : area === 1 && !open && s.n < m.gate(s, 30)
          ? m.assistSize(s) > 1
            ? 'Send ' + m.assistSize(s) + ' & follow'
            : 'Stamp & follow'
          : plans,
    task || reform
      ? plans
      : area === 1
        ? !open && s.n < m.gate(s, 30)
          ? 'Plans'
          : m.assistSize(s) > 1
            ? 'Send ' + m.assistSize(s) + ' & follow'
            : 'Stamp & follow'
        : area === 2 && !m.fitted(s, 1)
          ? 'View plans'
          : 'Rates',
  )
}
function render() {
  m.inspect(s)
  updateMeters()
  const auto = m.active(s),
    due = m.due(s)
  $('works').classList.toggle('line', auto)
  $('works').classList.toggle('fittings', auto && tree && !s.book.region)
  const mapped = auto || (due && s.stage % 2 === 1)
  $('manual').hidden = mapped
  $('sheet').hidden = !mapped
  $('meters').hidden = !auto
  $('places').hidden = !auto
  $('zoom').hidden = !auto
  $('footer').hidden = due || (!auto && !s.n)
  caseButton(s, $('cases'))
  alerts.refresh()
  $('career').hidden = !auto
  $('career').classList.toggle('new', s.book.found.length > s.book.display.length)
  $('works').classList.toggle('regional', !!s.book.region)
  $('works').classList.toggle('director', !!s.post)
  $('district').hidden = !s.book.region
  $('plan').hidden = !!s.book.region
  if (s.post) return hq.paint()
  if (s.book.region) return regionUI.paint()
  if (!auto) {
    if (!due) {
      manual()
      return
    }
    if (!mapped) manual()
    const { cost, name: project, title, copy } = m.project(s)
    $('plate').innerHTML = '<b>' + pad(s.auto + 1) + '–A</b> First fitting'
    slip('Margaret · Accounting · $' + s.cash + ' available', title, copy, project + ' · $' + cost)
    if (!mapped) return
  } else {
    nav()
    detail()
  }
  map.draw()
}
let stampAt = 0
function stamp() {
  if (performance.now() < stampAt || map.moving) return
  stampAt = performance.now() + 1100
  if (!m.assist(s)) return
  sound.knock('ink')
  render()
  map.send(true)
  save()
}
// The same dispatch is available by button, tap, or a deliberate downstroke.
const lever = $('lever')
let pull = null
lever.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary || e.button !== 0 || hold) return
  lever.setPointerCapture(e.pointerId)
  lever.getAnimations().forEach((a) => a.cancel())
  pull = { id: e.pointerId, y: e.clientY, n: s.n }
})
lever.addEventListener('pointermove', (e) => {
  if (e.pointerId !== pull?.id) return
  const travel = Math.min(1, Math.max(0, (e.clientY - pull.y) / 65))
  lever.style.transform = 'rotate(' + (-55 + travel * 104) + 'deg)'
})
lever.addEventListener('click', (e) => e.stopPropagation())
function releaseLever(e) {
  if (e.pointerId !== pull?.id) return
  const distance = e.clientY - pull.y
  const released = e.type === 'pointerup' && pull.n === s.n && s.stage === 5 && !m.due(s)
  pull = null
  lever.style.transform = ''
  if (released && (Math.abs(distance) < 8 || distance >= 24)) doAction('object')
}
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
  lever.addEventListener(event, releaseLever)
function file() {
  if (hold) return
  if (!m.due(s)) {
    const old = s.n,
      pending = s.pending,
      stamps = m.work(s)[1],
      shot = s.stage === 5
    if (s.step === 1 && s.stage && !m.watch(s)) sound.knock('ink', 210)
    else sound.knock(s.step === 2 ? 'wood' : 'paper')
    m.manual(s)
    if (s.n !== old) {
      sound.chime(587, 110)
      if (shot) sound.chime(880, 180)
      $('earned').textContent = '+$' + (s.n - old)
      animate(
        $('earned'),
        [
          { opacity: 0, transform: 'translateY(8px)' },
          { opacity: 1, transform: 'translateY(-3px)', offset: 0.24 },
          { opacity: 1, transform: 'none', offset: 0.78 },
          { opacity: 0 },
        ],
        1250,
      )
    }
    if (m.due(s)) {
      focus(s.auto, true, true)
      sound.chime(784, 240)
    } else {
      render()
      if (!pending && s.pending) toast('1894 · Filed under pending infrastructure')
      if (stamps < 10 && m.work(s)[1] >= 10) toast('10 stamps · Mechanical linkage drawn')
      if (shot)
        animate(
          $('lever'),
          [
            { transform: 'rotate(-55deg)' },
            { transform: 'rotate(49deg)', offset: 0.36 },
            { transform: 'rotate(-62deg)', offset: 0.78 },
            { transform: 'rotate(-55deg)' },
          ],
          680,
        )
      if (old !== s.n)
        animate(
          $('object'),
          [
            { opacity: 0.15, transform: 'translateX(-16%)' },
            { opacity: 1, transform: 'translateX(1.8%)', offset: 0.7 },
            {},
          ],
          420,
        )
    }
    save()
    return
  }
  checkpoint()
  const { station: id, name } = m.project(s)
  const mapped = s.stage % 2 === 1
  if (!m.install(s)) return
  sound.knock('metal')
  sound.chime(784, 210)
  hold = true
  $('primary').disabled = true
  if (mapped) map.install(id)
  else
    animate(
      $('tool'),
      [
        { transform: 'translateY(-14px)' },
        { transform: 'translateY(6px)', offset: 0.46 },
        { transform: 'translateY(-3px)', offset: 0.7 },
        {},
      ],
      740,
    )
  save()
  setTimeout(
    () => {
      hold = false
      if (m.active(s)) {
        focus(1, false)
        dialog(
          'Your first return line',
          '<p>Four returns a minute. A second shift joins after four more returns. Watch the mail chute. Work continues for up to 12 hours away.</p><p>At ' +
            m.gate(s, 30) +
            ' returns, choose a new press fitting. Then fit Mail to unlock your first two games. Check Cases for the steps.</p><p>The gold Charter tab marks a Museum find. Display it to give every future office a head start.</p>' +
            button('close', 'See the line', true),
          'Margaret · Accounting',
        )
      } else {
        render()
        toast(name + ' installed.')
      }
    },
    moving() ? 900 : 0,
  )
}
function action(other) {
  if (!m.active(s)) {
    file()
    return
  }
  if (area === 6) return other ? (s.registry.level ? lineSettings() : rates()) : archiveDesk()
  if (area === -1) return other ? rates() : priority()
  if (tree) {
    if (other) return focus(area)
    const opensGames = !tier && gameHint(s, area)
    if (!m.fit(s, area, tier, pick)) return
    sound.knock('metal')
    sound.chime(659, 130)
    sound.chime(880, 270)
    const study = s.study && area === 4
    if (!study) map.install(area)
    save()
    render()
    const tip = study ? 'Study underway.' : m.trees[area][tier][pick][0] + ' installed.'
    if (area === 5 && s.pending) {
      s.pending = false
      save()
      dialog(
        'Delivered on time',
        '<p>16 May 1894 · Platform 2</p><p>E. Vale has collected the silver watch. She apologizes for coming early. According to her watch, you haven’t opened yet.</p>' +
          button('close', 'File receipt', true),
        'Historical returns',
      )
    } else if (study || !opensGames) toast(tip)
    return
  }
  const train = area === 3 && m.train(s),
    reform = area === 5 && m.reformable(s)
  if (train || reform) return other ? focus(area, true) : train ? trainDialog() : retirement()
  if (area === 1 && (s.n < m.gate(s, 30) && !m.fitted(s, 1) ? !other : other)) return stamp()
  if (area === 2 && !m.fitted(s, 1)) return other ? focus(2, true) : focus(1)
  if (other && area !== 1) return rates()
  focus(area, true)
}
function priority() {
  const p = m.priority(s)
  if (p.action === 'records') {
    if (area === 6) archiveDesk()
    else focus(6)
    return
  }
  if (p.action === 'queue') {
    focus(2)
    toast('Margaret · We’ve mechanized the backlog.')
    return
  }
  if (p.action === 'train') return trainDialog()
  if (p.action === 'reform') return retirement()
  focus(p.id, !p.action, false, false, p.tier ?? 0)
}
function queueNote() {
  const r = m.rates(s)
  if (r.blocked) return 'All four mail slots are full. The press pauses between dispatches.'
  if (r.draining)
    return 'The chute is clearing the backlog at ' + fmt(r.dispatch - r.input) + '/min.'
  if (r.input > r.dispatch)
    return 'The press fills ' + fmt(r.input - r.dispatch) + ' extra mail slots a minute.'
  return s.queue
    ? 'The line is balanced. Raise dispatch to clear waiting mail.'
    : 'The outbox is clear.'
}
function lineStatus() {
  const a = s.registry,
    r = m.rates(s),
    el = $('lineStatus')
  el.hidden = tree || !m.active(s)
  if (el.hidden) return
  const mail = (s.queue >= 0.01 || m.rush(s)) && area !== 6
  el.classList.toggle('warning', mail && r.blocked)
  const status = mail
    ? 'Mail ' +
      Math.floor(s.queue + 1e-6) +
      '/' +
      m.tray +
      ' · ' +
      (r.blocked ? 'Waiting' : r.draining ? 'Clearing' : 'Outbox')
    : m.visible(s, 6)
      ? 'Records ' +
        a.files +
        '/' +
        capacity(a) +
        ' · ' +
        (ready(s) ? 'Ready' : a.files === capacity(a) ? 'Full' : 'Filing')
      : 'Line · ' + fmt(r.output) + '/min'
  const title = area === -1 ? 'M–01 · PLAN' : pad(area + 1) + ' · ' + m.short[area].toUpperCase()
  const html = '<b>' + title + '</b><small>' + status + '</small>'
  if (el.innerHTML !== html) el.innerHTML = html
}
function queueDialog() {
  const r = m.rates(s)
  dialog(
    'Mail outbox',
    (s.backlog
      ? '<p class="note">Margaret · Congratulations. We have successfully mechanized the creation of a backlog.</p>'
      : '') +
      row('Waiting', Math.floor(s.queue + 1e-6) + ' of ' + m.tray) +
      row('Press capacity', fmt(r.input) + '/min') +
      row('Mail capacity', fmt(r.dispatch) + '/min') +
      '<p>' +
      queueNote() +
      ' Only dispatched mail earns fees.</p>' +
      (!m.fitted(s, 1)
        ? '<p>At ' +
          m.gate(s, 30) +
          ' returns, the scanner can slow intake and triple the base fee. Twin feed keeps both shifts and opens the way to a second chute.</p>'
        : button('branch', 'Mail plans', true, 2)) +
      button('branch', 'Compare press fittings', !m.fitted(s, 1), 1) +
      button('close', 'Back to work'),
    'Line inspection',
  )
}
const runningDialog = () => modal.open && !!$('filingDesk')
function archiveDesk() {
  s.registry.visited = true
  const a = s.registry
  const [name, , copy] = nextStudy(a),
    { files: need, cash } = invoice(a),
    bill = need + ' records' + (cash ? ' + $' + cash : '')
  const report = reports[a.forecast % reports.length]
  const costs = (kind, label, cost) =>
    cost == null ? '' : button(kind, label + '<small>$' + cost + '</small>')
  dialog(
    'Records Department',
    operational('Records and studies reset at reform.') +
      `<section id="filingDesk">
 <div class="filecount"><b id="stored"></b><span id="clerks"></span></div>
 <progress id="filebar" aria-label="Records filed" max="${capacity(a)}"></progress>
 <div class="spread fine"><span id="inbox"></span><span id="eta"></span></div>
 <article><small>${a.level === 4 ? 'Advance report ' + pad(a.forecast + 1) : 'Study ' + (a.level + 1) + ' / 4'} · ${need ? bill : 'First report included'}</small>
 <h3>${a.level === 4 ? report[0] : name}</h3><p>${a.level === 4 ? report[1] : copy}</p>
 ${a.level === 4 ? button('report', 'Return ' + m.reportSize(s) + ' early', true, 0) + button('report', 'Collect $' + fmt(m.rates(s).fee * 80, 2) + ' in advance', false, 1) : button('study', 'Research · ' + bill, true, a.level)}
 </article>
 <div class="spread fine"><b id="budget"></b><span>${a.staff} clerk${a.staff === 1 ? '' : 's'} · ${fmt(a.found)} unusual finds</span></div>
 ${costs('shelf', 'Expand to ' + drawers[a.shelf + 1] * a.space + ' records', price(a, 'shelf'))}
 ${costs('staff', 'Hire a clerk', price(a, 'staff'))}
 ${a.level ? button('methods', 'Line · ' + methods[a.method][0]) : '<p class="fine">Every return leaves a slip. Clerks file them even while you’re away. Research spends filed records.</p>'}
 </section>` +
      button('close', 'Back to blueprint'),
    'Office 07 · Filing and research',
  )
  updateRegistry()
}
function updateRegistry() {
  const a = s.registry
  const { files: need, cash } = invoice(a)
  $('stored').textContent = a.files + ' / ' + capacity(a) + ' filed'
  $('filebar').value = a.files
  $('clerks').textContent = filing(a) + '/min'
  $('inbox').textContent = fmt(a.slips, 0) + ' slips waiting'
  $('budget').textContent = money(s.cash) + ' available'
  $('eta').textContent =
    a.files >= need
      ? ready(s)
        ? 'Ready'
        : 'Need $' + cash
      : capacity(a) < need
        ? 'Expand storage'
        : !a.slips
          ? 'Awaiting slips'
          : time(Math.ceil(((need - a.files - a.phase) * 60) / filing(a))) + ' filing time'
  for (const el of $('filingDesk').querySelectorAll('button')) {
    const kind = el.dataset.do
    el.disabled =
      kind === 'shelf'
        ? s.cash < price(a, 'shelf')
        : kind === 'staff'
          ? s.cash < price(a, 'staff')
          : kind === 'methods'
            ? false
            : !ready(s)
  }
}
function lineSettings(id = s.registry.method) {
  const a = s.registry,
    [name, cost, desc] = methods[id],
    r = m.rates(s, id)
  const owned = a.permits & (1 << id)
  const choices = methods
    .map(
      ([label], i) =>
        `<button data-do="previewMethod" data-id="${i}" aria-pressed="${i === id}">${label}${a.method === i ? ' ✓' : ''}</button>`,
    )
    .join('')
  dialog(
    'Line settings',
    operational('Line settings reset at reform.') +
      `<div id="methods">${choices}</div><p>${id === 4 ? (s.book.laws.includes(20) ? 'Already active with all settings.' : s.book.region ? (s.post ? '15% more returns and eight more offline hours. Fees fall 15%.' : 'Double depot capacity and gain eight offline hours. Fees fall 15%.') : desc) : desc}</p>` +
      row('Steady returns', fmt(r.speed) + '/min') +
      row('Base fees', '$' + fmt(r.income, 2) + '/min') +
      row('Filing speed', filing({ ...a, method: id }) + '/min') +
      '<p class="fine">Switch funded settings freely this run. <span id="methodFunds">' +
      money(s.cash) +
      '</span> available.</p>' +
      (a.method === id
        ? ''
        : button('method', owned ? 'Use ' + name : 'Fund · $' + cost, true, id)) +
      button('registry', 'Records Department'),
    'Whole office · ' + methods[a.method][0],
  )
  const fund = modal.querySelector('[data-do="method"]')
  if (fund && !owned) fund.disabled = s.cash < cost
}
function rates() {
  const r = m.rates(s)
  dialog(
    'Return line',
    `<p>${methods[s.registry.method][0]} · ${queueNote()}</p><p>The slowest stage sets the base rate. All office bonuses apply after that.</p>${r.caps.map((n, i) => row(m.short[i] + (i === r.tight ? ' · limiting' : ' '), n + '/min')).join('')}${row('Office rate', fmt(r.speed) + '/min')}${row('Fee per item', '$' + fmt(r.fee, 2))}${row('Offline limit', m.limit(s) / 3600 + 'h')}${row('Solved cases', m.wins(s))}${row('Lifetime returns', fmt(s.total))}` +
      (m.visible(s, 6) ? button('goto', 'Records Department', false, 6) : '') +
      button('goto', 'Visit ' + m.rooms[r.tight], true, r.tight),
    'Operations',
  )
}
function plans() {
  const p = m.priority(s)
  const ready = m.rooms
    .map((name, i) => {
      if (!m.visible(s, i)) return ''
      if (i === 6)
        return button(
          'goto',
          'Records <small>' + s.registry.files + ' / ' + capacity(s.registry) + ' filed</small>',
          false,
          6,
        )
      const next = m.fitted(s, i) ? 1 : 0
      const owned = m.fitted(s, i, next)
      const rule = m.requirement(s, i, next)
      const cost = m.cashFor(i, next, s)
      const status = owned
        ? 'Switch freely'
        : rule || (!cost ? 'Ready' : money(cost) + (s.cash >= cost ? ' · Ready' : ''))
      const count = s.fits[i].filter((option) => option >= 0).length
      return button(
        'branch',
        `<span class="case-title">${name}<small>${count}/2 fitted locally · ${status}</small></span>`,
        false,
        i,
      )
    })
    .join('')
  dialog(
    'Plans',
    button('goal', 'Next · ' + p.title, true) +
      operational('Tiers 1–2 reset at reform', 'Fittings') +
      ready +
      permanent('Tiers 3–10 are permanent', 'Patents') +
      button('engineering', 'Machine blueprints · 10 tiers') +
      button('roadmap', 'Promotion map') +
      button('career', 'Charter and Museum') +
      button('rates', 'Compare station rates'),
    'Blueprint directory',
  )
}
const clock = (n) => pad(Math.floor(n / 60) % 24) + ':' + pad(n % 60)
function trainDialog(feedback = '') {
  const tr = m.train(s)
  if (!tr)
    return dialog(
      'Timetable certified',
      '<p class="note">All three trains connect. Your entire office now returns 25% more items.</p>' +
        button('branch', 'Railway plans', true, 3),
      'Railway office',
    )
  dialog(
    tr.place,
    `<p>Fill as many seats as possible without missing the connection. The doors close at <b>${clock(tr.leave)}</b>.</p>${row('Ready to depart', clock(tr.start))}${row('Travel', tr.travel + ' min')}${row('Change platforms', tr.transfer + ' min')}<p class="note">${feedback || 'Passengers must reach the platform by closing time.'}</p>` +
      button('train', 'Leave now · ' + tr.aboard + ' seats', false, 0) +
      button('train', 'Wait ' + tr.wait + ' min · 6 seats', false, 1),
    'Railway · ' + (s.trains.length + 1) + '/3',
  )
}
function retirement() {
  charterUI.review()
}
function directory() {
  const n = games.filter((_, i) => m.department(s, i)).length
  dialog(
    'Case files',
    '<p class="fine">First wins pay ' +
      Math.round(m.caseSeconds(s)) +
      ' seconds of returns and a permanent +0.5% of base speed.</p>' +
      caseList(s, button),
    n + ' / ' + games.length + ' games open',
  )
  caseButton(s, $('cases'))
}
function settings() {
  const status = broken
    ? 'Browser storage unavailable.'
    : replay
      ? 'This replay has its own save. Your career is safe.'
      : 'Your career saves automatically on this device.'
  dialog(
    'Settings',
    button('caseLimit', '5 wins per game per hour · ' + (s.caseLimit ? 'On' : 'Off')) +
      button('sound', 'Sound · ' + (s.sound ? 'On' : 'Off')) +
      button('motion', 'Motion · ' + (moving() ? 'On' : 'Off')) +
      button('notes', 'Correspondence') +
      (m.active(s)
        ? button('career', 'Charter and Museum') +
          button(
            'rates',
            s.post ? scopes[s.post.id] : s.book.region ? 'Regional routes' : 'Return line',
          )
        : '') +
      '<p class="fine">' +
      status +
      '</p>' +
      button('switch', replay ? 'Return to my office' : 'Replay the opening separately') +
      button('reset', replay ? 'Restart opening replay' : 'Restart career') +
      button('close', 'Back to work', true) +
      '<p class="fine">Bureau of Lost &amp; Found · v' +
      release +
      '</p>',
    'Municipal works',
  )
}
function doAction(cmd, id) {
  if (hold || (cases.playing && cmd !== 'close')) return
  advance()
  if (cmd === 'notice') {
    if (!alerts.active) return
    cmd = alerts.active.cmd
    id = alerts.active.id
  }
  alerts.visit(cmd, id)
  if (cmd !== 'primary' && s.sound) sound.chime(390)
  if (charterUI.act(cmd, id)) return
  if (workshop.act(cmd, id)) return
  if (s.post && hq.act(cmd, id)) {
    save()
    return
  }
  if (!s.post && regionUI.act(cmd, id)) {
    updateMeters()
    save()
    return
  }
  if (['goto', 'goal', 'branch', 'game'].includes(cmd)) modal.close()
  switch (cmd) {
    case 'object':
      if (!m.active(s) && !m.due(s)) file()
      break
    case 'status':
      if (area === 6) archiveDesk()
      else if (s.queue >= 0.01 || m.rush(s)) queueDialog()
      else if (m.visible(s, 6)) focus(6)
      else rates()
      break
    case 'registry':
      archiveDesk()
      break
    case 'methods':
      lineSettings()
      break
    case 'previewMethod':
      lineSettings(id)
      break
    case 'shelf':
    case 'staff':
    case 'study':
    case 'method':
    case 'report': {
      if (!m.recordsAction(s, cmd, id)) break
      sound.knock('metal')
      sound.chime(780, 170)
      save()
      render()
      if (cmd === 'report') {
        dialog(
          'Receipt dated yesterday',
          '<p>' +
            (id === 0
              ? m.reportSize(s) + ' matching claims have been returned early.'
              : 'The advance fee has been deposited. Accounts has already spent it tomorrow.') +
            '</p>' +
            button('registry', 'Back to records', true),
          'Advance notice',
        )
      } else if (cmd === 'method') {
        modal.close()
        focus(1)
        if (!s.book.region) map.install(1)
        toast(methods[id][0] + ' · Line updated')
      } else if (cmd === 'study' && id === 0) lineSettings()
      else archiveDesk()
      break
    }
    case 'primary':
      action(false)
      break
    case 'secondary':
      action(true)
      break
    case 'close':
      modal.close()
      break
    case 'fit':
      map.scale(0)
      break
    case 'in':
      map.scale(1.4)
      break
    case 'out':
      map.scale(1 / 1.4)
      break
    case 'goto':
      focus(id)
      break
    case 'goal':
      if (m.active(s)) priority()
      else doAction('notes')
      break
    case 'branch':
      focus(id, true)
      break
    case 'choose':
      if (!tree || !m.active(s) || area < 0 || area >= 6) return
      tier = Math.floor(id / 2)
      pick = id % 2
      $('copy').scrollTop = 0
      render()
      break
    case 'plans':
      plans()
      break
    case 'rates':
      rates()
      break
    case 'settings':
      settings()
      break
    case 'notes':
      dialog(
        'Correspondence',
        notes
          .filter((_, i) => statuses()[i])
          .reverse()
          .map(
            (text) =>
              '<p class="note">' +
              (text === notes[3] && !s.pending
                ? 'File 1894 · Silver watch collected by E. Vale at Platform 2. Receipt dated 16 May 1894.'
                : text) +
              '</p>',
          )
          .join('') + button('close', 'Back to work'),
        'Margaret · Accounting',
      )
      break
    case 'cases':
      directory()
      break
    case 'game':
      cases.action('game-' + id)
      break
    case 'train': {
      const tr = m.train(s)
      if (!tr) break
      if (m.certify(s, Boolean(id))) {
        sound.chime(740)
        render()
        trainDialog('Connection made. Check the next departure.')
      } else
        trainDialog(
          'You would reach the platform at ' +
            clock((id ? tr.full : tr.early).ready) +
            '. ' +
            (id ? 'That’s too late.' : 'There’s time to fill the train.'),
        )
      break
    }
    case 'caseLimit':
      s.caseLimit = !s.caseLimit
      settings()
      break
    case 'sound':
      s.sound = !s.sound
      if (!s.sound) sound.mute()
      settings()
      break
    case 'motion':
      s.motion = !s.motion
      changeMotion()
      settings()
      break
    case 'switch':
      save()
      if (!broken) location.assign(location.pathname + (replay ? '' : '?opening'))
      return
    case 'reset':
      dialog(
        replay ? 'Restart this replay?' : 'Restart this career?',
        (replay
          ? '<p>This clears only your opening replay.</p>'
          : '<p>This clears your career, Seals, Museum and case progress on this device. Your opening replay stays separate.</p>') +
          button('confirm', replay ? 'Restart replay' : 'Clear career and restart', false) +
          button('close', 'Cancel', true),
      )
      break
    case 'confirm':
      checkpoint()
      Object.keys(s).forEach((k) => delete s[k])
      Object.assign(s, m.fresh())
      changeMotion()
      save()
      location.reload()
      return
  }
  save()
}
document.addEventListener('click', (e) => {
  const node = e.target.closest('[data-a],[data-do]')
  if (!node) return
  if (node.dataset.a) cases.action(node.dataset.a)
  else doAction(node.dataset.do, Number(node.dataset.id))
})
function wake() {
  const r = advance()
  if (!cases.playing) {
    if (m.active(s) && map.exploring) render()
    else if (m.active(s) || m.due(s)) focus(m.due(s) ? s.auto : area, m.due(s) || tree, true)
    else render()
    if (r.elapsed >= 60 && m.active(s) && !modal.open) {
      dialog(
        'While you were away',
        row('Worked', time(r.dt)) +
          row('Items returned', fmt(r.n)) +
          row('Fees', money(r.cash)) +
          (r.backlog
            ? '<p class="note">Margaret · Congratulations. We have successfully mechanized the creation of a backlog.</p>'
            : '') +
          (m.visible(s, 6)
            ? row('Records filed', fmt(r.filed)) + row('Unusual finds', fmt(r.found))
            : '') +
          (r.links ? row('Rail connections', fmt(r.links)) : '') +
          (r.discovery ? '<p>Research complete.</p>' : '') +
          button('goal', m.priority(s).title, true) +
          (!s.book.region && m.visible(s, 6) && !s.registry.visited && m.priority(s).id !== 6
            ? button('goto', 'Visit the new Records Department', false, 6)
            : '') +
          button('close', 'Back to work'),
        'Night shift',
      )
    }
  }
  save()
}
$('prefs').innerHTML = icon('settings')
$('plans').innerHTML = icon('workflow', 17) + ' Plans'
new ResizeObserver(() => {
  if (!$('manual').hidden && !m.due(s)) drawItem($('object'), s)
}).observe($('illustration'))
wake()
setInterval(() => {
  if (document.hidden || hold || superseded) return
  const r = advance()
  if (!cases.playing && m.active(s)) {
    if (!modal.open) alerts.tick()
    if (runningDialog()) updateRegistry()
    if (modal.open) charterUI.update()
    if (modal.open && $('methodFunds')) {
      $('methodFunds').textContent = money(s.cash)
      const fund = modal.querySelector('[data-do="method"]')
      if (fund)
        fund.disabled =
          !(s.registry.permits & (1 << fund.dataset.id)) && s.cash < methods[fund.dataset.id][1]
    }
    if (r.n || r.discovery || r.filed || r.backlog) {
      render()
      if (!s.book.region) map.draw()
    } else if (!s.book.region && (s.study || tree)) detail()
    if (s.post) hq.update()
    else if (s.book.region) regionUI.update()
    else {
      lineStatus()
      if (moving()) map.start()
    }
  }
  if (s.at - lastAt > 4500) {
    save()
    lastAt = s.at
  }
}, 500)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    advance()
    save()
  } else if (!superseded) wake()
})
window.addEventListener('pagehide', save)

window.addEventListener('storage', (event) => {
  if (event.key === saveKey || event.key === null) currentFile()
})
window.addEventListener('pageshow', (event) => {
  if (event.persisted) currentFile()
})
if (location.protocol !== 'file:') {
  const apply = watchUpdates(
    () => !hold && !cases.playing && !modal.open && !broken && !superseded,
    save,
    toast,
  )
  setInterval(apply, 1000)
}
