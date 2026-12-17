import { scope, costs, requirement } from './patents.js'
import * as m from './model.js'
import { nextStudy, ready } from './records.js'
import { games, genres } from '../cases.js'
import { icon, money, time } from '../ui.js'

const rooms = [2, 0, 3, 4, 5]
// Bits 0–5 track room plans and 6–10 track studies and the first report.
const reform = 1 << 11
const firstGames = 1 << 12
const byRoom = (room) => games.flatMap((_, i) => (m.caseGates[i] === room ? [i] : []))
const kinds = (ids) => ids.map((i) => games[i][2]).join(' · ')
const open = (s) => games.flatMap((_, i) => (m.department(s, i) ? [i] : []))
const unread = (s) => open(s).filter((i) => !(s.seenCases & (1 << i)))
const mask = (ids) => ids.reduce((n, i) => n | (1 << i), 0)
const locked = (s, room) => !m.department(s, byRoom(room)[0])
const available = (s, i) =>
  !m.fitted(s, i) && !m.requirement(s, i, 0) && s.cash >= m.cashFor(i, 0, s)

export function gameHint(s, room) {
  if (!rooms.includes(room) || !locked(s, room)) return ''
  return ' Unlocks ' + kinds(byRoom(room)) + '.'
}

export function caseButton(s, el) {
  el.hidden = !m.active(s)
  if (el.hidden) return
  const count = unread(s).length
  const playable = open(s).length
  const label = count
    ? `Cases, ${count} new game${count === 1 ? '' : 's'}`
    : playable
      ? 'Cases'
      : 'Cases, how to unlock games'
  if (el.getAttribute('aria-label') === label) return
  el.setAttribute('aria-label', label)
  el.classList.toggle('new', !!count)
  el.innerHTML = count
    ? `Cases <b>${count}</b>`
    : icon(playable ? 'folders' : 'lock', 16) + ' Cases'
}

function preview(s, room, button) {
  const pressFirst = (room === 2 || room === 0) && !m.fitted(s, 1)
  const id = pressFirst ? 1 : room
  let step = m.requirement(s, id, 0)
  const cost = m.cashFor(id, 0, s)
  if (!m.visible(s, id)) {
    if (id === 3) step = `Reach ${m.gate(s, 60)} returns`
    if (id === 4) step = 'Fit Railway and two of Press, Index and Mail'
    if (id === 5) step = 'Fit Index, Mail and Lab, then make 120 rail connections'
  } else if (id === 4 && s.study) step = 'Research underway · ' + time(Math.ceil(s.study.left))
  else if (!step)
    step = cost ? 'Choose either fitting · ' + money(cost) : 'Authorize either plan for free'
  const title = `<span class="case-title">${kinds(byRoom(room))}<small>${pressFirst ? 'Press → ' + m.short[room] : m.short[room]} · ${step}</small></span>`
  return m.visible(s, id)
    ? button('branch', title, available(s, id), id)
    : `<div class="case-locked">${title}${icon('lock', 16)}</div>`
}

export function caseList(s, button) {
  const fresh = unread(s)
  const ids = [...fresh, ...open(s).filter((i) => !fresh.includes(i))]
  const pending = rooms
    .filter((room) => locked(s, room))
    .sort((a, b) => Number(available(s, b)) - Number(available(s, a)))
  const list = ids
    .map((i) => {
      const [, , kind] = games[i]
      const tag = fresh.includes(i) ? '<b class="case-new">New</b>' : ''
      return button(
        'game',
        `<span class="case-title">${tag}${kind} · Level ${s.wins[i] + 1}<small>${genres[i]}${s.caseLimit ? ' · ' + m.allowance(s, i).label : ''}</small></span>`,
        false,
        i,
      )
    })
    .join('')
  const next = pending.shift()
  const more = pending.length
    ? `<details class="case-more"><summary>More ways to unlock games</summary>${pending.map((room) => preview(s, room, button)).join('')}</details>`
    : ''
  s.nudges |= firstGames
  s.seenCases |= mask(ids)
  s.announcedCases |= s.seenCases
  return list + (next === undefined ? '' : '<h3>Unlock next</h3>' + preview(s, next, button) + more)
}

