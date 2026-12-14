import * as special from './assignments.js'
import * as m from './sim.js'
import * as c from './precedents.js'
import * as d from './service.js'
import { btn, go, icon, fmt, time, money } from './ui.js'

export const rate = (n) => fmt(60 * n, 1) + '/min'
export function percent(s) {
  if (m.ready(s)) return 'Ready'
  const fraction = Math.min(s.desk.done / m.goal(s), s.post ? s.book.progress / m.target(s) : 1)
  return Math.floor(100 * fraction) + '%'
}
export function change(n, s, key, i) {
  if (Math.abs(n) < 1e-9 && key === 'desk' && i === 1) {
    if (s.post === 2) return 'Higher fees'
    if ([0, 1].some((k) => c.running(s.book, k))) return 'Faster study'
  }
  if (Math.abs(n) < 1e-9) return 'Capacity only'
  return (n > 0 ? '+' : '−') + rate(Math.abs(n))
}
export function duration(seconds) {
  if (seconds >= 86400)
    return Math.floor(seconds / 86400) + 'd ' + Math.floor((seconds % 86400) / 3600) + 'h'
  return time(Math.ceil(seconds))
}
function difference(now, after) {
  const diff = Math.ceil(now) - Math.ceil(after)
  return diff > 0 ? 'Save ' + duration(diff) : diff < 0 ? 'Adds ' + duration(-diff) : 'Same finish'
}
export function eta(s, key) {
  if (key === 'desk') return m.eta(s)
  const o = s.job,
    r = m.rates(s, o)
  return Math.max(
    0,
    (m.jobs[o.id][3] - o.done) / r.speed,
    o.id === 6 ? (800 - o.links) / r.service : 0,
  )
}
export function forecastLine(s, key, edits) {
  const f = { ...s, [key]: { ...s[key], ...edits } }
  const after = eta(f, key)
  return duration(after) + ' left · ' + difference(eta(s, key), after)
}
// Project on a private office, including any studies already running and the
// expert-order transition. Show the result even while saving for the purchase.
export function option(s, key, i) {
  const o = s[key],
    f = m.draft(s)
  if (key === 'job') f.job = structuredClone(o)
  const study = i > 2,
    cost = study ? c.studies[i - 3].cost : m.quote(s, o, i).cost
  f[key].cash += cost
  if (!(study ? c.begin(f, i - 3, true) : m.upgrade(f, f[key], i))) return null
  const now = m.rates(s, o),
    r = m.rates(f, f[key])
  const wait = study ? c.remaining(f, i - 3) : 0
  const final = study ? m.forecast(f, wait + 0.001).rate : r.speed
  const before = eta(s, key),
    after = eta(f, key)
  const critical = key === 'desk' && Math.abs(now.capacities[i] - now.speed) < 1e-7
  const label = study ? c.studies[i - 3].name : m.stations[i][0]
  const note = study
    ? 'For ' +
      duration(wait) +
      ', returns run at ' +
      rate(r.speed) +
      '. Then ' +
      label.toLowerCase() +
      ' bring the rate to ' +
      rate(final) +
      '.'
    : r.speed < now.speed - 1e-9
      ? 'This breaks Solar alignment. Use Bulk to check a balanced set.'
      : Math.abs(r.speed - now.speed) < 1e-9
        ? 'More room at ' +
          label +
          '. ' +
          m.stations[r.tight][0] +
          ' still limits returns to ' +
          rate(now.speed) +
          '.' +
          (r.fee > now.fee
            ? ' Fees rise to $' + rate(r.money) + '.'
            : after < before
              ? ' The extra clerk will finish research sooner.'
              : '')
        : 'Returns rise from ' +
          rate(now.speed) +
          ' to ' +
          rate(r.speed) +
          '. Income rises to $' +
          rate(r.money) +
          '.'
  return {
    i,
    label,
    icon: study ? (i === 3 ? 'tag' : 'package-check') : m.stations[i][1],
    cost,
    before,
    after,
    note,
    sub: study ? duration(wait) + ' study' : critical ? 'Limits returns' : 'Level ' + o.l[i],
    delta: change(final - now.speed, s, key, i) + (study ? ' later' : ''),
  }
}
export function options(s, key) {
  const choices = [0, 1, 2]
  if (key === 'desk') {
    if (s.book.files[0] === null) choices.push(3)
    if (s.post && s.book.files[1] === null) choices.push(4)
  }
  return choices.map((i) => option(s, key, i)).filter(Boolean)
}
export function compare(s, key, i, dialog) {
  const items = options(s, key)
  const plan = items.find((item) => item.i === i) ?? items[0]
  dialog(
    'Compare plans',
    '<section id="compare" data-key="' +
      key +
      '" data-choice="' +
      plan.i +
      '">' +
      '<div class="spread"><b>' +
      (key === 'job' ? 'Contract' : 'Office') +
      ' funds</b><b id="planCash">' +
      money(s[key].cash) +
      '</b></div>' +
      '<div class="picklist">' +
      items
        .map((t) =>
          btn(
            'compare-' + t.i + '-' + key,
            icon(t.icon, 19) +
              '<b>' +
              t.label +
              '<small>' +
              t.sub +
              '</small></b><span>' +
              money(t.cost) +
              '<small>' +
              t.delta +
              '</small></span>',
            'filepick planPick',
            'aria-pressed="' + (t.i === plan.i) + '"',
          ),
        )
        .join('') +
      '</div>' +
      '<div class="outlook"><small>Time to ' +
      (key === 'job' ? 'completion' : s.post === 7 ? 'final report' : 'promotion') +
      '</small><div class="spread"><b id="planEta"></b><strong id="planDiff"></strong></div><p id="planNote"></p></div>' +
      btn(
        plan.i >= 3 ? 'file-begin-' + (plan.i - 3) : 'buy-' + plan.i + '-' + key,
        '',
        'primary wide spread',
        'id="approve"',
      ) +
      '<p class="fine">At current staffing, with no further purchases.</p></section>',
    'Budget review · ' + (key === 'job' ? 'Contract' : m.posts[s.post][0]),
  )
  liveCompare(s, plan)
}
export function liveCompare(s, plan) {
  const el = document.querySelector('#compare')
  if (!el) return
  const { key, choice } = el.dataset
  if (!plan) {
    for (const row of el.querySelectorAll('.planPick')) {
      const item = option(s, key, +row.dataset.a.split('-')[1])
      if (!item) continue
      row.querySelector('b small').textContent = item.sub
      row.querySelector('span small').textContent = item.delta
    }
  }
  const t = plan ?? option(s, key, +choice)
  const confirm = el.querySelector('#approve')
  if (!t) {
    confirm.disabled = true
    return
  }
  const diff = s[key].cash - t.cost
  const text = (id, v) => {
    const node = el.querySelector('#' + id)
    if (node.textContent !== v) node.textContent = v
  }
  text('planCash', money(s[key].cash))
  text('planEta', duration(t.before) + ' → ' + duration(t.after))
  text('planDiff', difference(t.before, t.after))
  text('planNote', t.note)
  confirm.disabled = diff < 0
  const label =
    t.i >= 3
      ? 'Study & apply'
      : t.i === 1 && !s.post && key === 'desk'
        ? 'Hire clerk'
        : 'Upgrade ' + t.label
  const html =
    '<span>' +
    label +
    ' · ' +
    money(t.cost) +
    '</span><span>' +
    (diff < 0 ? 'Need $' + fmt(Math.ceil(-diff)) : money(diff) + ' left') +
    '</span>'
  if (confirm.innerHTML !== html) confirm.innerHTML = html
}

