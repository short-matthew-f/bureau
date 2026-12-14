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
  carousel,
  manual,
  levelMap,
  postalPanel,
  stats,
  advice,
  starsHTML,
  sky,
} from './play.js'
import { trajectory } from './routes.js'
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
let sound, notice, installer, preview
let budget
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
    (d.job && (!check(d.job) || !int(d.job.id, 5))) ||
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
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(s))
  } catch {
    if (!mutedError) toast('Storage unavailable. Export a copy in Settings.')
    mutedError = true
  }
}
function chime(hz = 440) {
  if (!s.sound || !window.AudioContext) return
  sound ??= new AudioContext()
  if (sound.state === 'suspended') sound.resume()
  const o = sound.createOscillator(),
    a = sound.createGain(),
    t = sound.currentTime
  o.frequency.value = hz
  o.type = 'sine'
  a.gain.setValueAtTime(0.045, t)
  a.gain.exponentialRampToValueAtTime(0.0001, t + 0.15)
  o.connect(a)
  a.connect(sound.destination)
  o.start()
  o.stop(t + 0.16)
}
function dialog(title, body, tag = 'Bureau notice') {
  modal.innerHTML = `<div class="spread"><small>${tag}</small>${btn('close', icon('x'), 'link', 'aria-label="Close"')}</div><h2 id="modal-title">${title}</h2>${body}`
  if (!modal.open) modal.showModal()
}
function settings() {
  dialog(
    'Settings',
    `<p>Office records are saved automatically on this device. Export a copy to transfer your career.</p>
 ${btn('toggle', 'Sound effects <b>' + (s.sound ? 'On' : 'Off') + '</b>', 'sub spread wide')}
 ${btn('motion', 'Motion <b>' + (s.motion ? 'On' : 'Off') + '</b>', 'sub spread wide')}
 <hr>${btn('export', 'Export record' + icon('download'), 'sub spread wide')}
 ${btn('import', 'Import record' + icon('upload'), 'sub spread wide')}
 <hr>${btn('install', 'Install app' + icon('plus'), 'primary spread wide')}
 <p class="fine">Bureau of Lost &amp; Found · v${release}${navigator.serviceWorker ? ' · Auto-update on open' : ''}<br>${fmt(Math.floor(s.lifetime))} lifetime returns · ${m.limit(s) / 3600}h offline limit</p>`,
    'Personnel file',
  )
}
function render() {
  document.body.classList.toggle('inCase', current >= 0)
  document.body.classList.toggle('still', !s.motion)
  const focus = document.activeElement?.dataset.a
  const nav = $('nav')
  nav.innerHTML = view.tabs
    .map(([id, label, ico]) =>
      btn('tab-' + id, icon(ico, 19) + label, '', id === tab ? 'aria-current="page"' : ''),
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
function live() {
  if (current >= 0) return
  const set = (id, value) => {
    const el = document.getElementById(id)
    if (el) el.textContent = value
  }
  const fill = (id, val) => {
    const el = document.getElementById(id)
    if (el) el.style.width = Math.min(100, val * 100) + '%'
  }
  const o = s.desk
  set('stampValue', '+' + fmt(m.stampValue(s)))
  set('cash', money(o.cash))
  set('done', fmt(Math.floor(o.done)))
  set('toward', fmt(Math.floor(o.done)))
  fill('careerbar', o.done / m.goal(s))
  for (const el of document.querySelectorAll('[data-cost]'))
    el.disabled = +el.dataset.cost > (el.dataset.type === 'j' ? s.job : o).cash
  if (s.job) {
    set('jcash', money(s.job.cash))
    set('jdone', fmt(Math.floor(s.job.done)))
    fill('jobbar', s.job.done / m.jobs[s.job.id][3])
    if ($('#collect')) $('#collect').disabled = !m.fulfilled(s)
  }
  if (tab === 'desk') {
    const next = view.priority(s)[2]
    if (next !== priorityKey) {
      $('#priority').innerHTML = view.priorityCard(s)
      priorityKey = next
    }
    const q = m.best(s)
    set('eta', time(Math.ceil((q.cost - o.cash) / m.rates(s).money)))
  }
}
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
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
    score = g.score
  const moving = play(g, 'dir', turns.shift() ?? g.dir, s.postal.ranks)
  if (score !== g.score) chime(710)
  if (!moving || g.end) {
    stopMail()
    if (g.end) report(g)
    else {
      chime(155)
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
    if (score !== g.score)
      bump($('.objective b'), [{ scale: 1.25, color: '#b84521' }, { scale: 1 }])
    timer = setTimeout(mailBeat, mailDelay(g))
  }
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
    ;[523, 659, 784, 1047].forEach((v, i) => setTimeout(() => chime(v), i * 85))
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
function bump(el, frames, ms = 200) {
  if (s.motion) el?.animate(frames, { duration: ms, easing: 'ease-out' })
}
async function animateMove(g, old, x, y) {
  if (!s.motion) return
  const cells = document.querySelectorAll('#surface [data-cell]')
  if (g.id === 0 && (g.frames || g.note.startsWith('Make a line'))) {
    const [a, b] = Number.isInteger(y) ? [x, y] : [old.sel, x]
    if (a !== b && cells[a] && cells[b]) {
      const invalid = !g.frames
      for (const [i, j] of [
        [a, b],
        [b, a],
      ]) {
        const from = cells[i].getBoundingClientRect(),
          to = cells[j].getBoundingClientRect()
        const there = { translate: `${to.x - from.x}px ${to.y - from.y}px`, zIndex: 3 }
        bump(
          cells[i],
          invalid ? [{ translate: '0' }, there, { translate: '0' }] : [{ translate: '0' }, there],
          invalid ? 180 : 95,
        )
      }
      await wait(invalid ? 180 : 90)
    }
  }
  if (g.frames) {
    for (const [j, f] of g.frames.slice(0, 8).entries()) {
      $('.carousel').outerHTML = carousel({ ...g, ...f })
      if (f.stops?.length) {
        const items = document.querySelectorAll('.gem')
        for (const [index, stop] of f.stops.entries()) {
          const from = items[f.origins[index]].getBoundingClientRect(),
            to = items[stop].getBoundingClientRect()
          const dx = from.left - to.left,
            dy = from.top - to.top
          const ticket = document.createElement('span')
          ticket.className = 'dispatch'
          ticket.textContent = 'P'
          items[stop].append(ticket)
          items[stop].style.zIndex = 6
          bump(
            ticket,
            [
              { translate: dx + 'px ' + dy + 'px', rotate: '-15deg' },
              { translate: dx / 2 + 'px ' + (dy / 2 - 24) + 'px', scale: 1.25 },
              { translate: '0 0', rotate: '10deg' },
            ],
            200,
          )
        }
        chime(988)
        await wait(195)
      }
      chime(440 * 1.12 ** j)
      await wait(130)
      document.querySelectorAll('.gem').forEach((el, i) => {
        if (f.drop[i] && !f.gone.includes(i))
          bump(
            el,
            [{ transform: 'translateY(0)' }, { transform: 'translateY(' + 100 * f.drop[i] + '%)' }],
            110,
          )
      })
      await wait(105)
    }
  }
  if (g.fx?.tracks) {
    for (const [a, b] of g.fx.tracks) {
      const start = cells[a].getBoundingClientRect(),
        end = cells[b].getBoundingClientRect()
      bump(
        cells[a],
        [
          { transform: 'none' },
          { transform: `translate(${end.x - start.x}px,${end.y - start.y}px)` },
        ],
        110,
      )
    }
    await wait(100)
  }
  if (g.fx?.clear?.length) {
    for (const j of g.fx.placed) {
      cells[j].classList.add('pack' + ((Number.isInteger(y) ? y : old.sel) + 1))
      cells[j].insertAdjacentHTML('beforeend', '<i></i>')
    }
    for (const j of g.fx.clear) cells[j].classList.add('clearing')
    chime(790)
    if (g.score - old.score > 1) setTimeout(() => chime(988), 55)
    if (old.leftClip && !g.leftClip) setTimeout(() => chime(1185), 105)
    await wait(180)
  }
  if (g.id === 9 && g.score > old.score) {
    old.b.forEach((v, i) => {
      if (v === x) cells[i].classList.add('found')
    })
    await wait(210)
  }
}
async function gameAction(act, x, y) {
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
    if (act === 'fly' && s.motion) {
      g.aim = [x, y]
      $('#surface').innerHTML = sky(g)
      const pod = $('#pod')
      const parcels = [...document.querySelectorAll('.delivery.caught')]
      for (const [px, py] of trajectory(g).filter((_, i) => i % 3 === 0)) {
        pod.setAttribute('transform', `translate(${px} ${py})`)
        for (const el of parcels) {
          const center = el.transform.baseVal[0].matrix
          if (px >= center.e - 1 && !el.classList.contains('delivered')) {
            el.classList.add('delivered')
            chime(650 + px * 4)
          }
        }
        await wait(13)
      }
    }
    play(g, act, x, y)
    if (
      g.steps !== old.steps ||
      ['clue', 'exclude', 'pin', 'trim', 'rewind'].includes(act) ||
      (g.id === 8 && act === 'trace')
    ) {
      undo.push(old)
      if (undo.length > 100) undo.shift()
    }
    if (!g.frames)
      chime(
        g.score > old.score
          ? 680
          : g.note && g.steps === old.steps
            ? 195
            : 400 + (g.steps % 5) * 28,
      )
    await animateMove(g, old, x, act === 'send' ? x : y)
    const fx = g.fx
    delete g.frames
    delete g.fx
    putGame(g)
    if (g.end) report(g)
    if (current >= 0) {
      const aimFocus = document.activeElement?.id === 'sky',
        focus = document.activeElement?.dataset.a,
        offset = $('.cluelist')?.scrollTop
      $('#surface').innerHTML = field(g)
      if (offset) $('.cluelist').scrollTop = offset
      if (g.evidence?.length) $('.cluelist .evidence')?.scrollIntoView({ block: 'nearest' })
      $('#caseStats').innerHTML = stats(g)
      $('.cue').textContent = g.note || advice(g, false)
      $('[data-a="undo"]').disabled = !undo.length
      if (aimFocus && !modal.open) $('#sky')?.focus({ preventScroll: true })
      if (focus && !modal.open) $('[data-a="' + focus + '"]')?.focus({ preventScroll: true })
      if (g.id === 3 && old.b[x] !== g.b[x])
        bump(
          document.querySelectorAll('.track')[x],
          [
            { transform: act === 'reverse' ? 'rotate(90deg)' : 'rotate(-90deg)' },
            { transform: 'rotate(0)' },
          ],
          150,
        )
      if (g.id === 5 && act === 'mark')
        bump($('[data-mark="' + (x * g.n + y) + '"] svg'), [{ scale: 1.32 }, { scale: 1 }])
      if (g.id === 9 && g.score > old.score) bump($('.crowd'), [{ opacity: 0.6 }, { opacity: 1 }])
      if (g.id === 7 && g.steps > old.steps) {
        const el = $('[data-crate="' + x + '"]'),
          box = g.boxes[x],
          delta = (old.boxes[x].p - box.p) / box.step
        if (act !== 'drag')
          bump(el, [
            {
              transform:
                'translate' + (box.step === 1 ? 'X' : 'Y') + '(' + (delta * 100) / box.len + '%)',
            },
            { transform: 'none' },
          ])
      }
      for (const j of fx?.merges || fx?.placed || [])
        bump($('[data-cell="' + j + '"]'), [{ scale: '.9' }, { scale: '1.1' }, { scale: '1' }])
      if (g.score > old.score || (g.id === 3 && g.steps > old.steps))
        bump($('.objective b'), [
          { color: '#d44924', scale: '1.16' },
          { color: '#173e36', scale: '1' },
        ])
      if (fx?.fresh != null)
        bump($('[data-cell="' + fx.fresh + '"]'), [{ scale: '.15' }, { scale: '1' }])
    }
    save()
  } finally {
    busy = false
  }
}
function reviewRetirement() {
  dialog(
    s.post === 7 && m.ready(s) ? 'Everything accounted for' : 'Voluntary retirement',
    `<p>Receive <b>${m.award(s)} merit</b> and start again at the Municipal Office. You give up this posting, its funds and career research.</p><p>Keep permanent benefits, games, mastery, contracts and lost time.</p>${btn('retire-ok', 'Retire for ' + m.award(s) + ' merit', 'primary wide')}${btn('close', 'Keep this posting', 'sub wide')}`,
    'Service record',
  )
  if (s.post === 7 && m.ready(s) && s.seals < 3)
    modal
      .querySelector('p')
      .insertAdjacentHTML(
        'afterend',
        '<p><b>New universal seal</b> · +25% permanent speed. From the Planetary Bureau onward, future targets will be ×' +
          m.workload(s.seals + 1) +
          ' the original quotas.</p>',
      )
}
function action(code) {
  if (busy) return
  const [a, v, w] = code.split('-'),
    i = Number(v)
  m.tick(s)
  if (a === 'g') {
    gameAction(v, Number(w), Number(code.split('-')[3]))
    return
  }
  if (!['sound', 'toggle'].includes(a)) chime(365)
  if (a === 'tab') navigate(v)
  if (a === 'game') navigate('departments', i)
  if (a === 'close') modal.close()
  if (a === 'settings') settings()
  if (a === 'motion') {
    s.motion = !s.motion
    settings()
    render()
  }
  if (a === 'sound' || a === 'toggle') {
    s.sound = !s.sound
    chime()
    render()
    if (a === 'toggle') settings()
  }
  if (a === 'stamp') {
    const { n } = m.stamp(s)
    const el = document.createElement('b')
    el.textContent = (s.taps % 10 ? '' : 'Triple! ') + '+' + fmt(n)
    el.className = 'stamped'
    $('.deskart').append(el)
    setTimeout(() => el.remove(), 720)
    bump(
      $('.stampbtn svg'),
      [{ translate: '0 -6px' }, { translate: '0 4px' }, { translate: '0 0' }],
      140,
    )
    if (s.taps % 10 === 0) chime(774)
    live()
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
  if (a === 'upgrade') {
    const o = w === 'job' ? s.job : s.desk
    if (m.upgrade(s, o, i)) {
      render()
      toast(m.stations[i][0] + ' upgraded to level ' + o.l[i])
    }
  }
  if (a === 'policy') {
    const o = s[v]
    dialog(
      'Office policy',
      `<p>${v === 'desk' ? m.directives[s.post] : 'Your main office keeps its current policy.'}</p>` +
        m.policies
          .map((p, k) => {
            const draft = { ...o, policy: k },
              r = m.rates({ ...s, [v]: draft }, draft)
            return btn(
              'set-' + k + '-' + v,
              `<span>${p} <small>${fmt(r.speed, 2)} returns/sec · $${fmt(r.money, 2)}/sec</small></span>${o.policy === k ? icon('check') : ''}`,
              'wide sub spread',
            )
          })
          .join(''),
    )
  }
  if (a === 'plan') {
    const o = s[v]
    budget = [0.5, 1].map((share) => m.plan(s, v, share))
    dialog(
      'Bulk upgrades',
      `<p>Prioritize affordable upgrades with the biggest increase in returns per dollar. Keep any unspent funds.</p>` +
        budget
          .map(({ levels, cost, rate }, k) =>
            btn(
              'fund-' + k + '-' + v,
              `<span>${k ? 'Full' : 'Half'} budget · ${money(cost)} <small>${levels.map((n, j) => m.stations[j][0] + ' ' + n).join(' · ')}<br>${fmt(rate, 2)} returns/sec</small></span>${go}`,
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
    if (o.cash >= p.cost) {
      o.cash -= p.cost
      o.l = p.levels
      modal.close()
      render()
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
    render()
  }
  if (a === 'promote' || a === 'career') {
    const next = m.posts[s.post + 1]
    const p = next
      ? 'Return ' +
        fmt(m.goal(s)) +
        ' items to become ' +
        next[1] +
        ' at the ' +
        next[0] +
        '.</p><p><b>New office rule</b> ' +
        m.directives[s.post + 1]
      : 'Complete this assignment to earn the highest retirement award.'
    dialog(
      next ? 'Next promotion' : 'Universal service',
      `<p>${p}</p><p>Each promotion replaces your current office, stations and cash. Keep your research, games, permanent benefits and contract.</p>
  ${m.ready(s) ? btn(next ? 'advance' : 'retire', next ? 'Accept promotion' : 'Review retirement', 'primary wide') : btn('close', 'Back to work', 'primary wide')}`,
      'Personnel file',
    )
  }
  if (a === 'advance' && m.promote(s)) {
    navigate('desk')
    toast('Promoted to ' + m.posts[s.post][1] + '!')
  }
  if (a === 'retire') {
    if (v === 'ok' && m.retire(s)) {
      navigate('desk')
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
      `<p>Each ten minutes away recovers at least one minute of extra work, up to your offline limit. Spend it at current rates.</p>` +
        (s.bank >= 1
          ? ['desk', ...(s.job ? ['job'] : [])]
              .map((k) =>
                btn(
                  'spend-' + k,
                  'Use all on ' +
                    (k === 'job' ? 'contract' : 'office') +
                    ' · +' +
                    fmt(s.bank * m.rates(s, s[k]).speed) +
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
  if (a === 'export') {
    const url = URL.createObjectURL(new Blob([JSON.stringify(s)], { type: 'application/json' })),
      link = document.createElement('a')
    link.href = url
    link.download = 'bureau-record.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }
  if (a === 'import') $('#file').click()
  if (a === 'restore' && preview) {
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
  const t = m.tick(s)
  render()
  save()
  if (t.elapsed >= 60 && !modal.open && current < 0) {
    dialog(
      'While you were away',
      `<p>Your staff worked for ${time(t.dt)}${t.elapsed > t.dt ? ' (offline limit)' : ''}.</p><div class="receipt">+${fmt(t.n)} returns<br>+${money(t.pay)} in fees<br>+${time(t.gained)} lost time${t.ink >= 1 ? '<br>+' + fmt(t.ink) + ' postmarks' : ''}</div>
  <p>${m.ready(s) ? 'Your next posting is ready.' : s.job ? 'Your contract office worked the same hours.' : 'All earnings have been filed.'}</p>${btn('close', 'Continue' + go, 'primary wide')}`,
      'Shift report',
    )
  }
}
$('#file').onchange = async (e) => {
  try {
    const file = e.target.files[0]
    if (!file) return
    preview = validate(await file.text())
    dialog(
      'Replace this career?',
      `<p>Load ${m.posts[preview.post][0]} with ${m.totalWins(preview)} solved cases? This will overwrite this device’s record.</p>${btn('restore', 'Replace record', 'primary wide')}`,
    )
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
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a]')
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
    } catch {
      localStorage.setItem(key + '.recovery.' + Date.now(), raw)
      toast('Unreadable save. A recovery copy was kept in local storage.')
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
    m.tick(s)
    live()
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
