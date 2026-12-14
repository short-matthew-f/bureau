import * as director from './director.js'
import * as d from './service.js'
import * as m from './sim.js'
import * as c from './precedents.js'
import { btn, icon, time, fmt, pad, bar } from './ui.js'

const act = (id, label, primary = false, disabled = false) =>
  btn('office-' + id, label, (primary ? 'primary' : 'sub') + ' wide', disabled ? 'disabled' : '')
const eta = (n) => (Number.isFinite(n) ? time(Math.ceil(n)) : 'Paused')
const tag = (body) => '<p class="filenote">' + body + '</p>'
export function commission(s, choice) {
  const options = m.choices(s)
  const i = choice ?? options[0]
  const current = s.post && !s.service.patents[s.post] && !options.includes(s.post)
  const next = current ? s.post : s.post < 7 ? s.post + 1 : 0
  const hint =
    next && !s.service.patents[next]
      ? '<p class="fine">Reach 25% of both ' +
        m.posts[next][0] +
        ' quotas for ' +
        d.commissions[next][0] +
        '. ' +
        d.commissions[next][1] +
        '</p>'
      : ''
  return (
    (i
      ? '<div class="fileblock chosen"><small>Permanent commission · choose one</small><h3>' +
        d.commissions[i][0] +
        '</h3><p>' +
        d.commissions[i][1] +
        '</p>' +
        (options.length > 1
          ? btn('commission', 'Change selection · ' + options.length + ' available', 'link')
          : '') +
        '</div>'
      : '') +
    hint +
    (s.post === 7 && m.ready(s)
      ? tag(
          (s.seals ? 'Tomorrow receives ' : 'Open the Office of Missing Tomorrows with ') +
            (s.book.challenge ? 24 : 12) +
            ' hours of extra production.',
        )
      : '')
  )
}
export function list(s, selected) {
  const choices = m.choices(s)
  return (
    '<p>Reach a quarter of both quotas to qualify. Each retirement grants one permanent commission. Earlier offers stay available while you advance.</p>' +
    d.commissions
      .map((item, i) =>
        !i
          ? ''
          : '<div class="fileblock ' +
            (s.service.patents[i] ? 'chosen' : '') +
            '"><small>' +
            m.posts[i][0] +
            '</small><h3>' +
            item[0] +
            '</h3><p>' +
            item[1] +
            '</p>' +
            (s.service.patents[i]
              ? '<small>Permanent · on file</small>'
              : choices.includes(i)
                ? btn(
                    'commission-' + i,
                    selected === i ? 'Selected' : 'Select for retirement',
                    'wide ' + (selected === i ? 'primary' : 'sub'),
                  )
                : '<small>Awaiting qualification</small>') +
            '</div>',
      )
      .join('')
  )
}
export function priority(s) {
  if (d.publishable(s))
    return [
      d.volume(s.service.future).name,
      'A missing day is ready for publication. Each one adds 3% office speed.',
      'office-future',
      'Publish tomorrow',
    ]
  if (s.post && d.teams(s))
    return [
      d.fields[s.post][0],
      d.teams(s) +
        ' field ' +
        (d.teams(s) === 1 ? 'team is' : 'teams are') +
        ' ready. Choose work for this posting or clear part of a quota.',
      'office-field',
      'Assign team',
    ]
}
export function link(s) {
  const f = s.service.field
  return (
    (s.post && !m.ready(s)
      ? btn(
          'office-field',
          icon('route', 20) +
            '<span><small>Field teams · ' +
            d.teams(s) +
            '/3' +
            (f.speed ? ' · +' + f.speed + '% speed' : '') +
            '</small><b>' +
            d.fields[s.post][0] +
            '</b></span><strong id="teamClock">' +
            (d.teams(s) ? 'Assign' : eta(d.nextTeam(s))) +
            '</strong>',
          'docket serviceLink',
        )
      : '') +
    (s.seals
      ? btn(
          'office-future',
          icon('sun', 20) +
            '<span><small>Missing Tomorrows · ' +
            s.service.future.published +
            ' filed</small><b>' +
            d.volume(s.service.future).name +
            '</b></span><strong id="pressClock">' +
            (d.publishable(s) ? 'Publish' : eta(d.eta(s))) +
            '</strong>',
          'docket serviceLink',
        )
      : '')
  )
}
const reward = (r, q, v, h) =>
  [
    r ? '+' + r / 2 + '% returns' : '',
    q ? '+' + q / 2 + '% service' : '',
    v ? '+' + v + '% speed' : '',
    h ? '+1 capacity' : '',
  ]
    .filter(Boolean)
    .join(' · ')
