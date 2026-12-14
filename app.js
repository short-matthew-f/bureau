import * as special from './assignments.js'
import * as orders from './orders.js'
import * as personnel from './personnel.js'
import * as vault from './vault.js'
import * as records from './records.js'
import * as paperwork from './paperwork.js'
import * as exhibits from './exhibits.js'
import * as d from './service.js'
import { restore as restoreService } from './service.js'
import * as extra from './service-desk.js'
import * as c from './precedents.js'
import { handle as fileAction } from './casebook.js'
import { release, watchUpdates } from './updates.js'
import * as m from './sim.js'
import * as view from './view.js'
import { icon, btn, fmt, money, time, go } from './ui.js'
import { games, newCase, play, stars } from './cases.js'
import {
  playView,
  face,
  describe,
  field,
  manual,
  levelMap,
  postalPanel,
  stats,
  advice,
  starsHTML,
} from './play.js'
import { audio, interrupt, moving, timeline } from './motion.js'
import * as feel from './feedback.js'
import { sortScene, flightScene, foldersScene, portraitScene } from './scenes.js'
import { nightShift, invest, postOffice, mailDelay, upgrades, price } from './mail.js'
import { bindGestures } from './touch.js'
let practice = null,
  running = false,
  timer,
  turns = []
const active = () => practice || s.games[current]
function putGame(g) {
  if (practice) practice = g
  else {
    s.games[current] = g
    ;(s.lastMoves ??= Array(10).fill(null))[current] = undo.at(-1) ?? null
  }
}

const $ = (sel) => document.querySelector(sel),
  main = $('#main'),
  modal = $('#modal')
const key = 'bureau.save.1'
let s = m.fresh(),
  tab = 'desk',
  current = -1,
  undo = [],
  busy = false,
  priorityKey = '',
  mutedError = false
let notice, installer, preview
const sound = audio(() => s.sound)
const { chime } = sound
let budget,
  deskKey = ''