// Each fitting and study gets one invitation. Only a new game can interrupt another hint.
function invitations(s) {
  const items = []
  if (m.reformable(s))
    items.push({
      bit: reform,
      title: 'Reform ready',
      detail: 'Review your next office',
      cmd: 'review',
    })
  if (
    s.career &&
    s.patents.some(
      (r, i) => r.length < 8 && s.book.seals >= costs[r.length] && !requirement(s, i, r.length),
    )
  )
    items.push({
      bit: 1 << (13 + Math.min(s.career, 3) + scope(s)),
      title: 'Patents available',
      detail: s.book.seals + ' Seals · View machines',
      cmd: 'engineering',
    })
  for (const id of [1, ...rooms]) {
    if (!available(s, id) || (id !== 1 && !locked(s, id))) continue
    const cost = m.cashFor(id, 0, s)
    const n = byRoom(id).length
    items.push({
      bit: 1 << id,
      title: m.short[id] + ' plans ready',
      detail:
        (cost ? money(cost) : 'Free') +
        ' · ' +
        (id === 1 ? 'First press upgrade' : `Unlock ${n} game${n === 1 ? '' : 's'}`),
      cmd: 'branch',
      id,
    })
  }
  if (m.fitted(s, 1) && !open(s).length && !available(s, 2) && !s.book.region) {
    items.push({
      bit: firstGames,
      title: 'Your first two games',
      detail: 'Mail · ' + money(m.cashFor(2, 0, s)) + ' for either fitting',
      cmd: 'cases',
    })
  }
  const a = s.registry
  if (m.visible(s, 6) && ready(s) && (a.level < 4 || !a.forecast)) {
    items.push({
      bit: 1 << (6 + a.level),
      title: a.level === 4 ? 'Report ready' : 'Study ready',
      detail: nextStudy(a)[0],
      cmd: 'registry',
    })
  }
  return items
}

export function notices(s, el, save) {
  let current,
    remaining = 0,
    quiet = 0
  function clear() {
    current = null
    el.hidden = true
    el.parentElement.classList.remove('notifying')
    quiet = 20000
  }
  function show(item) {
    document.getElementById('toast').classList.remove('on')
    current = item
    remaining = 8500
    el.hidden = false
    el.parentElement.classList.add('notifying')
    el.innerHTML = `<span>${item.title}<small>${item.detail}</small></span>${icon('chevron-right', 16)}`
    save()
  }
  // Count only visible half-second ticks. A night-shift report or game can stay open indefinitely.
  function tick() {
    const fresh = unread(s).filter((i) => !(s.announcedCases & (1 << i)))
    if (fresh.length) {
      s.announcedCases |= mask(fresh)
      const n = fresh.length
      return show({
        cmd: 'cases',
        title: n === 1 ? 'New game in Cases' : `${n} new games in Cases`,
        detail: n <= 2 ? kinds(fresh) : 'Tap to see your games',
      })
    }
    if (current) {
      remaining -= 500
      if (remaining <= 0 && document.activeElement !== el) clear()
      return
    }
    if (quiet > 0) {
      quiet -= 500
      return
    }
    if (document.querySelector('#toast.on')) return
    const item = invitations(s).find((item) => !(item.bit & s.nudges))
    if (item) {
      s.nudges |= item.bit
      show(item)
    }
  }
  function visit(cmd, id) {
    if (current?.cmd === cmd && (cmd !== 'branch' || id === current.id)) clear()
  }
  function refresh() {
    if (s.nudges & reform && !m.reformable(s)) s.nudges &= ~reform
    if (!current) return
    if (!current.bit ? !unread(s).length : !invitations(s).some((i) => i.bit === current.bit))
      clear()
  }
  return {
    tick,
    visit,
    refresh,
    get active() {
      return current
    },
  }
}