const deskTime = (s) =>
  m.eta(s) > 86400 * 7 ? 'Upgrade stations next' : eta(m.eta(s)) + ' to quota'
function preview(s, mask) {
  const a = d.assignment(s, mask),
    draft = m.draft(s)
  const credited = m.dispatch(draft, mask)
  let status
  if (m.ready(s)) status = 'Quota met'
  else if (!d.teams(s)) status = 'Next team in ' + eta(d.nextTeam(s))
  else if (a.blocked) status = 'Resolve the conflict'
  else if (a.cost > a.cap) status = 'Over capacity by ' + (a.cost - a.cap)
  else if (!mask) status = 'Choose one or more'
  else if (!credited) status = 'No work left for this selection'
  else if (m.ready(draft)) status = 'Finish this posting'
  else if (m.eta(draft) > 7 * 86400) {
    const cut = 100 * (1 - m.eta(draft) / m.eta(s))
    status = cut >= 0.1 ? 'Dispatch · save ' + fmt(cut) + '% of wait' : 'Dispatch team'
  } else status = 'Dispatch · ' + deskTime(draft)
  return { a, credited, status }
}
function packet(s, mask, dialog) {
  const f = s.service.field,
    { a, credited, status } = preview(s, mask)
  const title = a.title + ' · ' + pad(f.round + 1)
  dialog(
    title,
    '<div class="lesson" id="packet" data-mask="' +
      mask +
      '" data-teams="' +
      d.teams(s) +
      '" data-ready="' +
      m.ready(s) +
      '">' +
      (!f.round ? '<p>' + a.memo + '</p>' : '') +
      '<div class="load"><div class="spread"><b>' +
      a.cost +
      ' / ' +
      a.cap +
      ' ' +
      a.unit +
      '</b><small>' +
      d.teams(s) +
      (d.teams(s) === 1 ? ' team' : ' teams') +
      ' ready</small></div><div class="units">' +
      Array.from(
        { length: a.cap },
        (_, i) => '<i class="' + (i < a.cost ? 'filled' : '') + '"></i>',
      ).join('') +
      '</div></div>' +
      '<p class="answer ' +
      (a.bonus && a.valid ? 'correct' : '') +
      '">' +
      a.rule +
      '</p>' +
      '<div class="picklist">' +
      a.offers
        .map(({ name, n, r, q, v, h }, i) =>
          btn(
            'office-pick-' + (mask ^ (1 << i)),
            '<em>' + n + '</em><b>' + name + '</b><span>' + reward(r, q, v, h) + '</span>',
            'filepick proposal',
            'aria-pressed="' + !!(mask & (1 << i)) + '"',
          ),
        )
        .join('') +
      '</div>' +
      '<div class="forecast"><span>Returns<b>+' +
      fmt(credited?.n || 0) +
      '</b></span><span>Service<b>+' +
      fmt(credited?.q || 0) +
      '</b></span><span>Speed<b>+' +
      (f.speed + (credited ? a.speed : 0)) +
      '%</b></span></div>' +
      (credited && a.seats
        ? '<p class="fine">Next team · ' + (a.cap + 1) + ' ' + a.unit + '</p>'
        : '') +
      act('send-' + mask, status, true, !credited) +
      '<p class="fine"><span id="packet-time">' +
      deskTime(s) +
      '.</span> Teams clear quotas without fees. Speed and capacity last until promotion. Up to three teams wait for you.</p></div>',
    'Field office · ' + c.subjects[s.post],
  )
}
const resources = ['Drafts', 'Histories', 'Tomorrows']
const icons = ['file-search', 'library', 'globe']
const flow = (s) => {
  const t = s.service.future,
    v = d.volume(t)
  return (
    '<div class="pipe">' +
    t.stock
      .map(
        (n, i) =>
          '<div>' +
          icon(icons[i], 20) +
          '<b id="stock' +
          i +
          '">' +
          fmt(n, 2) +
          '</b><small>' +
          resources[i] +
          '</small></div>',
      )
      .join('') +
    '</div>' +
    '<p class="fine">' +
    v.a +
    ' drafts → 1 history &nbsp; · &nbsp; ' +
    v.b +
    ' histories → 1 tomorrow</p>'
  )
}
function press(s, dialog, from = -1) {
  const t = s.service.future,
    v = d.volume(t),
    ready = d.publishable(s)
  const cap = d.capacity(s),
    next = d.output(s, 3600)
  const cards = t.staff
    .map((n, i) =>
      btn(
        'office-shift-' + i + '-' + (from + 1),
        icon(icons[i], 18) +
          '<b>' +
          resources[i] +
          '<small>Up to ' +
          fmt(cap[i]) +
          '/h</small></b><span>' +
          n +
          ' clerks</span><strong>' +
          (next[i] - t.stock[i] >= 0 ? '+' : '') +
          fmt(next[i] - t.stock[i]) +
          '/h</strong>',
        'filepick crew',
        'aria-pressed="' + (from === i) + '"',
      ),
    )
    .join('')
  dialog(
    v.name,
    '<div id="press" data-from="' +
      from +
      '">' +
      tag(v.text) +
      flow(s) +
      bar(t.stock[2], v.cost, 'printbar') +
      act(
        'print',
        (ready ? 'Publish' : 'Need') +
          ' · ' +
          fmt(v.cost) +
          ' tomorrows' +
          (ready ? '' : ' · ' + eta(d.eta(s))),
        true,
        !ready,
      ) +
      '<p class="fine">' +
      (t.published % 4 === 3 && t.published < d.volumes.length * 4
        ? 'Finish the volume for ' +
          (t.published < 32 ? 'a clerk and ' : '') +
          'the ' +
          v.lawName +
          ' law. '
        : '') +
      'Published ' +
      t.published +
      ' · +' +
      t.published * 3 +
      '% office speed.</p>' +
      '<div class="spread"><h3>' +
      d.clerks(t) +
      ' clerks</h3><small>Next hour</small></div><div class="picklist">' +
      cards +
      '</div>' +
      '<p class="fine">' +
      (from === -1
        ? 'Tap a staffed row, then a destination to move one clerk.'
        : 'Moving from ' + resources[from] + '. Tap a destination or tap again to cancel.') +
      '</p>' +
      act('balance', 'Balance for steady production') +
      '<div class="booklinks">' +
      act('machines', 'Machinery') +
      act('laws', 'Laws · ' + (t.law ? d.volumes[t.law - 1][3] : 'None')) +
      '</div>' +
      director.link(t) +
      act('loan', 'Staff exchange · ' + ['Independent', 'Help Tomorrow', 'Help the desk'][t.loan]) +
      '<details class="fine"><summary>How the office works</summary><p>The universe was returned with several days missing. Turn drafts into histories, then histories into tomorrows. Each volume changes the recipe. Reassign staff to spend stockpiles or build machinery. Balance maximizes long-run output.</p><p>All work and inventory survive retirement. Every Universal finish grants 12 hours of production, or 24 on Challenge. Your seals each add 10% capacity.</p></details></div>',
    'Missing Tomorrows · ' +
      (v.index >= d.volumes.length ? 'R' : 'V') +
      pad(v.index + 1) +
      ' · ' +
      ((t.published % 4) + 1) +
      '/4',
  )
}
function machines(s, dialog) {
  const t = s.service.future
  dialog(
    'Machinery',
    '<span id="machines"></span>' +
      flow(s) +
      '<p>Trade stock for 50% more base capacity per clerk at that stage. Equipment survives retirement.</p>' +
      ['Dictation press', 'Index loom', 'Dawn engine']
        .map((name, i) => {
          const cost = d.price(t, i)
          return (
            '<div class="fileblock"><h3>' +
            name +
            ' · ' +
            t.machines[i] +
            '/8</h3><p>' +
            resources[i] +
            ' · ' +
            fmt(d.capacity(s)[i]) +
            '/h capacity</p>' +
            (t.machines[i] === 8
              ? 'Fully upgraded'
              : act(
                  'invest-' + i,
                  'Spend ' + fmt(cost) + ' ' + resources[i].toLowerCase(),
                  true,
                  cost > t.stock[i],
                )) +
            '</div>'
          )
        })
        .join('') +
      act('future', 'Back to production'),
    'Missing Tomorrows',
  )
}
function laws(s, dialog) {
  const t = s.service.future
  dialog(
    'Laws of time',
    '<p>Finish four publications per volume. Switch freely between unlocked laws. One applies at a time.</p>' +
      d.volumes
        .map(([title, , , name, effect], i) =>
          t.published < 4 * (i + 1)
            ? '<p class="fine">Volume ' + (i + 1) + ' · ' + name + ' · ' + effect + '</p>'
            : '<div class="fileblock ' +
              (t.law === i + 1 ? 'chosen' : '') +
              '"><small>' +
              title +
              '</small><h3>' +
              name +
              '</h3><p>' +
              effect +
              '</p>' +
              act('law-' + (i + 1), t.law === i + 1 ? 'In force' : 'Enact', true, t.law === i + 1) +
              '</div>',
        )
        .join('') +
      act('future', 'Back to production'),
    'Missing Tomorrows',
  )
}
export function handle(s, code, dialog, toast) {
  const [, op, arg, prior] = code.split('-'),
    i = Number(arg),
    t = s.service.future
  if (s.seals && director.available(t) && (op === 'trail' || op === 'lead')) {
    if (op === 'lead') director.choose(s, i, Number(prior))
    return director.show(s, dialog, i)
  }
  if (op === 'field' || op === 'pick') return packet(s, i || 0, dialog)
  if (op === 'send') {
    const result = m.dispatch(s, i)
    if (!result) return packet(s, i, dialog)
    const f = s.service.field
    return dialog(
      'Team dispatched',
      tag(
        '+' +
          fmt(result.n) +
          ' returns · +' +
          fmt(result.q) +
          ' ' +
          c.subjects[s.post].toLowerCase(),
      ) +
        '<p>Posting bonus · +' +
        f.speed +
        '% speed · +' +
        f.seats +
        ' capacity</p>' +
        (m.ready(s)
          ? '<p>Both quotas are complete.</p>'
          : d.teams(s)
            ? act('field', 'Assign next team · ' + d.teams(s) + ' ready', true)
            : '<p>Next team in ' + eta(d.nextTeam(s)) + '.</p>') +
        btn('close', 'Back to work', 'wide sub'),
      'Field office · ' + pad(f.round),
    )
  }
  if (!s.seals) return
  if (op === 'shift') {
    const from = Number(prior) - 1
    if (from < 0) return press(s, dialog, t.staff[i] ? i : -1)
    d.move(s, from, i)
  }
  if (op === 'loan') {
    return dialog(
      'Staff exchange',
      '<p>One arrangement stays in force through promotion, retirement and offline shifts. Change it at any time.</p>' +
        [
          ['Independent', 'Both offices work at their usual pace.'],
          ['Help Tomorrow', 'Lend 20% of desk speed for 60% more capacity at every press stage.'],
          ['Help the desk', 'Lend 25% of press capacity for 40% more desk speed.'],
        ]
          .map(([title, desc], j) => {
            const f = m.draft(s)
            f.service.future.loan = j
            return (
              '<div class="fileblock ' +
              (t.loan === j ? 'chosen' : '') +
              '"><h3>' +
              title +
              '</h3><p>' +
              desc +
              '</p><div class="forecast"><span>Desk quota<b>' +
              eta(m.eta(f)) +
              '</b></span><span>Publication<b>' +
              eta(d.eta(f)) +
              '</b></span></div>' +
              act('lend-' + j, t.loan === j ? 'In force' : 'Apply', true, t.loan === j) +
              '</div>'
            )
          })
          .join('') +
        act('future', 'Back to production'),
      'Missing Tomorrows',
    )
  }
  if (op === 'lend' && [0, 1, 2].includes(i)) t.loan = i
  if (op === 'balance') t.staff = d.balance(s)
  if (op === 'print') {
    const v = d.volume(t)
    if (d.publish(s)) {
      const complete = t.published % 4 === 0 && t.published <= d.volumes.length * 4
      return dialog(
        complete ? 'Volume complete' : 'Tomorrow restored',
        tag(v.text) +
          '<p>Publication ' +
          t.published +
          ' · Office speed bonus now +' +
          3 * t.published +
          '%.</p>' +
          (complete
            ? '<p>' +
              (t.published <= 32 ? 'A new clerk joined Drafts. ' : '') +
              'You can now enact <b>' +
              v.lawName +
              '</b>. ' +
              v.benefit +
              '</p>' +
              act('law-' + (v.index + 1), 'Enact ' + v.lawName, true)
            : '') +
          director.link(t) +
          act(
            'future',
            t.published === d.volumes.length * 4 ? 'Begin reprints' : 'Read the next claim',
            !complete,
          ),
        'Office of Missing Tomorrows',
      )
    }
  }
  if (op === 'law' && i >= 1 && i <= d.volumes.length && t.published >= 4 * i) t.law = i
  if (op === 'laws') return laws(s, dialog)
  if (op === 'invest' && d.invest(s, i)) toast('Machinery upgraded.')
  if (op === 'machines' || op === 'invest') return machines(s, dialog)
  return press(s, dialog)
}
export function live(s, modal, dialog) {
  const packetView = modal.querySelector('#packet')
  if (packetView) {
    const button = packetView.querySelector('.primary')
    if (
      Number(packetView.dataset.teams) !== d.teams(s) ||
      String(m.ready(s)) !== packetView.dataset.ready
    ) {
      const top = modal.scrollTop
      packet(s, +packetView.dataset.mask, dialog)
      modal.scrollTop = top
    } else {
      const { credited, status, a } = preview(s, +packetView.dataset.mask)
      button.textContent = status
      button.disabled = !credited
      const nums = packetView.querySelectorAll('.forecast b')
      nums[0].textContent = '+' + fmt(credited?.n || 0)
      nums[1].textContent = '+' + fmt(credited?.q || 0)
      nums[2].textContent = '+' + (s.service.field.speed + (credited ? a.speed : 0)) + '%'
      packetView.querySelector('#packet-time').textContent = deskTime(s) + '.'
    }
  }
  const t = s.service.future,
    pressView = modal.querySelector('#press')
  if (!pressView && !modal.querySelector('#machines')) return
  t.stock.forEach((n, i) => {
    modal.querySelector('#stock' + i).textContent = fmt(n, 2)
    const invest = modal.querySelector('[data-a="office-invest-' + i + '"]')
    if (invest) invest.disabled = n < d.price(t, i)
  })
  if (pressView) {
    const next = d.output(s, 3600)
    pressView
      .querySelectorAll('.crew strong')
      .forEach(
        (el, i) =>
          (el.textContent = (next[i] >= t.stock[i] ? '+' : '') + fmt(next[i] - t.stock[i]) + '/h'),
      )
    const button = pressView.querySelector('.primary'),
      ready = d.publishable(s),
      v = d.volume(t)
    button.disabled = !ready
    button.textContent =
      (ready ? 'Publish' : 'Need') +
      ' · ' +
      fmt(v.cost) +
      ' tomorrows' +
      (ready ? '' : ' · ' + eta(d.eta(s)))
    pressView.querySelector('#printbar').style.width =
      Math.min(100, (100 * t.stock[2]) / v.cost) + '%'
  }
}
