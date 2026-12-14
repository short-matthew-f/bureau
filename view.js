import * as m from './sim.js'
import { sprite } from './play.js'
import { games, props } from './cases.js'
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
      'sound',
      icon(s.sound ? 'volume-2' : 'volume-x', 21),
      'tool',
      `aria-label="Turn sound ${s.sound ? 'off' : 'on'}" title="Sound ${s.sound ? 'on' : 'off'}"`,
    ) + btn('settings', icon('settings', 21), 'tool', 'aria-label="Settings" title="Settings"')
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
  return `<div class="heading"><div><div class="eyebrow"><span>Post ${pad(s.post + 1)}</span> ${office[1]}</div><h1>${title}</h1></div>
 <div class="resources">${funds('funds', 'cash', 'Funds', money(s.desk.cash), 'banknote')}${funds('bank', 'bank', 'Lost time', time(s.bank), 'hourglass')}${funds('merits', 'merits', 'Merits', s.medals, 'award')}</div></div>`
}
function figures(s, o, prefix = '') {
  const r = m.rates(s, o)
  return `<div class="figures">${[
    ['package-check', 'Returned', amount(prefix + 'done', fmt(Math.floor(o.done)))],
    ['gauge', 'Return rate', fmt(r.speed, 2) + '/s'],
    ['coins', 'Income', '$' + fmt(r.money, 2) + '/s'],
  ]
    .map(
      ([ico, title, val]) =>
        `<div>${icon(ico, 24)}<div><small>${title}</small><strong>${val}</strong></div></div>`,
    )
    .join('')}</div>`
}
function operations(s, o, p = '') {
  return `<section class="ops"><div class="sectiontop"><h2>Operations</h2>
 <div class="row opslinks">${btn('plan-' + (p ? 'job' : 'desk'), icon('layers', 16) + 'Bulk', 'policy')}${btn('policy-' + (p ? 'job' : 'desk'), icon('workflow', 16) + m.policies[o.policy] + icon('chevron-right', 15), 'policy')}</div></div>
 <div class="paper stationlist">${m.stations
   .map(([name, ico, desc], i) => {
     const q = m.quote(s, o, i)
     return `<div class="station">${badge(ico, i)}<div class="details"><h3>${name}<small>Lv. ${o.l[i]}</small></h3><p>${desc}</p></div>
 <span class="gain">${q.more < 0 ? '' : '+'}${fmt(q.more, 2)}/s</span>
 ${btn('upgrade-' + i + '-' + (p ? 'job' : 'desk'), icon('arrow-up', 17) + money(q.cost), 'upgrade', `data-cost="${q.cost}" data-type="${p}" aria-label="Upgrade ${name} for ${money(q.cost)}" ${q.cost > o.cash ? 'disabled' : ''}`)}</div>`
   })
   .join('')}</div></section>`
}
export function priority(s) {
  const q = m.best(s),
    [name] = m.stations[q.i],
    o = s.desk
  if (m.ready(s))
    return s.post === 7
      ? [
          'A universal success',
          'The last item in existence is back where it belongs. File your final report.',
          'retire',
          'Final report',
        ]
      : [
          'Promotion ready',
          'Your next posting is the ' +
            m.posts[s.post + 1][0] +
            '. Your games and research will come with you.',
          'promote',
          'Review promotion',
        ]
  if (m.fulfilled(s))
    return [
      'Contract complete',
      'Your assignment is ready to file. Collect your permanent service bonus.',
      'tab-contracts',
      'Review contract',
    ]
  if (s.desk.cash >= q.cost)
    return [
      'Upgrade ' + name,
      'Increase your office’s return rate by ' + fmt(q.more, 2) + ' items per second.',
      'upgrade-' + q.i + '-desk',
      'Upgrade for ' + money(q.cost),
    ]
  return [
    'Save for ' + name,
    'Your next upgrade costs ' +
      money(q.cost) +
      '. Earn it in ' +
      amount('eta', time(Math.ceil((q.cost - o.cash) / m.rates(s).money))) +
      ' or solve a case.',
    'game-' + s.last,
    'Play a case',
  ]
}
export function priorityCard(s) {
  const [title, text, id, action] = priority(s)
  return `<h2>${title}</h2><p>${text}</p>${btn(id, action + go, 'primary spread wide')}`
}
const featureArt = `<svg viewBox="0 0 150 130" class="caseart" fill="none" stroke="#172e27" stroke-width="3" stroke-linejoin="round">
 <ellipse cx="78" cy="111" rx="60" ry="6" fill="#a97d36" opacity=".35" stroke="none"/>
 <g transform="rotate(-10 74 68)"><path d="M59 41V26q0-7 8-7h20q7 0 7 7v14h-7V27H66v14" fill="#703e2c"/><rect x="21" y="37" width="109" height="69" rx="9" fill="#a13f23"/><rect x="14" y="33" width="109" height="69" rx="9" fill="#eb6b3e"/>
 <path d="M16 48h106M36 34v67M103 34v67"/><path d="M29 34h10v67H29zm65 0h10v67H94z" fill="#8a4329"/><path d="M27 46h14v10H27zm65 0h14v10H92z" fill="#ffda80"/><path d="M15 49q16 0 16-15M15 86q16 0 16 15M123 49q-16 0-16-15M123 86q-16 0-16 15" fill="#582b20"/>
 <g transform="rotate(16 61 71)"><rect x="42" y="60" width="40" height="28" fill="#fdf0cc" stroke-width="1.5"/><path d="m45 85 13-15 8 8 7-6 6 13" fill="#227468" stroke="none"/><circle cx="70" cy="67" r="4" fill="#eba924" stroke="none"/></g>
 <path d="M118 52q24 0 13 15" stroke-width="2"/><path d="m131 61-9 2-13 23 17 10 14-24z" fill="#ffe8ab" stroke-width="2"/><circle cx="131" cy="69" r="2" fill="#173930" stroke="none"/>
 </g></svg>`