function signature() {
  const b = s.book
  return [
    b.order,
    special.ready(s.special),
    s.orders.bought,
    s.orders.signed,
    ...b.files.map((_, i) => c.known(b, i)),
    m.rates(s).automated,
    m.ready(s),
    m.fulfilled(s),
    m.pending(s),
    m.award(s),
    m.choices(s)[0],
    d.teams(s),
    d.publishable(s),
  ].join('/')
}
function validate(raw) {
  if (raw.length > 1e6 || /[<>]/.test(raw)) throw Error()
  const d = JSON.parse(raw, (k, v) => {
    if (
      ['__proto__', 'constructor', 'prototype'].includes(k) ||
      (typeof v === 'string' && /[<>"&]/.test(v)) ||
      (typeof v === 'number' && (!Number.isFinite(v) || Math.abs(v) > 1e30))
    )
      throw Error()
    return v
  })
  const int = (x, max) => Number.isInteger(x) && x >= 0 && x <= max
  d.seals ??= 0
  if (!int(d.seals, 3)) throw Error()
  const list = (v, n, max) => Array.isArray(v) && v.length === n && v.every((x) => int(x, max))
  const check = (o) =>
    list(o.l, 3, 150) &&
    o.l.every(Boolean) &&
    int(o.policy, 2) &&
    [o.cash, o.done].every((x) => typeof x === 'number' && x >= 0)
  if (
    d.v !== 1 ||
    !check(d.desk) ||
    !int(d.post, 7) ||
    !int(d.last, 9) ||
    (d.job && (!check(d.job) || !int(d.job.id, 6))) ||
    !list(d.wins, 10, 1e7) ||
    !list(d.perks, 4, 10) ||
    !list(d.research, 4, 10) ||
    !int(d.medals, 1e9) ||
    !int(d.contracts, 1e9) ||
    !int(d.careers, 1e9) ||
    ![d.bank, d.at, d.lifetime].every((x) => typeof x === 'number' && x >= 0) ||
    !Array.isArray(d.games) ||
    d.games.length !== 10
  )
    throw Error()
  c.restore(d)
  restoreService(d)
  personnel.restore(d)
  orders.restore(d)
  special.restore(d)
  if (d.job?.id === 6 && !(typeof d.job.links === 'number' && d.job.links >= 0)) throw Error()
  d.stars ??= d.wins.map((n) => Array(Math.min(n, 120)).fill(1))
  d.postal ??= postOffice()
  d.taps ??= 0
  if (
    !Array.isArray(d.stars) ||
    d.stars.length !== 10 ||
    !d.stars.every((row) => Array.isArray(row) && row.every((v) => int(v, 3))) ||
    !int(d.taps, 1e12) ||
    !list(d.postal.ranks, 4, 5) ||
    d.postal.ranks.some((x, i) => x > upgrades[i][2]) ||
    typeof d.postal.ink !== 'number' ||
    d.postal.ink < 0 ||
    !int(d.postal.delivered, 1e12)
  )
    throw Error()
  if (d.postal.times && !list(d.postal.times, 3, 1e9)) throw Error()
  if (!int(d.postal.pace ?? 0, 2)) throw Error()
  if (
    !Array.isArray(d.records) ||
    d.records.length !== 10 ||
    !d.records.every((row) => Array.isArray(row) && row.every((n) => n === null || int(n, 1e9)))
  )
    delete d.records
  function validateCase(g, i) {
    if (g === null) return
    if (
      g.id !== i ||
      g.end ||
      g.level !== d.wins[i] ||
      !int(g.start, 4294967295) ||
      !int(g.seed, 4294967295)
    )
      throw Error()
    // Keep compatible desks in place. The two retired games and the new two-route puzzle use new boards.
    if (g.edition == null) {
      if ([2, 7, 8].includes(i)) {
        d.games[i] = null
        return
      }
      const prev = { ...newCase(i, g.level, g.start, 2), ...g, note: '', legacy: true }
      if (i === 0) Object.assign(prev, { tape: Array(49).fill(0), wanted: -1 })
      if (i === 1) Object.assign(prev, { paths: [], clouds: [], wind: 0 })
      if (i === 3) prev.fixed = []
      if (i === 4) Object.assign(prev, { n: 4, bay: -1 })
      if (i === 5)
        Object.assign(prev, {
          names: ['Ada', 'Bea', 'Cal', 'Dot', 'Eli'].slice(0, g.n),
          cross: g.clues.map(() => false),
          clues: g.clues.map((c) =>
            c.replace(/watch/gi, 'clock').replace(/bag/gi, 'case').replace(/hat/gi, 'bow'),
          ),
        })
      if (i === 6) prev.flags = []
      if (i === 9) {
        prev.misses = []
        prev.twins = false
      }
      delete prev.tip
      d.games[i] = g = prev
    }
    const sample = newCase(i, g.level, g.start, g.edition)
    if (
      ![2, 3].includes(g.edition) ||
      (g.n != null && (!int(g.n, 13) || g.n < 3 || (!g.legacy && sample.n !== g.n)))
    )
      throw Error()
    for (const [name, v] of Object.entries(sample))
      if (typeof v !== typeof g[name] || (Array.isArray(v) && !Array.isArray(g[name])))
        throw Error()
    if (sample.b && g.b.length !== (i === 5 ? g.n : g.n * g.n)) throw Error()
    if (i === 1 && !list(g.aim, 2, 100)) throw Error()
    playView(g, false, d.postal)
  }
  d.games.forEach((g, i) => validateCase(g, i))
  d.lastMoves = d.games.map((g, i) => {
    const p = d.lastMoves?.[i]
    if (g && p && p.edition === g.edition && p.start === g.start && !p.stuck) {
      try {
        validateCase(p, i)
        return p
      } catch {}
    }
    return null
  })
  return d
}
function toast(message) {
  clearTimeout(notice)
  const el = $('#toast')
  el.textContent = message
  el.classList.add('on')
  notice = setTimeout(() => el.classList.remove('on'), 2900)
}
let rollWarning = false,
  preserveUnreadable = false
function reviewFile() {
  personnel.review(s)
  const el = $('.personnel')
  if (el) {
    el.classList.toggle('new', !!personnel.unread(s))
    el.setAttribute('aria-label', 'Personnel file · ' + personnel.unread(s) + ' unread')
  }
}
function save() {
  reviewFile()
  if (preserveUnreadable) return
  try {
    localStorage.setItem(key, JSON.stringify(s))
    if (vault.roll(s) === false && !rollWarning) {
      rollWarning = true
      toast('Backup storage full. Export a record in Settings.')
    }
    vault.sync('auto', s, validate, dialog, reviewCopy, toast)
  } catch {
    if (!mutedError) toast('Storage unavailable. Export a copy in Settings.')
    mutedError = true
  }
}
function dialog(title, body, tag = 'Bureau notice') {
  modal.classList.remove('reviewSheet')
  modal.innerHTML = `<div class="spread"><small>${tag}</small>${btn('close', icon('x'), 'link', 'aria-label="Close"')}</div><h2 id="modal-title">${title}</h2>${body}`
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
dialog.active = () =>
  modal.open && ['Save protection', 'Review records'].includes($('#modal-title').textContent)
function reviewCopy(incoming, linked = false) {
  preview = incoming
  vault.compare(s, incoming, linked, dialog)
}
modal.addEventListener('close', () => {
  if (vault.pending()) vault.unlink()
  preview = null
})
function settings() {
  let backup = false,
    serviceBackup = false
  try {
    serviceBackup = !!localStorage.getItem(key + '.before-service')
    backup = !!localStorage.getItem(key + '.before-casebook')
  } catch {}
  dialog(
    'Settings',
    `<p>Office records are saved automatically on this device. Export a copy to transfer your career.</p>
 ${btn('toggle', 'Sound effects <b>' + (s.sound ? 'On' : 'Off') + '</b>', 'sub spread wide')}
 ${btn('motion', 'Motion <b>' + (s.motion ? 'On' : 'Off') + '</b>', 'sub spread wide')}
 <hr>${btn('vault', 'Save protection' + icon('archive'), 'sub spread wide')}${btn('export', 'Export record' + icon('download'), 'sub spread wide')}
 ${serviceBackup ? btn('backup-service', 'Export pre-5.0 record' + icon('download'), 'sub spread wide') : ''}
 ${backup ? btn('backup', 'Export pre-4.0 record' + icon('download'), 'sub spread wide') : ''}
 ${btn('import', 'Import record' + icon('upload'), 'sub spread wide')}
 <hr>${btn('install', 'Install app' + icon('plus'), 'primary spread wide')}
 <p class="fine">Bureau of Lost &amp; Found · v${release}${navigator.serviceWorker ? ' · Auto-update on open' : ''}<br>${fmt(Math.floor(s.lifetime))} lifetime returns · ${m.limit(s) / 3600}h offline limit</p>`,
    'Personnel file',
  )
}
function deskScroll() {
  const strip = $('.summaryStrip')
  if (strip) strip.hidden = window.scrollY < Math.max(120, $('.heading').offsetHeight + 45)
}
window.addEventListener('scroll', deskScroll, { passive: true })
function render() {
  document.body.dataset.ink = s.personnel.ink
  document.body.classList.toggle('inCase', current >= 0)
  document.body.classList.toggle('still', !s.motion)
  const focus = document.activeElement?.dataset.a
  const nav = $('nav')
  const alerts = paperwork.indicators(s)
  nav.innerHTML = view.tabs
    .map(([id, label, ico]) =>
      btn(
        'tab-' + id,
        icon(ico, 19) + label,
        alerts[id] && id !== tab ? 'attention' : '',
        id === tab ? 'aria-current="page"' : alerts[id] ? 'aria-label="' + label + ' · ready"' : '',
      ),
    )
    .join('')
  $('#tools').innerHTML = view.toolbar(s)
  const content = {
    desk: view.desk,
    departments: view.departments,
    research: view.researchView,
    contracts: view.contracts,
  }
  main.innerHTML =
    current >= 0
      ? playView(active(), undo.length, s.postal, running, !!practice)
      : view.heading(s, tab) + content[tab](s)
  deskScroll()
  deskKey = signature()
  priorityKey = view.priority(s)[2]
  if (focus && !modal.open)
    document.querySelector('[data-a="' + focus + '"]')?.focus({ preventScroll: true })
}
function navigate(dest, id = -1) {
  $('#toast').classList.remove('on')
  if (modal.open) modal.close()
  stopMail()
  practice = null
  tab = dest
  current = id
  undo = []
  if (id >= 0) {
    s.last = id
    if (!s.games[id]) {
      s.games[id] = newCase(id, s.wins[id])
      if (s.lastMoves) s.lastMoves[id] = null
    } else if (s.lastMoves?.[id]) undo = [s.lastMoves[id]]
    if (id === 2) s.games[id].pace = s.postal.pace ?? 0
  }
  render()
  window.scrollTo(0, 0)
}
let lastSpecial = 0
function live() {
  if (s.at - lastSpecial >= 1000 && !modal.querySelector(':active')) {
    lastSpecial = s.at
    if (modal.open && $('#assignment')) {
      const focus = document.activeElement?.dataset.a,
        top = modal.scrollTop
      special.show(s, 'open', dialog)
      modal.scrollTop = top
      if (focus) modal.querySelector('[data-a="' + focus + '"]')?.focus({ preventScroll: true })
    }
    if (tab === 'contracts' && $('.specialLink'))
      $('.specialLink b').textContent = special.ready(s.special)
        ? 'File now'
        : s.special.active < 0
          ? s.special.runs.filter(Boolean).length + '/5 keepsakes'
          : fmt(
              (100 * s.special.files[s.special.active].done) /
                special.goal(s.special, s.special.active),
            ) + '%'
  }
  if (current >= 0) return
  if (deskKey !== signature()) {
    render()
    if (
      modal.open &&
      $('#modal .fileblock') &&
      $('#modal-title')?.textContent === 'Evidence cabinet'
    )
      fileAction(s, 'file-cabinet', dialog, toast)
  }
  const set = (id, value) => {
    const el = document.getElementById(id)
    if (el) el.textContent = value
  }
  const fill = (id, val) => {
    const el = document.getElementById(id)
    if (el) el.style.width = Math.min(100, val * 100) + '%'
  }
  const o = s.desk
  for (const i of [0, 1])
    if (c.running(s.book, i)) {
      const t = time(Math.ceil(c.remaining(s, i)))
      set('studyTime' + i, t)
      fill('studyBar' + i, s.book.files[i] / c.studies[i].seconds)
    }
  set('teamClock', d.teams(s) ? 'Assign' : time(d.nextTeam(s)))
  if (s.seals)
    set(
      'pressClock',
      d.publishable(s)
        ? 'Publish'
        : Number.isFinite(d.eta(s))
          ? time(Math.ceil(d.eta(s)))
          : 'Paused',
    )
  if (modal.open) {
    extra.live(s, modal, dialog)
    paperwork.liveCompare(s)
  }
  set('stampValue', '+' + fmt(m.stampValue(s)))
  set('cash', money(o.cash))
  set('stripCash', money(o.cash))
  set('stripGoal', paperwork.percent(s))
  set('done', fmt(Math.floor(o.done)))
  set('toward', fmt(Math.floor(o.done)))
  fill('careerbar', o.done / m.goal(s))
  for (const el of document.querySelectorAll('[data-cost]'))
    el.disabled = +el.dataset.cost > (el.dataset.type === 'j' ? s.job : o).cash
  if (s.job) {
    if (s.job.id === 6) {
      set('linkcount', fmt(Math.floor(s.job.links)))
      fill('linkbar', s.job.links / 800)
    }
    set('jcash', money(s.job.cash))
    set('jdone', fmt(Math.floor(s.job.done)))
    fill('jobbar', s.job.done / m.jobs[s.job.id][3])
    if ($('#collect')) $('#collect').disabled = !m.fulfilled(s)
  }
  if (tab === 'desk') {
    const next = view.priority(s)[2]
    if (next !== priorityKey) {
      $('#priority').innerHTML = view.priorityCard(s)
      $('#pending').innerHTML = paperwork.readyLine(s, next)
      priorityKey = next
    }
    set('towardService', fmt(Math.floor(s.book.progress)))
    if (s.post) fill('servicebar', s.book.progress / m.target(s))
    set('officeETA', view.checkpoint(s))
    const active = [0, 1].filter((i) => c.running(s.book, i))
    if (active.length)
      set('studyEta', time(Math.ceil(Math.min(...active.map((i) => c.remaining(s, i))))))
    const q = m.best(s)
    set('eta', time(Math.ceil((q.cost - o.cash) / m.rates(s).money)))
  }
}

function stopMail() {
  clearTimeout(timer)
  timer = null
  turns = []
  running = false
}
function startMail(d) {
  active().pace = s.postal.pace ?? 0
  if (!running) {
    running = true
    render()
  }
  if (d != null && turns.length < 2 && Math.abs((turns.at(-1) ?? active().dir) - d) !== 2)
    turns.push(d)
  const buffer = $('.steering')
  if (buffer) buffer.textContent = turns.map((i) => '↑→↓←'[i]).join('')
  if (!timer) mailBeat()
}
function mailBeat() {
  timer = null
  if (current !== 2 || !running || modal.open || document.hidden) {
    stopMail()
    return
  }
  const g = active(),
    old = { ...g, body: g.body.slice() }
  const moved = play(g, 'dir', turns.shift() ?? g.dir, s.postal.ranks)
  if (!moved || g.end) {
    stopMail()
    if (g.end) report(g)
    else {
      render()
    }
  } else if (g.pace === 2) {
    stopMail()
    render()
  } else {
    $('#surface').innerHTML = field(g)
    $('#caseStats').innerHTML = stats(g)
    $('.steering').textContent = turns.map((i) => '↑→↓←'[i]).join('')
    $('.cue').textContent = g.note || advice(g, true)

    timer = setTimeout(mailBeat, mailDelay(g))
  }
  if (!g.end) feel.mail(g, old, moved, mailDelay(g), sound)
  save()
}
const memos = [
  'All luggage accounted for. One suitcase has requested a holiday.',
  'The sky has been cleared of unauthorized belongings.',
  'The mail has arrived. Several letters predate their recipients.',
  'All stations report a train. It may be the same train.',
  'Two wrongs have been forged into a much larger wrong.',
  'Everyone agrees on the facts. We have filed an incident report.',
  'The files are in order. We can finally lose them alphabetically.',
  'The exit is clear. Someone should tell the queue.',
  'Your overtime has been paid yesterday.',
  'Everyone has been found. One person was just standing behind you.',
]
const mailbag = [
  'A visitor has reported a lost sense of direction. Please see the reverse of this form.',
  'The department picnic will be held wherever we left the picnic.',
  'The queue has gained legal personhood and must now take a number.',
  'The ink budget has been redacted to save ink.',
  'The spare key cabinet is locked. This is a known issue.',
  'The suggestion box has suggested a larger box.',
  'No further forms are required. Please confirm this in writing.',
  'Your excellent work has been noticed. We are investigating the leak.',
  'The missing hour has been returned to the clocks. Nobody has claimed the meeting.',
  'A thank-you note has arrived. You have been authorized to feel appreciated.',
  'A small cat has taken charge of the night shift. Productivity is up.',
  'We have recovered the original copy of this memo. It says something else.',
]
const units = [
  'moves',
  'flights',
  'streets',
  'turns',
  'swipes',
  'entries',
  'files',
  'slides',
  'ticks',
  'guesses',
]
function report(g) {
  const id = g.id
  if (g.night && g.end === 'won') {
    const idx = [12, 48, 96].indexOf(g.level)
    const times = s.postal.times
    times[idx] = Math.min(times[idx] || Infinity, g.steps)
    navigate('departments')
    dialog(
      'Night mail delivered',
      `<p>Several letters arrived yesterday. The clocks have been notified.</p><div class="receipt">${g.steps} streets · Best ${times[idx]}</div>` +
        btn('game-2', 'Resume day shift', 'primary wide') +
        btn('close', 'Departments', 'sub wide'),
      'Dead Letter Office',
    )
    return
  }
  if (g.end === 'won') {
    const rating = stars(g),
      row = s.stars[id]
    if (g.level < 120) row[g.level] = Math.max(row[g.level] || 0, rating)
    const again = !!practice
    let reward = 'Best rating saved. Your current level is waiting.'
    if (!again) {
      const award = m.finish(s, id, true)
      if (id === 2) {
        s.postal.ink += g.bonus
        s.postal.delivered += g.score
      }
      reward = `+${fmt(award.n)} returns &nbsp; +${money(award.pay)}<br>+0.5% permanent office speed${id === 2 ? '<br>+' + g.bonus + ' postmarks' : ''}${s.job ? '<br>Contract advanced' : ''}`
      if (m.milestones.includes(s.wins[id]))
        reward +=
          ' <br>Mastery · ' + m.specialties[id][0] + ' +' + fmt(m.specialties[id][1] * 100) + '%'
    }
    if (!again && s.lastMoves) s.lastMoves[id] = null
    if (g.edition >= 3 && g.level < 120 && !g.help) {
      const records = (s.records ??= Array.from({ length: 10 }, () => []))[id]
      const best = records[g.level]
      records[g.level] = Math.min(best ?? Infinity, g.steps)
      const unit = units[id]
      reward +=
        '<br>' +
        g.steps +
        ' ' +
        unit +
        ' · ' +
        (best != null && g.steps < best ? 'Personal best!' : 'Best ' + records[g.level])
    }
    navigate('departments')
    const memo =
      g.level % 4 === 0 ? memos[id] : mailbag[(g.level + id + g.chapter * 7) % mailbag.length]
    const offer = id === 2 && !again && s.postal.ink >= price(s, 0) && !s.postal.ranks[0]
    dialog(
      !again && s.wins[id] === 120
        ? 'Department complete'
        : !again && s.wins[id] % 12 === 0
          ? 'Chapter complete'
          : 'Case closed',
      `<div class="rating">${starsHTML(rating)}</div><p>${memo}</p><div class="receipt">${reward}</div>
    ${btn('game-' + id, (again ? 'Resume level ' : 'Next level · ') + (s.wins[id] + 1) + go, 'primary wide')}
    ${offer ? btn('loft', 'Buy sorting loft · 5 postmarks <small>+6 per hour, even offline</small>', 'sub wide') : ''}
    ${btn('tab-departments', 'Departments', 'sub wide')}`,
      games[id][2] + ' · Level ' + (g.level + 1),
    )
    feel.award(modal, rating, sound)
  } else {
    delete g.end
    g.stuck = true
    dialog(
      'One more try?',
      `<p>${['No moves left.', 'No flights left.', '', '', 'The shelf is full.', '', 'There’s no space for these files.', '', '', 'Out of guesses.'][id]} Your progress in the office is safe.</p>
   ${undo.length ? btn('undo', 'Undo last move', 'primary wide') : ''}
   ${[0, 1, 9].includes(id) ? btn('extra', 'Take 3 extra turns · Assisted', 'sub wide') : ''}
   ${btn('restart', 'Restart level', 'sub wide')}
   ${practice ? '' : btn('partial', 'File partial work', 'sub wide')}`,
      games[id][0],
    )
  }
}
async function gameAction(act, x, y, drag) {
  if (busy || current < 0 || modal.open) return
  const old = active()
  if (old.stuck) {
    report(old)
    return
  }
  if (current === 2) {
    startMail(x)
    return
  }
  const g = structuredClone(old)
  busy = true
  try {
    play(g, act, x, y)
    if (
      g.steps !== old.steps ||
      ['clue', 'exclude', 'pin', 'trim', 'rewind'].includes(act) ||
      (g.id === 8 && act === 'trace')
    ) {
      undo.push(old)
      if (undo.length > 100) undo.shift()
    }
    // Publish the durable position before any animation yields. If the app is
    // backgrounded midway through a cascade, pagehide saves the resolved move.
    const { fx } = g
    const settled = { ...g }
    delete settled.frames
    delete settled.fx
    if (!g.end) putGame(settled)
    const tiles =
      fx?.tracks && moving() ? [...document.querySelectorAll('.foundry [data-cell]')] : null
    // Let the old scene play only when its previous contents are essential.
    // Quick inputs such as successive turns or swipes render immediately.
    try {
      if (g.id === 0) await sortScene(g, old, x, act === 'send' ? x : y, drag, sound)
      if (g.id === 1 && act === 'fly') await flightScene({ ...old, aim: [x, y] }, sound)
      if (fx?.placed) await foldersScene(g, old, y, sound)
      if (g.id === 9 && g.score > old.score) await portraitScene(old, x, sound)
    } catch (error) {
      console.error('Interrupted scene', error)
    }
    const aimFocus = document.activeElement?.id === 'sky',
      focus = document.activeElement?.dataset.a,
      offset = $('.cluelist')?.scrollTop
    $('#surface').innerHTML = field(settled)
    if (offset) $('.cluelist').scrollTop = offset
    if (g.evidence?.length) $('.cluelist .evidence')?.scrollIntoView({ block: 'nearest' })
    $('#caseStats').innerHTML = stats(g)
    $('.cue').textContent = g.note || advice(g, false)
    $('[data-a="undo"]').disabled = !undo.length
    if (aimFocus && !modal.open) $('#sky')?.focus({ preventScroll: true })
    if (focus && !modal.open) $('[data-a="' + focus + '"]')?.focus({ preventScroll: true })
    try {
      feel.afterMove(settled, old, act, x, y, drag, fx, tiles, sound)
      if (g.end === 'won' && [3, 4, 5, 7, 8].includes(g.id)) await timeline(g.id === 3 ? 320 : 220)
    } finally {
      if (g.end) {
        putGame(settled)
        report(settled)
      }
      save()
    }
  } finally {
    busy = false
  }
}
let commission
function reviewRetirement(selected) {
  commission = selected ?? m.choices(s)[0]
  const won = s.post === 7 && m.ready(s),
    pay = m.award(s)
  const next = [0.25, 0.75].map((v) => m.goal(s) * v).find((v) => v > s.desk.done)
  const seal = Math.min(3, s.seals + Number(won))

  dialog(
    won ? c.endings[c.verdict(s)] : 'Voluntary retirement',
    (won ? '<p class="filenote">' + c.outcome(s) + '</p>' : '') +
      paperwork.retirement(s, commission) +
      extra.commission(s, commission) +
      (won && s.seals < 3 ? '<p>New seal · +25% permanent office speed.</p>' : '') +
      (!won && next
        ? '<p>One more merit at ' +
          fmt(next) +
          ' returns, in about ' +
          time(Math.ceil(m.eta(s, next, 0))) +
          '.</p>'
        : '') +
      (!won && s.post === 7
        ? '<p>Complete both goals for ' +
          (40 + 20 * s.seals) * (s.book.challenge ? 2 : 1) +
          ' merit.</p>'
        : '') +
      '<div class="carry"><p><b>Restart</b> Funds, stations, studies and career research with earned bonuses.</p><p><b>Keep</b> Discoveries, benefits, departments, contracts, Lost Time and the press.</p></div>' +
      (s.post === 7 && s.book.rank < 3
        ? btn('file-lesson', 'Decide the remaining claims · ' + s.book.rank + '/3', 'sub wide')
        : '') +
      btn('retire-ok', 'Retire · Standard quotas', 'primary wide', pay ? '' : 'disabled') +
      (seal
        ? btn(
            'retire-hard',
            'Challenge · ×' + m.workload(seal) + ' late quotas for double final merit',
            'sub wide',
            pay ? '' : 'disabled',
          )
        : '') +
      btn('close', 'Keep this posting', 'sub wide'),
    'Service record · Career ' + (s.careers + 1),
  )
  modal.classList.add('reviewSheet')
}
function action(code) {
  if (busy) return
  const [a, v, w] = code.split('-'),
    i = Number(v)
  m.tick(s)
  if (
    modal.open &&
    modal.querySelector('.shiftReport') &&
    a !== 'close' &&
    a !== 'tab' &&
    tab !== 'desk'
  )
    navigate('desk')
  if (a === 'g') {
    gameAction(v, Number(w), Number(code.split('-')[3]))
    return
  }
  if (!['sound', 'toggle', 'stamp', 'upgrade', 'study', 'fund', 'advance'].includes(a)) chime(365)
  if (a === 'special') {
    const top = modal.scrollTop
    if (special.change(s, v, Number(w))) {
      save()
      render()
      sound.knock('ink')
    }
    special.show(s, v, dialog)
    if (v === 'buy' || v === 'mode') modal.scrollTop = top
    return
  }
  if (a === 'orders') {
    const top = modal.open ? modal.scrollTop : 0
    orders.handle(s, v, w, dialog)
    modal.scrollTop = top
    render()
    save()
    return
  }
  if (a === 'records') {
    records.show(s, v, w, dialog)
    document.body.dataset.ink = s.personnel.ink
    save()
    return
  }
  if (a === 'vault') return vault.show(s, validate, dialog)
  if (a === 'sync') return vault.sync(v, s, validate, dialog, reviewCopy, toast)
  if (a === 'snapshot') {
    try {
      reviewCopy(vault.snapshot(i, validate))
    } catch {
      toast('Copy unavailable.')
    }
    return
  }
  if (a === 'compare') {
    const position = modal.open ? modal.scrollTop : 0
    paperwork.compare(s, w, i, dialog)
    modal.scrollTop = position
    return
  }
  if (a === 'exhibits') {
    exhibits.collection(s, i, dialog)
    return
  }
  if (a === 'office') {
    const position = modal.scrollTop
    extra.handle(s, code, dialog, toast)
    if (['pick', 'shift', 'balance', 'invest'].includes(v)) modal.scrollTop = position
    if (['send', 'print', 'invest', 'law'].includes(v)) {
      sound.knock('ink')
      chime(659, 80)
      if (moving())
        modal
          .querySelector('h2')
          ?.animate(
            [
              { transform: 'translateY(-7px)', opacity: 0 },
              { transform: 'translateY(2px)', offset: 0.7 },
              {},
            ],
            { duration: 420 },
          )
    }
    render()
    save()
    return
  }
  if (a === 'commission') {
    if (m.choices(s).includes(i)) reviewRetirement(i)
    else dialog('Commissions', extra.list(s, commission), 'Retirement · personnel')
    return
  }
  if (a === 'file') {
    const position = modal.scrollTop
    const hadItem = exhibits.found(s, s.post)
    const dismiss = fileAction(s, code, dialog, toast)
    if (v === 'pick' || v === 'auto') modal.scrollTop = position
    if (v === 'pick' && modal.querySelector('.answer.correct'))
      modal.querySelector('.lesson .primary').scrollIntoView({ block: 'nearest' })
    if (dismiss) modal.close()
    if (
      !['pick', 'lesson', 'orders', 'cabinet', 'archive', 'benefits', 'intro', 'compare'].includes(
        v,
      )
    )
      render()
    if (v === 'certify') {
      chime(740, 90)
      if (!hadItem && exhibits.found(s, s.post)) {
        modal.insertAdjacentHTML(
          'beforeend',
          btn('exhibits-' + s.post, exhibits.filed(s) + go, 'sub wide'),
        )
        feel.discovery(sound)
      }
    }
    save()
    return
  }
  if (a === 'top') window.scrollTo(0, 0)
  if (a === 'tab') navigate(v)
  if (a === 'game') navigate('departments', i)
  if (a === 'close') modal.close()
  if (a === 'settings') settings()
  if (a === 'motion') {
    s.motion = !s.motion
    if (!s.motion) interrupt()
    settings()
    render()
  }
  if (a === 'sound' || a === 'toggle') {
    s.sound = !s.sound
    if (s.sound) chime()
    else sound.mute()
    render()
    if (a === 'toggle') settings()
  }
  if (a === 'stamp') {
    const { n } = m.stamp(s)
    live()
    feel.stamp('+' + fmt(n), s.taps, sound)
  }
  if (['rules', 'map', 'postshop', 'restart'].includes(a) && running) {
    stopMail()
    render()
  }
  if (a === 'pause') {
    if (running) {
      stopMail()
      render()
    } else startMail()
  }
  if (a === 'rules') {
    const g = active()
    const targets = [
      'Finish with two moves left',
      'Use up to ' + g.par + ' flights',
      'Finish without a bump',
      'Use up to ' + g.par + ' turns',
      'Use up to ' + Math.floor(g.par) + ' swipes',
      g.proof ? 'Solve without hints' : 'Assign each owner once',
      'Use up to ' + g.par + ' files',
      'Match par',
      'Use up to ' + g.par + ' ticks in total',
      'Make no mistakes',
    ]
    dialog(
      games[current][2],
      '<p>' +
        manual(g) +
        '</p><div class="receipt">' +
        targets[current] +
        ' for three stars.</div><p class="fine">' +
        (s.records?.[current]?.[g.level] != null
          ? 'Best unassisted · ' + s.records[current][g.level] + ' ' + units[current] + '. '
          : '') +
        (g.edition < 3
          ? 'This case started on the previous release. Finish or restart it to use the new rules. '
          : g.id === 7
            ? 'Direction hints cost one star. '
            : g.id === 2
              ? ''
              : 'Hints cost one star each. ') +
        'A single star opens the next level.</p>' +
        btn('close', 'Got it', 'primary wide'),
      games[current][0],
    )
  }
  if (a === 'loft' && !s.postal.ranks[0] && invest(s, 0)) {
    modal.querySelector('[data-a="loft"]').replaceWith(
      Object.assign(document.createElement('p'), {
        textContent: 'Sorting loft open · +6 postmarks per hour',
      }),
    )
    chime(780)
  }
  if (a === 'postshop' || a === 'invest') {
    if (a === 'invest' && invest(s, i)) {
      render()
      chime(740)
    }
    dialog('Postal upgrades', postalPanel(s), 'Dead Letter Office')
  }
  if (
    a === 'restorepost' &&
    current === 2 &&
    !s.postal.times &&
    s.postal.ranks[0] &&
    s.postal.ink >= 60
  ) {
    s.postal.ink -= 60
    s.postal.times = [0, 0, 0]
    render()
    dialog('Branch reopened', postalPanel(s), 'Dead Letter Office')
  }
  if (a === 'night' && current === 2 && s.postal.times) {
    modal.close()
    practice = nightShift(newCase(2, [12, 48, 96][i]))
    practice.pace = s.postal.pace ?? 0
    render()
  }
  if (a === 'pace' && current === 2) {
    s.postal.pace = ((s.postal.pace ?? 0) + 1) % 3
    active().pace = s.postal.pace
    active().note = ''
    render()
    dialog('Postal upgrades', postalPanel(s), 'Dead Letter Office')
  }
  if (a === 'inspect' && current === 9) {
    const g = active()
    const portrait = (id, title) =>
      `<div><strong>${title}</strong>${face(id)}<small>${describe(id)}</small></div>`
    dialog(
      'Inspect portrait',
      `<div class="compare">${g.twins ? '' : portrait(g.neighbor >= 0 ? g.neighbor : g.find, g.neighbor >= 0 ? 'Neighbor' : 'Ticket')}${portrait(i, 'In the crowd')}</div><p>${g.neighbor >= 0 ? advice(g) : 'No guess spent.'}</p>` +
        btn('close', 'Back to the crowd', 'primary wide'),
      games[current][0],
    )
  }
  if (a === 'bookmark' && current === 7) {
    const g = active()
    if (!v)
      dialog(
        'Yard bookmark',
        '<p>Remember this position to try a different route.</p>' +
          btn('bookmark-set', 'Save slide ' + g.steps, 'primary wide') +
          (g.bookmark
            ? btn('bookmark-return', 'Return to slide ' + g.bookmark.steps, 'sub wide')
            : '') +
          btn('close', 'Keep playing', 'sub wide'),
        games[current][0],
      )
    else {
      if (v === 'set') g.bookmark = { boxes: structuredClone(g.boxes), steps: g.steps }
      else if (g.bookmark) {
        undo.push(structuredClone(g))
        g.boxes = structuredClone(g.bookmark.boxes)
        g.steps = g.bookmark.steps
        delete g.tip
        delete g.openings
        delete g.askedAt
      }
      g.note = v === 'set' ? 'Position saved.' : 'Back at slide ' + g.steps + '.'
      putGame(g)
      modal.close()
      render()
    }
  }
  if (a === 'map')
    dialog(
      'Level map',
      levelMap(s, current, i) +
        (practice || s.wins[current] >= 120
          ? btn('level-' + s.wins[current], 'Resume level ' + (s.wins[current] + 1), 'primary wide')
          : ''),
      games[current][0],
    )
  if (a === 'level' && i <= s.wins[current]) {
    modal.close()
    practice = i < s.wins[current] ? newCase(current, i) : null
    undo = !practice && s.lastMoves?.[current] ? [s.lastMoves[current]] : []
    render()
  }
  if (a === 'undo' && undo.length) {
    modal.close()
    const prev = undo.pop()
    prev.help = Math.max(prev.help, active().help)
    putGame(prev)
    render()
  }
  if (a === 'extra') {
    const g = active()
    delete g.stuck
    g.left += 3
    g.help++
    modal.close()
    render()
  }
  if (a === 'restart' && active().steps && !modal.open) {
    dialog(
      'Restart this level?',
      `<p>Your current attempt will be reset.</p>${btn('reset', 'Restart level', 'primary wide')}${btn('close', 'Keep playing', 'sub wide')}`,
      games[current][0],
    )
  } else if (a === 'restart' || a === 'reset') {
    modal.close()
    undo = []
    const fresh = newCase(current, active().level)
    if (current === 2) fresh.pace = s.postal.pace ?? 0
    putGame(active().night ? nightShift(fresh) : fresh)
    render()
  }
  if (a === 'partial') {
    if (s.lastMoves) s.lastMoves[current] = null
    m.finish(s, current, false)
    navigate('departments')
    toast('Partial payment filed.')
  }
  if (a === 'upgrade' || a === 'buy') {
    const o = w === 'job' ? s.job : s.desk
    if (a === 'upgrade' && m.quote(s, o, i).more < 0) return paperwork.compare(s, w, i, dialog)
    if (m.upgrade(s, o, i)) {
      if (modal.open) modal.close()
      render()
      feel.purchase('[data-a="' + code.replace('buy-', 'upgrade-') + '"]', sound)
      toast(m.stations[i][0] + ' upgraded to level ' + o.l[i])
    }
  }
  if (a === 'policy') {
    const o = s[v]
    dialog(
      'Office policy',
      `<p>${v === 'desk' ? (s.post === 5 && s.service.patents[5] ? 'Solar alignment is guaranteed.' : m.directives[s.post]) : 'Your main office keeps its current policy.'}</p>` +
        m.policies
          .map((p, k) => {
            const draft = { ...o, policy: k },
              r = m.rates({ ...s, [v]: draft }, draft)
            return btn(
              'set-' + k + '-' + v,
              `<span>${p} <small>${paperwork.rate(r.speed)} · $${paperwork.rate(r.money)}<br>${paperwork.forecastLine(s, v, { policy: k })}</small></span>${o.policy === k ? icon('check') : ''}`,
              'wide sub spread',
            )
          })
          .join(''),
    )
  }
  if (a === 'plan') {
    const o = s[v]
    budget = [0.5, 1].map((share) => ({ ...m.plan(s, v, share), base: o.l.join() }))
    dialog(
      'Bulk upgrades',
      `<p>Prioritize affordable upgrades with the biggest increase in returns per dollar. Keep any unspent funds.</p>` +
        budget
          .map(({ levels, cost, rate }, k) =>
            btn(
              'fund-' + k + '-' + v,
              `<span>${k ? 'Full' : 'Half'} budget · ${money(cost)} <small>${levels.map((n, j) => m.stations[j][0] + ' ' + n).join(' · ')}<br>${paperwork.rate(rate)} · ${paperwork.forecastLine(s, v, { l: levels })}</small></span>${go}`,
              'sub wide spread',
              cost < 1 ? 'disabled' : '',
            ),
          )
          .join(''),
    )
  }
  if (a === 'fund') {
    const o = s[w],
      p = budget[i]
    if (o.l.join() !== p.base) {
      toast('Equipment changed. Review the new estimate.')
      return action('plan-' + w)
    }
    if (o.cash >= p.cost) {
      o.cash -= p.cost
      o.l = p.levels
      modal.close()
      render()
      feel.purchase('.upgrade', sound)
      toast('Bulk upgrades filed.')
    }
  }
  if (a === 'set') {
    s[w].policy = i
    modal.close()
    render()
  }
  if (a === 'study' && m.research(s, i, !!Number(w))) {
    render()
    feel.purchase('[data-a="' + code + '"]', sound)
    toast('Research filed.')
  }
  if (a === 'sign' && m.sign(s, i)) render()
  if (a === 'collect' && m.collect(s)) {
    render()
    toast('Filed. Main office speed bonus +4%.')
  }
  if (a === 'withdraw')
    dialog(
      'Withdraw assignment?',
      `<p>Give up the contract budget and progress. Your main office stays as it is.</p>${btn('quit', 'Withdraw contract', 'primary wide')}`,
    )
  if (a === 'quit') {
    modal.close()
    s.job = null
    s.orders.types = 0
    render()
  }
  if (a === 'promote' || a === 'career') {
    const next = m.posts[s.post + 1]
    const body = m.ready(s)
      ? '<p class="filenote">' + c.outcome(s) + '</p>'
      : '<p>Return ' +
        fmt(m.goal(s)) +
        ' items' +
        (s.post ? ' and reach ' + fmt(m.target(s)) + ' ' + c.subjects[s.post].toLowerCase() : '') +
        '. At this pace, allow ' +
        time(Math.ceil(m.eta(s))) +
        '.</p>'
    dialog(
      next ? 'Next promotion' : 'Universal service',
      body +
        (next
          ? '<p><b>' +
            next[0] +
            '</b> · ' +
            c.summaries[s.post + 1] +
            '</p><p>Replace this office, stations and funds. Keep research, active studies, permanent benefits, games and contracts. Every four excess returns add $1 to your new budget up to ' +
            money(300 * (s.post + 1)) +
            '. Current grant · ' +
            money(m.grant(s)) +
            '.</p>'
          : '') +
        (m.ready(s)
          ? btn(
              next ? 'advance' : 'retire',
              next ? 'Accept promotion' : 'Review retirement',
              'primary wide',
            )
          : '') +
        (m.pending(s) ? btn('file-appeal', 'Resolve a pending appeal', 'sub wide') : '') +
        (s.post && s.book.rank < 3
          ? btn(
              'file-lesson',
              'Finish this file before leaving · ' + s.book.rank + '/3',
              'sub wide',
            )
          : '') +
        (next && m.choices(s).length
          ? btn('retire', 'Compare retirement · ' + d.commissions[m.choices(s)[0]][0], 'sub wide')
          : '') +
        (next ? btn('tab-research', 'Invest funds before transfer', 'sub wide') : '') +
        btn('close', 'Back to work', 'sub wide'),
      'Personnel file',
    )
  }
  if (a === 'advance' && m.promote(s)) {
    navigate('desk')
    feel.promotion(sound)
    toast('Promoted to ' + m.posts[s.post][1] + '!')
  }
  if (a === 'retire') {
    if (['ok', 'hard'].includes(v) && commission === undefined && m.choices(s).length)
      return reviewRetirement()
    if (['ok', 'hard'].includes(v) && !vault.checkpoint(0, s))
      return dialog(
        'Checkpoint unavailable',
        '<p>Export this record and free space before retiring.</p>' +
          btn('export', 'Export record', 'sub wide'),
      )
    if (['ok', 'hard'].includes(v) && m.retire(s, v === 'hard', commission)) {
      navigate('desk')
      feel.promotion(sound)
      feel.retirement(sound)
      toast('A new career begins.')
    } else reviewRetirement()
  }
  if (a === 'funds')
    dialog(
      'Office funds',
      `<p>Each return earns $${fmt(m.rates(s).fee, 2)}. Invest in operations or research. The slowest station has the biggest effect on throughput.</p><p>Fees accrue automatically for up to ${m.limit(s) / 3600} hours away.</p>${btn('tab-research', 'View research' + go, 'primary wide')}`,
    )
  if (a === 'merits')
    dialog(
      'Service merits',
      `<p>Earn merit from contracts and retirement. Permanent benefits stay through every career.</p>${btn('tab-research', 'View benefits' + go, 'primary wide')}`,
    )
  if (a === 'bank')
    dialog(
      'Lost time · ' + time(s.bank),
      `<p>Each ten minutes away recovers at least one minute of extra work, up to your offline limit. Spend it at current rates. ${m.timeFactor(s) > 1 ? 'Return ticket doubles the work.' : ''}</p>` +
        (s.bank >= 1
          ? ['desk', ...(s.job ? ['job'] : [])]
              .map((k) =>
                btn(
                  'spend-' + k,
                  'Use all on ' +
                    (k === 'job' ? 'contract' : 'office') +
                    ' · +' +
                    fmt(
                      k === 'desk'
                        ? m.forecast(s, s.bank * m.timeFactor(s)).n
                        : s.bank * m.timeFactor(s) * m.rates(s, s[k]).speed,
                    ) +
                    ' returns',
                  'primary wide',
                ),
              )
              .join('')
          : ''),
    )
  if (a === 'spend') {
    m.spendTime(s, s.bank, s[v])
    modal.close()
    render()
    toast('Lost time recovered.')
  }
  if (a === 'export' || a === 'backup') {
    const url = URL.createObjectURL(
        new Blob(
          [
            a === 'backup'
              ? localStorage.getItem(
                  key + (v === 'service' ? '.before-service' : '.before-casebook'),
                )
              : JSON.stringify(s),
          ],
          { type: 'application/json' },
        ),
      ),
      link = document.createElement('a')
    link.href = url
    link.download =
      a === 'backup'
        ? v === 'service'
          ? 'bureau-before-service.json'
          : 'bureau-before-casebook.json'
        : 'bureau-record.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }
  if (a === 'import') $('#file').click()
  if (a === 'restore' && preview) {
    if (preserveUnreadable)
      return dialog(
        'Storage full',
        '<p>Free space and reopen the Bureau to protect the unreadable record before restoring.</p>',
      )
    if (!vault.checkpoint(1, s))
      return dialog(
        'Restore paused',
        '<p>There is no space for an undo copy. Your career is unchanged.</p>',
      )
    if (vault.pending()) vault.attach()
    else vault.unlink()
    s = preview
    preview = null
    navigate('desk')
    wake()
  }
  if (a === 'install') {
    if (installer) {
      installer.prompt()
      installer = null
    } else
      dialog(
        'Install the Bureau',
        '<p>Open this page over HTTPS. On iPhone or iPad, open Share in Safari and choose Add to Home Screen. On Android, use Install app or Add to Home screen in the browser menu.</p><p>Open once while connected to cache the game for offline play.</p>',
      )
  }
  save()
}

function wake() {
  const oldDays = s.service.future.stock[2]
  const t = m.tick(s)
  render()
  save()
  if (t.elapsed >= 60 && !modal.open && current < 0) {
    dialog(
      'While you were away',
      paperwork.shiftReport(s, t, oldDays, view.priority(s)),
      'Shift report · ' + m.posts[s.post][0],
    )
    feel.shift(modal, sound)
  }
}
$('#file').onchange = async (e) => {
  try {
    const file = e.target.files[0]
    if (!file) return
    reviewCopy(validate(await file.text()))
  } catch {
    dialog('Unrecognized record', '<p>Your current career is unchanged.</p>')
  }
  e.target.value = ''
}
bindGestures(main, () => (busy || modal.open || current < 0 ? null : active()), gameAction, action)
document.addEventListener('keydown', (e) => {
  if (e.target.matches?.('[data-a="bookmark"]') && ['Enter', ' '].includes(e.key)) {
    e.preventDefault()
    action('bookmark')
  }
})
// The first tap still uses the normal click path. A sustained press files a short stack.
let holdTimer,
  holdButton,
  held = false
function stopStamp() {
  clearTimeout(holdTimer)
  holdButton = null
}
function beginStamp(e) {
  const button = e.target.closest('.stampbtn')
  if (!button || e.button !== 0 || e.isPrimary === false || holdButton) return
  stopStamp()
  holdButton = button
  held = false
  if (e.pointerId !== undefined) {
    e.preventDefault()
    button.setPointerCapture(e.pointerId)
  }
  let count = 0
  function press() {
    if (!button.isConnected || holdButton !== button || modal.open || document.hidden)
      return stopStamp()
    held = true
    action('stamp')
    if (++count < 10) holdTimer = setTimeout(press, 235)
  }
  holdTimer = setTimeout(press, 380)
}
main.addEventListener('pointerdown', beginStamp)
main.addEventListener('mousedown', (e) => {
  if (!e.sourceCapabilities?.firesTouchEvents) beginStamp(e)
})
for (const type of ['mouseup', 'pointerup', 'pointercancel', 'lostpointercapture', 'blur'])
  window.addEventListener(type, stopStamp)
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a]')
  if (el?.dataset.a === 'stamp' && held && (e.detail || e.pointerType)) {
    held = false
    return
  }
  if (el) {
    e.preventDefault()
    action(el.dataset.a)
  }
})
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  installer = e
})
try {
  const raw = localStorage.getItem(key)
  if (raw) {
    try {
      s = validate(raw)
      if (
        !Object.hasOwn(JSON.parse(raw), 'personnel') &&
        !localStorage.getItem(key + '.before-personnel')
      ) {
        try {
          localStorage.setItem(key + '.before-personnel', raw)
        } catch {
          toast('Export a backup in Settings.')
        }
      }
      if (
        !Object.hasOwn(JSON.parse(raw), 'service') &&
        !localStorage.getItem(key + '.before-service')
      ) {
        try {
          localStorage.setItem(key + '.before-service', raw)
        } catch {
          toast('Save backup unavailable. Export a copy in Settings.')
        }
      }
      if (
        !Object.hasOwn(JSON.parse(raw), 'book') &&
        !localStorage.getItem(key + '.before-casebook')
      ) {
        try {
          localStorage.setItem(key + '.before-casebook', raw)
        } catch {
          toast('Save backup unavailable. Export a copy in Settings.')
        }
      }
    } catch {
      try {
        localStorage.setItem(key + '.recovery.' + Date.now(), raw)
      } catch {
        preserveUnreadable = true
        mutedError = true
      }
      const backup = vault.latest(validate)
      if (backup) s = backup
      dialog(
        'Save recovery',
        '<p>' +
          (preserveUnreadable
            ? 'Storage is full. Saving is paused to preserve the unreadable record. Free space and reopen the Bureau.'
            : 'An unreadable record was set aside on this device.') +
          '</p><p>' +
          (backup
            ? 'Loaded the latest valid checkpoint from ' +
              new Date(backup.at).toLocaleString() +
              '.'
            : 'No usable local checkpoints found. Import an exported record to resume.') +
          '</p>' +
          btn('vault', 'Review copies', 'primary wide') +
          btn('export', 'Export current record', 'sub wide'),
      )
    }
  } else s.motion = !matchMedia('(prefers-reduced-motion: reduce)').matches
} catch {
  toast('Could not read local storage.')
}
try {
  const restoreTab = sessionStorage.getItem('bureau.returnTab')
  if (view.tabs.some(([id]) => id === restoreTab)) tab = restoreTab
  sessionStorage.removeItem('bureau.returnTab')
} catch {}
wake()
const applyUpdate = watchUpdates(
  () => current < 0 && !busy && !modal.open && !mutedError,
  () => {
    save()
    try {
      sessionStorage.setItem('bureau.returnTab', tab)
    } catch {}
  },
  toast,
)
setInterval(() => {
  if (!document.hidden && !busy) {
    const tick = m.tick(s)
    live()
    if (tick.finished.length && current < 0) {
      feel.discovery(sound)
      toast(
        tick.finished.map((i) => c.studies[i].name).join(' & ') +
          ' proved.' +
          (exhibits.found(s, 0) ? ' Glove filed.' : ''),
      )
    }
    applyUpdate()
  }
}, 500)
setInterval(() => {
  if (!document.hidden && !busy) save()
}, 5000)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopMail()
    m.tick(s)
    save()
  } else wake()
})
window.addEventListener('pagehide', save)
