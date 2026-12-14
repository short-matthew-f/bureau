import * as special from './assignments.js'
import { active as delegated } from './orders.js'
import { unread } from './personnel.js'
import * as paperwork from './paperwork.js'
import * as exhibits from './exhibits.js'
import * as c from './precedents.js'
import { priority, panel } from './casebook.js'
export { priority }
export { checkpoint } from './casebook.js'
import * as m from './sim.js'
import { games } from './cases.js'
import { icon, bar, go, btn, time, money, fmt, badge, pad, amount } from './ui.js'

export const tabs = [
  ['desk', 'My desk', 'briefcase-business'],
  ['departments', 'Departments', 'folders'],
  ['contracts', 'Contracts', 'clipboard-list'],
  ['research', 'Research', 'flask-conical'],
]
export function toolbar(s) {
  return (
    btn(
      'records',
      icon('id-card', 22),
      'tool personnel' + (unread(s) ? ' new' : ''),
      `aria-label="Personnel file · ${unread(s)} unread" title="Personnel file"`,
    ) +
    btn(
      'sound',
      icon(s.sound ? 'volume-2' : 'volume-x', 21),
      'tool',
      `aria-label="Turn sound ${s.sound ? 'off' : 'on'}" title="Sound ${s.sound ? 'on' : 'off'}"`,
    ) +
    btn('settings', icon('settings', 21), 'tool', 'aria-label="Settings" title="Settings"')
  )
}
export function heading(s, tab) {
  const office = m.posts[s.post],
    title = tab === 'desk' ? office[0] : tabs.find((t) => t[0] === tab)[1]
  const funds = (a, id, name, value, ico) =>
    btn(
      a,
      `<i>${icon(ico, 22)}</i><span><small>${name}</small><b id="${id}">${value}</b></span>`,
      'fund',
    )
  return `<div class="heading"><div class="office"><div class="eyebrow"><span>Post ${pad(s.post + 1)}</span> ${office[1]}</div><h1>${title}</h1></div>
 <div class="resources">${funds('funds', 'cash', 'Funds', money(s.desk.cash), 'banknote')}${funds('bank', 'bank', 'Lost time', time(s.bank), 'hourglass')}${funds('merits', 'merits', 'Merits', s.medals, 'award')}</div></div>`
}
function figures(s, o, prefix = '') {
  const r = m.rates(s, o)
  return `<div class="figures">${[
    ['package-check', 'Returned', amount(prefix + 'done', fmt(Math.floor(o.done)))],
    ['gauge', 'Return rate', paperwork.rate(r.speed)],
    ['coins', 'Income', '$' + paperwork.rate(r.money)],
  ]
    .map(
      ([ico, title, val]) =>
        `<div>${icon(ico, 24)}<div><small>${title}</small><strong>${val}</strong></div></div>`,
    )
    .join('')}</div>`
}
function operations(s, o, p = '') {
  const key = p ? 'job' : 'desk',
    r = m.rates(s, o)
  return `<section class="ops"><div class="sectiontop"><h2>Operations</h2>
 <div class="row opslinks">${btn('compare-' + r.tight + '-' + key, 'Compare', 'policy')}${btn('plan-' + (p ? 'job' : 'desk'), icon('layers', 16) + 'Bulk', 'policy')}${btn('policy-' + (p ? 'job' : 'desk'), icon('workflow', 16) + m.policies[o.policy] + icon('chevron-right', 15), 'policy')}</div></div>
 <div class="paper stationlist">${m.stations
   .map(([name, ico, desc], i) => {
     const q = m.quote(s, o, i)
     const tight = !p && Math.abs(r.capacities[i] - r.speed) < 1e-7
     const label = p
       ? desc
       : (tight ? 'Limits returns · ' : 'Capacity · ') + paperwork.rate(r.capacities[i])
     const change = paperwork.change(q.more, s, key, i)
     const peek =
       badge(ico, i) +
       '<span class="details"><span class="stationName">' +
       name +
       ' <small>Lv. ' +
       o.l[i] +
       '</small></span><span class="stationHint">' +
       label +
       '</span>' +
       (p ? '' : bar(r.speed, r.capacities[i])) +
       '</span>'
     return `<div class="station ${tight ? 'limiting' : ''}">${btn('compare-' + i + '-' + key, peek, 'inspect', 'aria-label="Compare ' + name + ' · ' + label + '"')}
 ${btn('upgrade-' + i + '-' + key, '<span>' + icon('arrow-up', 15) + money(q.cost) + '</span><small>' + change + '</small>', 'upgrade ' + (q.more < 0 ? 'loss' : q.more < 1e-9 ? 'reserve' : ''), `data-cost="${q.cost}" data-type="${p}" aria-label="Upgrade ${name} for ${money(q.cost)} · ${change}" ${q.cost > o.cash ? 'disabled' : ''}`)}</div>`
   })
   .join('')}</div></section>`
}
export function priorityCard(s) {
  const [title, text, id, action] = priority(s)
  return `<div class="nextstep"><small>Priority</small><h2>${title}</h2><p>${text}</p></div>${btn(id, action + go, 'primary spread')}`
}
function feature(s) {
  const i = s.last,
    [name, , type] = games[i]
  return `<section class="spot"><div class="sectiontop"><h2>Departments</h2>${btn('tab-departments', 'View all ' + icon('arrow-right', 16), 'link')}</div>
 <button class="ticket" style="--art:url(art/cases/s${i}.webp)" data-a="game-${i}"><span><small>${type} · Level ${pad(s.wins[i] + 1)}</small><b>${name}</b></span><strong>${s.games[i] ? 'Resume' : 'Play'} ${go}</strong></button></section>`
}
export function desk(s) {
  const o = s.desk,
    goal = m.goal(s)
  const short = m.posts[s.post][0].split(' ')[0]
  return `<button class="summaryStrip" data-a="top" aria-label="Return to the top of the desk" hidden>
  <span>${short}</span><b id="stripCash">${money(o.cash)}</b><span>${paperwork.rate(m.rates(s).speed)}</span><span id="stripGoal">${paperwork.percent(s)}</span>${icon('arrow-up', 15)}</button>
  <div class="desk posting ${s.post > 1 ? 'senior' : ''}">
 <div class="daybook"><section class="hero paper"><div class="deskart"><img src="art/post${s.post}.webp" alt="The clerk at the counter of the ${m.posts[s.post][0]}">${exhibits.counter(s)}${btn('stamp', icon('stamp', 20) + 'Stamp <span id="stampValue">+' + fmt(m.stampValue(s)) + '</span>', 'stampbtn')}</div>${figures(s, o)}</section>
 <aside class="priority paper">
 <div id="priority">${priorityCard(s)}</div>
 <div class="promotion">
 ${btn('career', icon('award', 16) + (s.post < 7 ? m.posts[s.post + 1][1] : 'Final report') + icon('chevron-right', 14), 'link', 'aria-label="About promotions"')}
 ${bar(o.done, goal, 'careerbar')}<b>${amount('toward', fmt(Math.floor(o.done)))} / ${fmt(goal)}</b></div>
 ${s.post ? `<div class="promotion servicebar"><span>${c.subjects[s.post]}</span>${bar(s.book.progress, m.target(s), 'servicebar')}<b>${amount('towardService', fmt(Math.floor(s.book.progress)))} / ${fmt(m.target(s))}</b></div>` : ''}
 <div id="pending">${paperwork.readyLine(s, priority(s)[2])}</div></aside></div>
 ${operations(s, o)}
 ${panel(s)}
 </div>
 ${s.seals && s.service.future.loan ? btn('office-loan', icon('workflow', 16) + (s.service.future.loan === 1 ? 'Staff exchange · Desk −20% · Tomorrow +60%' : 'Staff exchange · Desk +40% · Tomorrow −25%'), 'link exchange') : ''}
 <aside class="directive">${icon('stamp')} <b>Posting rule</b> ${s.post === 5 && s.service.patents[5] ? 'Sunlight accord · 75% speed bonus at all levels.' : m.directives[s.post]}</aside>
 <footer>${icon('paperclip', 17)} <b>Office memo</b> ${m.posts[s.post][3]}</footer>`
}
function specialty(s, i) {
  const [name, bonus] = m.specialties[i],
    next = m.milestones.find((n) => n > s.wins[i])
  return (
    '<span class="deptBonus">' +
    name +
    ' · ' +
    (next
      ? '+' + fmt(bonus * 100) + '% at ' + next + ' wins'
      : '+' + fmt(m.specialty(s, i) * 100) + '% earned') +
    '</span>'
  )
}
export function departments(s) {
  return `<div class="sectiontop"><h2>Case directory</h2><small>${m.totalWins(s)} solved</small></div>
 <div class="directory">${games.map(([title, , cat], i) => `<button class="paper gamecard" data-a="game-${i}"><span class="deptart" style="background-image:url(art/cases/s${i}.webp)"></span><span class="deptname"><small>${cat}</small><b>${title}</b>${specialty(s, i)}</span><span class="deptstatus">${s.games[i] ? 'Resume' : 'Level'} ${pad(s.wins[i] + 1)} ${s.wins[i] ? ' · ★ ' + s.stars[i].reduce((a, b) => a + b, 0) : ''}</span>${icon(s.games[i] ? 'circle-play' : 'chevron-right')}</button>`).join('')}</div>
 <p class="aside">Each first win adds 0.5% to office speed for good. All cases pay your current office and any active contract. Unfinished cases stay here.</p>
 <details class="mastery paper"><summary>Department mastery</summary><p>Earn a permanent bonus at 5, 25 and 100 wins in each game.</p>${games.map(([name], i) => `<div class="spread"><strong>${name} · ${s.wins[i]}</strong><span>${m.specialties[i][0]} · ${fmt(m.specialty(s, i) * 100)}% earned</span></div>`).join('')}</details>`
}
export function contracts(s) {
  const o = s.job
  if (!o)
    return (
      special.link(s) +
      `<div class="sectiontop"><h2>Available assignments</h2><small>${s.contracts} filed</small></div>
 <p class="intro">Run one temporary office alongside your posting. Each completed contract adds 4% to your main office’s speed permanently.</p>
 <div class="offers">${m
   .offers(s)
   .map((id) => {
     const [name, desc, i, goal] = m.jobs[id]
     return `<section class="paper offer">${badge(m.stations[i][1], i)}<small>Contract C-${pad(id + 1)}</small><h2>${name}</h2><p>${desc}</p><hr><b>${fmt(goal)} returns · ${m.bounty({ job: { id } })} merit</b><p>${m.stations[i][0]} at 55% capacity${id === 6 ? ' · Policy affects connections' : ''}</p>${btn('sign-' + id, 'Accept assignment' + go, 'primary spread wide')}</section>`
   })
   .join('')}</div>`
    )
  const [name, desc, i, goal] = m.jobs[o.id]
  return (
    special.link(s) +
    `<div class="desk contract"><section class="paper offer"><small>Active contract · Separate budget</small><h2>${name}</h2><p>${desc} ${m.stations[i][0]} is running at 55%.</p>${figures(s, o, 'j')}
 <div class="spread"><b>Contract funds</b><h2 id="jcash">${money(o.cash)}</h2></div></section>
 <section class="paper offer"><h2>Assignment progress</h2>${bar(o.done, goal, 'jobbar')}<b>${fmt(goal)} returns needed</b>
 ${o.id === 6 ? bar(o.links, 800, 'linkbar') + '<b>' + amount('linkcount', fmt(Math.floor(o.links))) + ' / 800 connections</b><p>Make one connection per 6 items on Balanced, 12 on Fast track or 4 on Appraisal.</p>' : ''}
 <p>Earn ${m.bounty(s)} merit and +4% permanent office speed. Any case helps both offices.</p>
 ${btn('collect', 'File contract' + go, 'primary wide', 'id="collect" ' + (m.fulfilled(s) ? '' : 'disabled'))}
 ${btn('withdraw', 'Withdraw', 'link')}</section>${operations(s, o, 'j')}${feature(s)}</div>`
  )
}
export function researchView(s) {
  return `${btn('orders', icon('workflow', 18) + ' Delegation <b>' + (delegated(s) ? 'On' : 'Off') + '</b>', 'sub wide spread delegation')}<div class="booklinks">${btn('file-archive', icon('book-open') + 'Casebook · ' + s.book.best.reduce((a, n) => a + n, 0) + '/23', 'sub')}${btn('file-benefits', icon('medal') + 'Permanent abilities', 'sub')}</div><div class="research">${[
    false,
    true,
  ]
    .map(
      (
        perm,
      ) => `<section class="${perm ? 'lasting' : 'local'}"><h2>${icon(perm ? 'medal' : 'flask-conical', 18)} ${perm ? 'Permanent benefits' : 'Career research'}</h2><p>${perm ? 'Spend merit from contracts or retirement.' : 'Keep until retirement. Paid from office funds.'}</p>
 <div class="paper stationlist">${(perm ? m.perks : m.projects)
   .map(([name, ico, desc], i) => {
     const price = m.researchCost(s, i, perm),
       rank = (perm ? s.perks : s.research)[i]
     return `<div class="station">${badge(ico, i)}<div class="details"><h3>${name}<small>Lv. ${rank}</small></h3><p>${desc}</p></div>
  ${btn('study-' + i + '-' + Number(perm), rank === 10 ? 'Max' : perm ? icon('award', 17) + price : money(price), 'upgrade', `aria-label="Buy ${name}" ${rank === 10 ? 'disabled' : perm ? (s.medals >= price ? '' : 'disabled') : 'data-cost="' + price + '" ' + (s.desk.cash >= price ? '' : 'disabled')}`)}</div>`
   })
   .join('')}</div></section>`,
    )
    .join('')}</div>
 <div class="booklinks">${btn('exhibits-' + s.post, icon('archive', 17) + 'Recovered objects · ' + exhibits.count(s) + '/8', 'sub')}${btn('commission', icon('award') + 'Commissions · ' + s.service.patents.filter(Boolean).length + '/7', 'sub')}</div>${s.seals ? btn('office-future', 'Missing Tomorrows' + go, 'sub wide') : ''}
 <section class="paper pension"><div><h2>Voluntary retirement</h2><p>${m.award(s) ? 'Retire for ' + m.award(s) + ' merit.' : s.post ? 'Complete 600 Regional returns.' : 'Available after your first promotion.'} ${m.choices(s).length ? 'Choose a permanent commission. ' : ''}Careers completed · ${s.careers}</p></div>
 ${btn('retire', 'Review retirement' + go, 'primary', m.award(s) ? '' : 'disabled')}</section>
 <p class="aside"><b>Universal seals · ${s.seals} of 3</b> &nbsp; Retire after completing the Universal Bureau to earn a seal. Each adds 25% office speed. ${s.book.challenge ? 'Challenge · late quotas ×' + m.workload(s.seals) + '. Double final merit.' : 'Standard quotas. Choose a harder charter at retirement.'}</p>`
}
