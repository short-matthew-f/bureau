import * as extra from './service-desk.js'
import * as c from './precedents.js'
import * as m from './sim.js'
import { icon, bar, go, btn, time, money, fmt, pad, amount } from './ui.js'
const num = (n) => fmt(Math.floor(n + 1e-7))
const pace = (n) => fmt(n * 60, 1) + '/min'
const remaining = (s, i) => time(Math.ceil(c.remaining(s, i)))
const orderName = (b) => c.studies[b.order]?.name || 'Standard checks'
const profile = (s) => c.modes[s.post][s.book.mode][0]
const note = (t) => '<p class="filenote">' + t + '</p>'
const row = (title, description, body = '', selected = false) =>
  `<div class="fileblock ${selected ? 'chosen' : ''}"><h3>${title}</h3><p>${description}</p>${body}</div>`
const action = (id, label, primary = false, disabled = false) =>
  btn('file-' + id, label, (primary ? 'primary' : 'sub') + ' wide', disabled ? 'disabled' : '')
const pay = (s, id, label, cost, style = 'primary') =>
  btn(
    'file-' + id,
    label + ' · ' + money(cost),
    style + ' wide',
    'data-cost="' + cost + '" ' + (s.desk.cash < cost ? 'disabled' : ''),
  )
const outstanding = (s) =>
  [0, 1]
    .filter((i) => c.running(s.book, i))
    .sort((i, j) => c.remaining(s, i) - c.remaining(s, j))[0]
