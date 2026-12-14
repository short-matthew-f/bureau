import * as m from './sim.js'
import * as view from './view.js'
import { icon, btn, fmt, money, time, go } from './ui.js'
import { games, newCase, play, arc } from './cases.js'
import { playView, carousel } from './play.js'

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
  d.games.forEach((g, i) => {
    if (g === null) return
    if (
      g.id !== i ||
      g.end ||
      g.level !== d.wins[i] ||
      !int(g.start, 4294967295) ||
      (g.n != null && !int(g.n, 7))
    )
      throw Error()
    const sample = newCase(i, g.level, g.start)
    if (g.n !== sample.n || !int(g.seed, 4294967295)) throw Error()
    for (const [name, v] of Object.entries(sample))
      if (typeof v !== typeof g[name] || (Array.isArray(v) && !Array.isArray(g[name])))
        throw Error()
    if (sample.b instanceof Array && g.b.length !== sample.b.length) throw Error()
    if (i === 1 && !list(g.aim, 2, 100)) throw Error()
    playView(g, false)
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
 <p class="fine">Bureau of Lost &amp; Found · v1.0<br>${fmt(Math.floor(s.lifetime))} lifetime returns · ${m.limit(s) / 3600}h offline limit</p>`,
    'Personnel file',
  )
}
function render() {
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
    current >= 0 ? playView(s.games[current], undo.length) : view.heading(s, tab) + content[tab](s)
  priorityKey = view.priority(s)[2]
  if (focus && !modal.open)
    document.querySelector('[data-a="' + focus + '"]')?.focus({ preventScroll: true })
}
function navigate(dest, id = -1) {
  $('#toast').classList.remove('on')
  if (modal.open) modal.close()
  tab = dest
  current = id
  undo = []
  if (id >= 0) {
    s.last = id
    s.games[id] ??= newCase(id, s.wins[id])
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
function report(g) {
  const won = g.end === 'won'
  if (won) {
    const award = m.finish(s, g.id, true)
    navigate('departments')
    dialog(
      'Case closed',
      `<p>${games[g.id][0]} · Case ${g.level + 1} solved.</p><div class="receipt">+${fmt(award.n)} returns &nbsp; +${money(award.pay)}<br>+0.5% permanent office speed</div><p>${s.job ? 'Your contract also advanced. ' : ''}The next case is ready when you are.</p>${btn('game-' + g.id, 'Next case' + go, 'primary wide')}${btn('tab-desk', 'Return to desk', 'sub wide')}`,
      'Filed successfully',
    )
    if (m.milestones.includes(s.wins[g.id])) {
      modal.querySelector('.receipt').innerHTML +=
        `<br>Mastery · ${m.specialties[g.id][0]} +${fmt(m.specialties[g.id][1] * 100)}%`
    }
    chime(880)
  } else {
    g.end = null
    g.stuck = true
    dialog(
      'Review this case',
      `<p>You can undo the last move, try this case again or file your partial work for a small payment.</p>${btn('undo', 'Undo last move', 'primary wide', undo.length ? '' : 'disabled')}${btn('restart', 'Restart case', 'sub wide')}${btn('partial', 'File partial work', 'sub wide')}`,
      games[g.id][0],
    )
  }
}
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
async function gameAction(act, x, y) {
  if (busy || current < 0) return
  // Keep the previous move valid on disk if a page is closed mid-animation.
  const g = structuredClone(s.games[current])
  if (g.stuck) {
    report(g)
    return
  }
  if (act === 'dir' && current === 1) {
    const [a, b] = g.aim
    act = 'aim'
    y = Math.min(60, Math.max(5, b + [-2, 0, 2, 0][x]))
    x = Math.min(96, Math.max(12, a + [0, 2, 0, -2][x]))
  }
  if (act !== 'hint' && act !== 'aim' && act !== 'select') {
    undo.push(s.games[current])
    if (undo.length > 64) undo.shift()
  }
  busy = true
  try {
    if (act === 'launch' && s.motion) {
      const svg = $('#sky'),
        ball = svg.lastElementChild.previousElementSibling
      for (const [px, py] of arc(g.aim).filter((_, i) => i % 2 === 0)) {
        ball.setAttribute('cx', px)
        ball.setAttribute('cy', py)
        await wait(12)
      }
    }
    play(g, act, x, y)
    const frames = g.frames
    delete g.frames
    if (s.motion && frames)
      for (const f of frames.slice(0, 6)) {
        $('.carousel').outerHTML = carousel({ ...g, ...f })
        chime(470)
        await wait(165)
      }
    s.games[current] = g
    if (g.end) report(g)
    if (current >= 0) render()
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
  if (a === 'undo' && undo.length) {
    modal.close()
    s.games[current] = undo.pop()
    render()
  }
  if (a === 'restart') {
    modal.close()
    s.games[current] = newCase(current, s.wins[current], s.games[current].start)
    undo = []
    render()
  }
  if (a === 'partial') {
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
      `<p>Your staff worked for ${time(t.dt)}${t.elapsed > t.dt ? ' (offline limit)' : ''}.</p><div class="receipt">+${fmt(t.n)} returns<br>+${money(t.pay)} in fees<br>+${time(t.gained)} lost time</div>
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
let start,
  swiped = -Infinity
document.addEventListener('pointerdown', (e) => {
  if (current === 0 || current === 4)
    start = e.target.closest('.carousel,.foundry')
      ? { x: e.clientX, y: e.clientY, i: Number(e.target.closest('[data-index]')?.dataset.index) }
      : null
})
document.addEventListener('pointerup', (e) => {
  if (!start || busy || modal.open) return
  const a = start
  start = null
  const dx = e.clientX - a.x,
    dy = e.clientY - a.y
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 19) return
  const d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0
  swiped = performance.now()
  if (current === 4) gameAction('dir', d)
  if (current === 0 && Number.isInteger(a.i)) {
    const to = a.i + [-7, 1, 7, -1][d]
    if (to >= 0 && to < 49) gameAction('swap', a.i, to)
  }
})
document.addEventListener('click', (e) => {
  if (performance.now() - swiped < 150) return
  const el = e.target.closest('[data-a]')
  if (el) {
    e.preventDefault()
    action(el.dataset.a)
  }
  const field = e.target.closest('#sky')
  if (field && current === 1) {
    const box = field.getBoundingClientRect()
    gameAction(
      'aim',
      Math.min(96, Math.max(12, Math.round(((e.clientX - box.left) * 100) / box.width))),
      Math.min(60, Math.max(5, Math.round(((e.clientY - box.top) * 68) / box.height))),
    )
  }
})
document.addEventListener('keydown', (e) => {
  const d = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(e.key)
  if (!modal.open && [1, 4, 8].includes(current) && d >= 0) {
    e.preventDefault()
    action('g-dir-' + d)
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
wake()
setInterval(() => {
  if (!document.hidden && !busy) {
    m.tick(s)
    live()
  }
}, 500)
setInterval(() => {
  if (!document.hidden && !busy) save()
}, 5000)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    m.tick(s)
    save()
  } else wake()
})
window.addEventListener('pagehide', save)
if ('serviceWorker' in navigator)
  navigator.serviceWorker.register('./sw.js').catch(() => toast('Offline cache unavailable.'))