// Forecast a repeatable route without touching the player's save. Reach the
// same fraction of both quotas, even if the next career has different quotas.
export function nextCareer(s, choice, hard = false) {
  const f = structuredClone(s)
  if (!m.retire(f, hard, choice)) return null
  const opening = {
    desk: structuredClone(f.desk),
    post: f.post,
    rate: m.rates(f).speed,
    research: [...f.research],
    seals: f.seals,
  }
  let seconds = 0
  const proportion = Math.min(1, s.desk.done / m.goal(s)),
    service = Math.min(1, s.book.progress / m.target(s))
  while (f.post <= s.post) {
    if (!f.post) c.begin(f, 0, true)
    if (f.post && f.book.mode !== 2) f.book.mode = f.book.best[f.post] === 3 ? 2 : 1
    const last = f.post === s.post
    const quota = m.goal(f) * (last ? proportion : 1),
      target = m.target(f) * (last ? service : 1)
    // Reinvest at entry and every three hours. An attended promotion can
    // happen as soon as both quotas clear. No credit for future game wins.
    for (;;) {
      while (m.research(f, 0, true)) {
        /* Spend only the preview's merit balance. */
      }
      if (m.pending(f)) m.resolveAppeal(f, f.post === 7 ? 1 : 2)
      m.research(f, 0)
      const plan = m.plan(f, 'desk')
      f.desk.cash -= plan.cost
      f.desk.l = plan.levels
      const left = m.eta(f, quota, target)
      const dt = Math.min(10800, left + 0.001)
      m.tick(f, f.at + dt * 1000)
      seconds += dt
      if (last && left <= 10800) return { ...opening, seconds }
      if (m.ready(f)) break
      if (seconds >= 30 * 86400) return { ...opening, seconds: Infinity }
    }
    if (!m.promote(f)) return { ...opening, seconds: Infinity }
  }
  return { ...opening, seconds: 0 }
}
export function retirement(s, choice) {
  const f = nextCareer(s, choice)
  if (!f) return ''
  const row = (name, a, b) =>
    '<div><span>' + name + '</span><span>' + a + '</span><b>' + b + '</b></div>'
  const base = m.fresh(0)
  base.post = f.post
  const gain = m.rates(base).speed
  const repeat = f.seconds === Infinity ? 'Over 30 days' : '~' + duration(f.seconds)
  return (
    '<div class="serviceReview">' +
    '<div class="spread"><small>Retirement award</small><b>+' +
    m.award(s) +
    ' merit</b></div>' +
    '<div class="ledger">' +
    row('', 'Current', 'Next start') +
    row('Posting', m.posts[s.post][0].split(' ')[0], m.posts[f.post][0].split(' ')[0]) +
    row('Station levels', s.desk.l.join(' / '), f.desk.l.join(' / ')) +
    row('Funds', money(s.desk.cash), money(f.desk.cash)) +
    row('Return rate', rate(m.rates(s).speed), rate(f.rate)) +
    row('Carbon copies', s.research[0], f.research[0]) +
    row('Merit', fmt(s.medals), fmt(s.medals + m.award(s))) +
    '</div>' +
    '<details class="estimate"><summary>Regain progress · ' +
    repeat +
    '</summary><p>Time to regain your share of both quotas on Standard. Assumes immediate promotions, spending merit on Institutional memory, repeating known training, opening branches and buying Carbon copies and Bulk every three hours. Excludes games, new contracts, field teams and Lost Time.</p><p>Opening rate · ' +
    fmt(f.rate / gain, 2) +
    '× an unmodified office at the same posting.</p></details></div>'
  )
}