const clock = (s) => time(Math.ceil(m.eta(s)))
export function checkpoint(s) {
  if (m.ready(s)) return 'Quota met'
  if (m.eta(s) < 7 * 86400) return clock(s) + ' to quota'
  const q = m.best(s)
  if (q.cost <= s.desk.cash) return 'Bulk upgrades available'
  return 'Upgrade in ' + time(Math.ceil((q.cost - s.desk.cash) / m.rates(s).money))
}
export function priority(s) {
  const b = s.book,
    p = s.post,
    r = m.rates(s),
    active = outstanding(s)
  if (m.ready(s))
    return p === 7
      ? ['Everything accounted for', c.outcome(s), 'retire', 'Final report']
      : ['Promotion ready', c.outcome(s), 'promote', 'Review promotion']
  if (m.fulfilled(s))
    return [
      'Contract complete',
      'Your temporary office has finished its assignment.',
      'tab-contracts',
      'File contract',
    ]
  if (m.pending(s))
    return [
      c.appeals[p][0],
      'Visiting staff can clear a backlog now or help the rest of this career.',
      'file-appeal',
      'Hear appeal',
    ]
  if (active !== undefined)
    return [
      c.studies[active].name,
      amount('studyEta', remaining(s, active)) +
        ' left. ' +
        (b.auto[active]
          ? 'Staff will apply this ruling when proved.'
          : 'Staff will wait for approval.'),
      'file-cabinet',
      'Instructions',
    ]
  if (!p && b.files.every((v) => v === null) && s.desk.l[1] === 1) {
    if (s.desk.done < 12)
      return [
        'One glove, left',
        'Stamp a few returns or let the clerks work. Look for a pattern at 12.',
        'file-intro',
        'Inspect claim',
      ]
    return [
      'The glove is back',
      'Same glove. Same tag. Hire another clerk or investigate the labels?',
      'file-compare',
      'Compare plans',
    ]
  }
  if (p && b.rank < 3)
    return [
      c.names[p],
      c.summaries[p],
      'file-lesson',
      p === 7 ? 'Rule on claim' : 'Train staff · ' + b.rank + '/3',
    ]
  const dispatch = extra.priority(s)
  if (dispatch) return dispatch
  if (b.order < 0)
    return [
      'Two matching labels',
      Math.round(r.pair * 100) + '% of items arrive in pairs. Decide what that proves.',
      'file-cabinet',
      'Review evidence',
    ]
  const other = 1 - b.order,
    f = m.draft(s)
  f.book.order = other
  if (m.rates(f).speed > r.speed + 1e-7)
    return [
      c.studies[other].name,
      'This ruling would raise returns from ' +
        pace(r.speed) +
        ' to ' +
        pace(m.rates(f).speed) +
        '.',
      'file-cabinet',
      'Review ruling',
    ]
  if (p && b.progress < m.target(s) && s.desk.done >= m.goal(s))
    return [
      c.subjects[p] + ' outstanding',
      'The return quota is met. Check your service rate before filing.',
      'file-orders',
      'Compare plans',
    ]
  const q = m.best(s)
  if (q.cost <= s.desk.cash)
    return [
      'Room to grow',
      m.stations[r.tight][0] + ' sets the pace. Review a batch of improvements.',
      'plan-desk',
      'Bulk upgrades',
    ]
  return [
    m.stations[r.tight][0] + ' at capacity',
    'Next improvement in ' +
      amount('eta', time(Math.ceil((q.cost - s.desk.cash) / r.money))) +
      '. Staff are working.',
    'file-cabinet',
    'Review rules',
  ]
}
export function panel(s) {
  const b = s.book,
    p = s.post,
    active = outstanding(s)
  const line = (id, ico, label, title) =>
    btn(
      'file-' + id,
      icon(ico, 21) +
        '<span><small>' +
        label +
        '</small><b>' +
        title +
        '</b></span>' +
        icon('chevron-right', 16),
      'docket',
    )
  return `<section class="agenda"><div class="sectiontop"><h2>Standing orders</h2><small id="officeETA">${checkpoint(s)}</small></div><div class="paper">
 ${p ? line('orders', 'workflow', c.subjects[p], profile(s) + (m.rates(s).automated ? ' · quota met' : '')) : line('compare', 'file-search', 'Claim M–01', c.names[0])}
 ${line('cabinet', 'book-open', active === undefined ? 'Evidence · ' + Math.round(c.pairs(s) * 100) + '% paired' : 'Studying ' + c.studies[active].name, orderName(b))}
 ${p && b.rank < 3 ? line('lesson', 'graduation-cap', 'File ' + pad(p + 1) + ' · ' + b.rank + '/3', c.names[p]) : line('archive', 'archive', 'Career ' + (s.careers + 1) + ' · ' + b.best.reduce((a, n) => a + n, 0) + '/23', 'Archive & benefits')}
 ${extra.link(s)}</div></section>`
}
function compare(s) {
  const b = s.book
  if (b.files[0] !== null || s.desk.l[1] > 1) return cabinet(s)
  const cost = m.quote(s, s.desk, 1).cost
  function option(title, desc, change, button) {
    const project = (seconds) =>
      num(
        m.forecast(s, seconds, (f) => {
          f.desk.cash += cost + 125
          change(f)
        }).n,
      )
    return row(
      title,
      desc,
      '<div class="forecast"><span>2 min <b>' +
        project(120) +
        '</b></span><span>10 min <b>' +
        project(600) +
        '</b></span></div>' +
        button,
    )
  }
  return [
    'The glove is back',
    note('The same left glove has applied for a monthly rail pass.') +
      '<p>Compare projected returns without further purchases. You can take the other path later.</p>' +
      option(
        'Hire a clerk',
        'Increase approvals now and speed up studies.',
        (f) => m.upgrade(f, f.desk, 1),
        pay(s, 'hire', 'Hire clerk', cost),
      ) +
      option(
        'Investigate matching tags',
        'Lend a clerk for one minute. Then paired items automatically skip Claims.',
        (f) => c.begin(f, 0, true),
        pay(s, 'begin-0', 'Investigate & apply', 125),
      ),
  ]
}
function cabinet(s) {
  const b = s.book
  let body =
    '<p>' +
    Math.round(c.pairs(s) * 100) +
    '% arrive in pairs. Choose one ruling at a time. Switching is free.</p>' +
    note(
      c.used(b) +
        ' of ' +
        c.slots(b) +
        ' spaces in use. Clerks and space return when a study finishes.',
    )
  for (const [i, t] of c.studies.entries()) {
    const f = m.draft(s)
    f.book.order = i
    let controls
    if (c.known(b, i))
      controls = action(
        'rule-' + i,
        b.order === i ? 'In force' : 'Apply ruling',
        b.order !== i,
        b.order === i,
      )
    else if (c.running(b, i))
      controls =
        bar(b.files[i], t.seconds, 'studyBar' + i) +
        '<p>' +
        amount('studyTime' + i, remaining(s, i)) +
        ' remaining</p>' +
        action('auto-' + i, b.auto[i] ? 'Will apply · Tap to hold' : 'Will hold · Tap to apply')
    else if (c.used(b) + t.size > c.slots(b))
      controls = '<p>Wait for a free drawer or expand below.</p>'
    else
      controls =
        '<p>' +
        t.size +
        ' spaces · ' +
        remaining(s, i) +
        ' · −' +
        t.load +
        ' base approvals/min</p>' +
        pay(s, 'begin-' + i, 'Study & apply', t.cost) +
        pay(s, 'hold-' + i, 'Study & hold', t.cost, 'sub')
    body += row(t.name + ' · ' + pace(m.rates(f).speed), t.text, controls, b.order === i)
  }
  body +=
    '<p class="fine">Forecasts use current staffing. The last study set to apply takes precedence.</p>'
  if (c.slots(b) === 3) body += pay(s, 'expand', 'Add two spaces this career', 220)
  return ['Evidence cabinet', body]
}
function orders(s) {
  const b = s.book
  return [
    c.subjects[s.post],
    '<p>' +
      c.summaries[s.post] +
      '</p>' +
      note(
        'Promotion needs both returns and ' +
          c.subjects[s.post].toLowerCase() +
          '. Compare current rates per minute and time to both goals.',
      ) +
      c.modes[s.post]
        .map(([name, , , desc], i) => {
          const f = m.draft(s)
          f.book.mode = i
          const r = m.rates(f),
            locked = i === 2 && b.rank < 3
          return row(
            name,
            desc + (i === 2 ? ' Switch to volume automatically at the service goal.' : ''),
            '<div class="forecast"><span>Returns <b>' +
              fmt(r.speed * 60) +
              '</b></span><span>' +
              c.subjects[s.post] +
              ' <b>' +
              fmt(r.service * 60) +
              '</b></span></div>' +
              action(
                locked ? 'lesson' : 'mode-' + i,
                locked
                  ? 'Unlock · ' + b.rank + '/3'
                  : (b.mode === i ? 'In force' : 'Apply') + ' · ' + clock(f),
                !locked && i !== b.mode,
                i === b.mode,
              ),
            i === b.mode,
          )
        })
        .join(''),
  ]
}
const fieldIcons = ['tag', 'route', 'library', 'globe', 'map', 'send', 'workflow', 'key-round']
function lesson(s, mask) {
  const b = s.book,
    p = s.post,
    t = c.exercise(s, mask)
  if (!t) return orders(s)
  const rail = t.line
    ? `<div class="trainline"><div class="spread">${t.line[0]}${icon('arrow-right')}${t.line[1]}</div><div class="seats">${Array.from({ length: 6 }, (_, i) => '<i class="' + (i < t.seats ? 'occupied' : '') + '"></i>').join('')}</div></div>`
    : ''
  const grid = t.grid
    ? '<div class="districts">' +
      t.grid
        .map(
          ([n, need], j) =>
            `<span class="${n === need ? 'right' : n > need ? 'over' : ''}"><small>${String.fromCharCode(65 + j)}</small><b>${n} / ${need}</b></span>`,
        )
        .join('') +
      '</div>'
    : ''
  const picks = t.options
    .map(([name, info], j) => {
      const on = Boolean(mask & (1 << j))
      return btn(
        'file-pick-' + j + '-' + mask,
        icon(on ? 'circle-check' : fieldIcons[p], 18) +
          '<b>' +
          name +
          '</b><span>' +
          info +
          '</span>',
        'filepick',
        'aria-pressed="' + on + '"',
      )
    })
    .join('')
  const hint = t.single ? 'Choose one.' : 'Tap to select or remove.'
  return [
    t.title,
    `<div class="lesson"><p>${t.prompt}</p>${rail}<small>${t.detail}</small>${grid}<div class="picklist">${picks}</div>
 <p class="answer ${t.ok ? 'correct' : ''}" aria-live="polite">${mask ? t.feedback : hint}</p>${action('certify-' + mask, b.rank === 2 ? 'Authorize ' + c.modes[p][2][0] : 'File & continue', true, !t.ok)}
 <p class="fine">Each new finding adds 2% permanent office speed. Three unlock ${c.modes[p][2][0]}. Staff keep working either way.</p></div>`,
    c.names[p] + ' · ' + (b.rank + 1) + ' / 3',
  ]
}
function archive(s) {
  const b = s.book,
    total = b.best.reduce((a, n) => a + n, 0)
  const gallery = c.names
    .map(
      (name, i) =>
        `<div class="archiveRow">${icon(fieldIcons[i], 17)}<span>${i <= s.post || b.best[i] ? name : m.posts[i][0]}</span><b>${b.best[i]} / ${i ? 3 : 2}</b></div>`,
    )
    .join('')
  return [
    'Casebook',
    note(
      total + ' of 23 findings · +' + 2 * total + '% permanent speed. Each finding counts once.',
    ) +
      gallery +
      '<p class="fine">Branch bonus this career · +' +
      m.network(s) * 12 +
      '%</p><hr>' +
      action('benefits', 'Permanent abilities · ' + s.medals + ' merit', true) +
      '<h3 class="archiveTitle">Universal endings</h3>' +
      c.endings
        .slice(1)
        .map(
          (title, i) =>
            '<p>' +
            icon(b.ending & (1 << i) ? 'circle-check' : 'lock', 16) +
            ' ' +
            (b.ending & (1 << i)
              ? title
              : ['Assign all three claims', 'Release some claims', 'Release every claim'][i]) +
            '</p>',
        )
        .join('') +
      (b.history.length
        ? '<hr><h3>Recent careers</h3>' +
          b.history
            .map(([post, end, mode, earned, career, n]) =>
              row(
                'Career ' + career + ' · ' + earned + ' merit',
                (end ? c.endings[end] : m.posts[post][0]) +
                  ' · ' +
                  num(n) +
                  ' returns · ' +
                  c.modes[post][mode][0],
              ),
            )
            .join('')
        : ''),
  ]
}
function benefits(s) {
  return [
    'Permanent abilities',
    note(s.medals + ' merit available. Keep these through every retirement.') +
      c.benefits
        .map(([name, cost, desc], i) =>
          row(
            name,
            desc,
            s.book.benefits[i]
              ? '<small>On file</small>'
              : action('benefit-' + i, 'Buy · ' + cost + ' merit', true, cost > s.medals),
            s.book.benefits[i],
          ),
        )
        .join('') +
      action('archive', 'View casebook'),
  ]
}
function appeal(s) {
  const [title, text] = c.appeals[s.post]
  const estimate = (i) => {
    const f = m.draft(s)
    m.resolveAppeal(f, i)
    return m.ready(f) ? 'Quota met' : clock(f) + ' to quota'
  }
  return [
    title,
    note(text) +
      row(
        'Clear the backlog',
        'Return ' +
          num(0.15 * m.goal(s)) +
          ' items now and earn their fees. Includes ' +
          num(0.15 * m.goal(s) * c.shares[s.post]) +
          ' ' +
          c.subjects[s.post].toLowerCase() +
          '.',
        action('resolve-1', 'Clear now · ' + estimate(1), true),
      ) +
      row(
        'Open a branch',
        'Add 12 percentage points to the speed bonus through retirement. Branch bonus so far · ' +
          m.network(s) * 12 +
          '%.',
        action('resolve-2', 'Open branch · ' + estimate(2), true),
      ) +
      '<p class="fine">Choose once for this posting. A transfer closes the appeal.</p>',
  ]
}
const screens = {
  appeal,
  cabinet,
  orders,
  archive,
  benefits,
  compare,
  intro: () => [
    'One glove, left',
    note(
      'A right glove has been submitted as evidence. It refuses to testify without its partner.',
    ) +
      '<p>Staff return items automatically. Tap or hold Stamp to help. Every tenth press counts triple. Compare a new hire and a study at twelve returns.</p>' +
      btn('close', 'Back to the desk', 'primary wide'),
  ],
}
// Each selection lives in its dialog button, never in an imported save.
export function handle(s, code, dialog, toast) {
  const [, name, arg, prior] = code.split('-'),
    i = Number(arg),
    b = s.book
  const show = (parts) => dialog(parts[0], parts[1], parts[2] || 'Casebook · ' + m.posts[s.post][0])
  if (name === 'lesson') return show(lesson(s, 0))
  if (name === 'pick') {
    const before = Number(prior),
      t = c.exercise(s, before)
    if (t) return show(lesson(s, t.single ? 1 << i : before ^ (1 << i)))
    return
  }
  if (name === 'certify') {
    if (!c.certify(s, i)) return
    if (b.rank < 3) return show(lesson(s, 0))
    return show([
      'Standing order signed',
      note(c.modes[s.post][2][0] + ' is in force. ' + c.modes[s.post][2][3]) +
        '<p>After meeting the service goal your staff will switch to volume automatically.</p>' +
        action('orders', 'Review rates') +
        btn('close', 'Back to work', 'primary wide'),
    ])
  }
  if (screens[name]) return show(screens[name](s))
  if (name === 'auto' && c.running(b, i)) {
    b.auto[i] = !b.auto[i]
    return show(cabinet(s))
  }
  if (name === 'benefit') {
    c.buy(s, i)
    return show(benefits(s))
  }
  if (name === 'resolve' && m.resolveAppeal(s, i)) {
    toast(i === 1 ? 'Backlog cleared.' : 'Branch opened.')
    return true
  }
  if (name === 'mode' && (i === 0 || i === 1 || (i === 2 && b.rank === 3))) b.mode = i
  else if (name === 'hire' && m.upgrade(s, s.desk, 1)) toast('Another clerk joins Claims.')
  else if (name === 'rule' && c.known(b, i)) b.order = i
  else if (name === 'expand' && s.desk.cash >= 220 && c.slots(b) === 3) {
    s.desk.cash -= 220
    b.drawer = true
  } else if ((name === 'begin' || name === 'hold') && c.begin(s, i, name === 'begin'))
    toast('Study opened · ' + c.studies[i].name)
  else return show(cabinet(s))
  return true
}
