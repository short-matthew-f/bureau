import { icon, btn, fmt, money, time, go } from '../ui.js'
import { games, newCase, play, stars } from '../cases.js'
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
} from '../play.js'
import { moving, timeline } from '../motion.js'
import * as feel from '../feedback.js'
import { victory, sortScene, flightScene, foldersScene, portraitScene } from '../scenes.js'
import { nightShift, invest, postOffice, mailDelay, upgrades, price } from '../mail.js'
import { bindGestures } from '../touch.js'
import { completeCase, department, allowance } from './model.js'
export function departments(s, { save, sound, dialog, toast, leave, tick }) {
  const $ = (selector) => document.querySelector(selector),
    main = $('#main'),
    modal = $('#modal')
  const { chime } = sound
  let current = -1,
    busy = false,
    undo = []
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

  function render() {
    main.innerHTML =
      current < 0 ? '' : playView(active(), undo.length, s.postal, running, !!practice)
  }
  function navigate(id = -1) {
    if (modal.open) modal.close()
    stopMail()
    current = id
    practice = null
    undo = []
    document.body.classList.toggle('inCase', id >= 0)
    $('#works').hidden = id >= 0
    main.hidden = id < 0
    if (id >= 0) {
      if (!s.games[id] || (id === 1 && !s.games[id].blocks && !s.games[id].steps)) {
        s.games[id] = newCase(id, s.wins[id])
        if (s.lastMoves) s.lastMoves[id] = null
      } else if (s.lastMoves?.[id]) undo = [s.lastMoves[id]]
      if (id === 2) s.games[id].pace = s.postal.pace ?? 0
    }
    render()
    if (id < 0) leave()
    window.scrollTo(0, 0)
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
    const pending = turns.at(-1) ?? active().dir
    if (d != null && Math.abs(pending - d) === 2 && !timer) {
      stopMail()
      active().note = 'Turn left or right first. You can’t reverse into your tail.'
      render()
      return
    }
    if (d != null && d !== pending && Math.abs(pending - d) !== 2 && turns.length < 2) turns.push(d)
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
    if (g.end === 'won' && s.caseLimit) {
      s.caseTimes[id] = [...s.caseTimes[id], Date.now()].slice(-5)
    }
    const { wait, label: status } = allowance(s, id)
    const next = (label) =>
      wait
        ? '<p>Five levels complete. ' + status + '.</p>'
        : btn('game-' + id, label + (status ? ' · ' + status : ''), 'primary wide')
    if (g.night && g.end === 'won') {
      const idx = [12, 48, 96].indexOf(g.level)
      const times = s.postal.times
      times[idx] = Math.min(times[idx] || Infinity, g.steps)
      navigate()
      dialog(
        'Night mail delivered',
        `<p>Several letters arrived yesterday. The clocks have been notified.</p><div class="receipt">${g.steps} streets · Best ${times[idx]}</div>` +
          next('Resume day shift') +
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
        const award = completeCase(s, id, true)
        if (id === 2) {
          s.postal.ink += g.bonus
          s.postal.delivered += g.score
        }
        reward = `+${fmt(award.n)} returns &nbsp; +${money(award.pay)}<br>+0.5% permanent office speed${id === 2 ? '<br>+' + g.bonus + ' postmarks' : ''}${s.job ? '<br>Contract advanced' : ''}`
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
      navigate()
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
    ${next((again ? 'Resume level ' : 'Next level · ') + (s.wins[id] + 1) + go)}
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
        ['clue', 'exclude', 'claim', 'pin', 'trim', 'rewind'].includes(act) ||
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
        if (g.id === 1 && act === 'fly') await flightScene({ ...old, aim: [x, y] }, sound, fx)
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
        if (g.end === 'won' && [3, 8].includes(g.id)) await victory(g, sound)
        else if (g.end === 'won' && [4, 5, 7].includes(g.id)) await timeline(220)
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

  function action(code) {
    if (busy) return
    tick()
    const [a, v, w, n] = code.split('-'),
      i = Number(v)
    if (a === 'g') return gameAction(v, Number(w), Number(n))
    if (a === 'close') modal.close()
    if (a === 'game' && department(s, i)) {
      const { wait, label: status } = allowance(s, i)
      if (wait) {
        dialog(
          games[i][2],
          '<p>Five wins in the last hour. ' +
            status +
            '. Other games have their own limits.</p>' +
            btn('tab-departments', 'Departments', 'primary wide'),
          'On break',
        )
        return
      }
      navigate(i)
    }
    if (a === 'tab') navigate()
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
          (g.edition < 3 || (g.id === 1 && !g.blocks)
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
            ? btn(
                'level-' + s.wins[current],
                'Resume level ' + (s.wins[current] + 1),
                'primary wide',
              )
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
      completeCase(s, current, false)
      navigate()
      toast('Case put aside.')
    }

    save()
  }
  bindGestures(
    main,
    () => (busy || modal.open || current < 0 ? null : active()),
    gameAction,
    action,
  )
  document.addEventListener('keydown', (e) => {
    if (e.target.matches?.('[data-a="bookmark"]') && ['Enter', ' '].includes(e.key)) {
      e.preventDefault()
      action('bookmark')
    }
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && running) {
      stopMail()
      render()
    }
  })
  return {
    action,
    get playing() {
      return current >= 0 || busy
    },
  }
}