export function indicators(s) {
  return {
    desk: m.ready(s) || m.pending(s) || (!m.ready(s) && !!s.post && d.teams(s) === 3),
    contracts: m.fulfilled(s),
    research: d.publishable(s) || m.choices(s).length > 0,
  }
}
export function readyLine(s, primary) {
  const tasks = []
  function add(code, label, ico) {
    if (code !== primary) tasks.push(btn(code, icon(ico, 16) + label, 'pendingLink'))
  }
  if (m.fulfilled(s)) add('tab-contracts', 'File contract', 'clipboard-list')
  if (s.post && !m.ready(s) && d.teams(s))
    add('office-field', 'Teams ' + d.teams(s) + '/3', 'route')
  if (d.publishable(s)) add('office-future', 'Publish', 'globe')
  return tasks.length ? '<div class="readyLine">' + tasks.join('') + '</div>' : ''
}

export function shiftReport(s, t, oldDays, priority) {
  const [title, , code, label] = priority
  const check = (name, from, to, total) =>
    '<div class="shiftQuota"><div class="spread"><b>' +
    name +
    '</b><span>' +
    fmt(Math.floor(to)) +
    ' / ' +
    fmt(total) +
    '</span></div><div class="bar"><i data-from="' +
    Math.min(1, Math.max(0, from / total)) +
    '" data-to="' +
    Math.min(1, to / total) +
    '" style="width:' +
    Math.min(100, (to / total) * 100) +
    '%"></i></div></div>'
  const stats = [
    ['Returns', t.n],
    ['Fees', t.pay],
    ['Lost time', t.gained],
  ]
  const lines = [
    special.ready(s.special) ? 'Special assignment ready to file' : '',
    t.bought ? t.bought + ' station upgrades · ' + money(t.spent) : '',
    t.signed ? 'Contract accepted by delegation' : '',
    ...t.finished.map(
      (i) => c.studies[i].name + ' proved · ' + (s.book.order === i ? 'in force' : 'filed'),
    ),
    s.job &&
      (m.fulfilled(s)
        ? 'Contract ready to file'
        : 'Contract · ' + fmt(Math.floor(s.job.done)) + ' returns on file'),
    s.post && !m.ready(s) && d.teams(s) ? 'Field teams ready · ' + d.teams(s) + '/3' : '',
    s.seals
      ? 'Missing Tomorrows · +' +
        fmt(s.service.future.stock[2] - oldDays, 2) +
        (d.publishable(s) ? ' · ready to publish' : '')
      : '',
    t.ink >= 1 ? 'Postmarks · +' + fmt(t.ink) : '',
    t.bypass >= 1 ? fmt(Math.floor(t.bypass)) + ' items skipped Claims' : '',
    t.packed >= 1 ? fmt(Math.floor(t.packed)) + ' parcels saved' : '',
  ].filter(Boolean)
  return (
    '<section class="shiftReport"><div class="spread"><small>' +
    time(t.dt) +
    ' worked' +
    (t.elapsed > t.dt ? ' · offline limit' : '') +
    '</small>' +
    (m.ready(s) || m.fulfilled(s) || t.finished.length
      ? '<b class="inkMark">' +
        (m.ready(s) ? 'Quota met' : m.fulfilled(s) ? 'Contract met' : 'Proved') +
        '</b>'
      : '') +
    '</div>' +
    '<div class="shiftStats">' +
    stats
      .map(
        ([name, n], i) =>
          '<div><small>' +
          name +
          '</small><b data-total="' +
          n +
          '">' +
          shiftNumber(n, i) +
          '</b></div>',
      )
      .join('') +
    '</div>' +
    check('Returns', s.desk.done - t.n, s.desk.done, m.goal(s)) +
    (s.post
      ? check(c.subjects[s.post], s.book.progress - t.service, s.book.progress, m.target(s))
      : '') +
    (m.ready(s) ? '<p class="filenote">' + c.outcome(s) + '</p>' : '') +
    (lines.length
      ? '<div class="shiftNotes">' +
        lines.map((line) => '<div>' + icon('circle-check', 15) + line + '</div>').join('') +
        '</div>'
      : '') +
    '<small>Next · ' +
    title +
    '</small>' +
    btn(code, label + go, 'primary spread wide') +
    btn('close', 'Back to work', 'sub wide') +
    '</section>'
  )
}
export function shiftNumber(n, i) {
  return '+' + (i === 0 ? fmt(Math.floor(n)) : i === 1 ? money(n) : time(n))
}