function feature(s) {
  const i = s.last,
    [title, ico, cat] = games[i]
  return `<section class="spot paper"><div class="sectiontop"><h2>Departments</h2>${btn('tab-departments', 'View all ' + icon('arrow-right', 16), 'link')}</div>
 <button class="ticket" data-a="game-${i}"><span><small>${cat}</small><b>${title}</b><strong>${icon('play', 15)} ${s.games[i] ? 'Resume' : 'Play now'}</strong></span>${i === 0 ? featureArt : icon(ico, 72)}</button></section>`
}
export function desk(s) {
  const o = s.desk,
    goal = m.goal(s)
  return `<div class="desk">
 <section class="hero paper"><div class="deskart"><img src="art/post${s.post}.webp" alt="The clerk at the counter of the ${m.posts[s.post][0]}">${btn('stamp', sprite(15) + 'Stamp <span id="stampValue">+' + fmt(m.stampValue(s)) + '</span>', 'stampbtn')}</div>${figures(s, o)}</section>
 <aside class="priority paper">
 <div class="inbox"><span>${icon('inbox', 20)} In tray</span><small class="stamp">Priority</small></div>
 <div id="priority">${priorityCard(s)}</div>
 <div class="promotion">
 <div class="spread"><h3>${icon('award', 20)} ${s.post === 7 ? 'Final report' : 'Next promotion'}</h3>${btn('career', icon('circle-help', 17), 'link', 'aria-label="About promotions"')}</div>
 ${bar(o.done, goal, 'careerbar')}<div class="spread"><span>${s.post < 7 ? m.posts[s.post + 1][1] : 'Retirement'}</span><b>${amount('toward', fmt(Math.floor(o.done)))} / ${fmt(goal)}</b></div></div>
 </aside>
 ${operations(s, o)}
 ${feature(s)}
 </div>
 ${s.post ? `<aside class="directive">${icon('stamp')} <b>Posting rule</b> ${m.directives[s.post]}</aside>` : ''}
 <footer>${icon('paperclip', 17)} <b>Office memo</b> ${m.posts[s.post][3]}</footer>`
}
export function departments(s) {
  return `<div class="sectiontop"><h2>Case directory</h2><small>${m.totalWins(s)} solved</small></div>
 <div class="directory">${games.map(([title, ico, cat], i) => `<button class="paper gamecard" data-a="game-${i}"><span class="deptart" style="background-image:url(art/cases/s${i}.webp)">${sprite(props[i])}</span><span><small>${cat}</small><b>${title}</b><span>${s.games[i] ? 'Resume' : 'Level'} ${pad(s.wins[i] + 1)} ${s.wins[i] ? ' · ★ ' + s.stars[i].reduce((a, b) => a + b, 0) : ''}</span></span>${icon(s.games[i] ? 'circle-play' : 'chevron-right')}</button>`).join('')}</div>
 <p class="aside">Each win adds 0.5% to office speed for good. All cases pay your current office and any active contract. Unfinished cases stay here.</p>
 <details class="mastery paper"><summary>Department mastery</summary><p>Earn a permanent bonus at 5, 25 and 100 wins in each game.</p>${games.map(([name], i) => `<div class="spread"><strong>${name} · ${s.wins[i]}</strong><span>${m.specialties[i][0]} · ${fmt(m.specialty(s, i) * 100)}% earned</span></div>`).join('')}</details>`
}
export function contracts(s) {
  const o = s.job
  if (!o)
    return `<div class="sectiontop"><h2>Available assignments</h2><small>${s.contracts} filed</small></div>
 <p class="intro">Run one temporary office alongside your posting. Each completed contract adds 4% to your main office’s speed permanently.</p>
 <div class="offers">${m
   .offers(s)
   .map((id) => {
     const [name, desc, i, goal] = m.jobs[id]
     return `<section class="paper offer">${badge(m.stations[i][1], i)}<small>Contract C-${pad(id + 1)}</small><h2>${name}</h2><p>${desc}</p><hr><b>${fmt(goal)} returns · ${m.bounty({ job: { id } })} merit</b><p>${m.stations[i][0]} at 55% capacity</p>${btn('sign-' + id, 'Accept assignment' + go, 'primary spread wide')}</section>`
   })
   .join('')}</div>`
  const [name, desc, i, goal] = m.jobs[o.id]
  return `<div class="desk contract"><section class="paper offer"><small>Active contract · Separate budget</small><h2>${name}</h2><p>${desc} ${m.stations[i][0]} is running at 55%.</p>${figures(s, o, 'j')}
 <div class="spread"><b>Contract funds</b><h2 id="jcash">${money(o.cash)}</h2></div></section>
 <section class="paper offer"><h2>Assignment progress</h2>${bar(o.done, goal, 'jobbar')}<b>${fmt(goal)} returns needed</b>
 <p>Earn ${m.bounty(s)} merit and +4% permanent office speed. Any case helps both offices.</p>
 ${btn('collect', 'File contract' + go, 'primary wide', 'id="collect" ' + (m.fulfilled(s) ? '' : 'disabled'))}
 ${btn('withdraw', 'Withdraw', 'link')}</section>${operations(s, o, 'j')}${feature(s)}</div>`
}
export function researchView(s) {
  return `<div class="research">${[false, true]
    .map(
      (
        perm,
      ) => `<section><h2>${perm ? 'Permanent benefits' : 'Career research'}</h2><p>${perm ? 'Spend merit from contracts or retirement.' : 'Keep until retirement. Paid from office funds.'}</p>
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
 <section class="paper pension"><div><h2>Voluntary retirement</h2><p>${m.award(s) ? 'Return to municipal duty for ' + m.award(s) + ' merit.' : 'Available after your first promotion.'} Careers completed · ${s.careers}</p></div>
 ${btn('retire', 'Review retirement' + go, 'primary', m.award(s) ? '' : 'disabled')}</section>
 <p class="aside"><b>Universal seals · ${s.seals} of 3</b> &nbsp; Retire after completing the Universal Bureau to earn a seal. Each adds 25% office speed. Late postings currently require ×${m.workload(s.seals)} returns.</p>`
}
