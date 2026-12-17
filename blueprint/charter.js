import { operational, permanent } from './upgrade-labels.js'
import { scopes, scope } from './patents.js'
import * as w from './frontier.js'
import * as c from './career.js'
import * as m from './model.js'
import { engraving, plates, sets, exhibit } from './museum.js'
import { fmt, pad } from '../ui.js'

const exact = (n) => Math.floor(n).toLocaleString('en-US')
const choice = (cmd, id, html, sel = false) =>
  `<button data-do="${cmd}" data-id="${id}" aria-pressed="${sel}">${html}</button>`
export function office(s, { dialog, button, row, modal, save, render, sound, overview, sign }) {
  const b = () => s.book
  let order = 0,
    branch = 0,
    node = 0,
    caseId = 0,
    plate = 0
  function terms(office) {
    const i = office.book.order
    const row = c.mandates[i].slice()
    if (office.post) {
      if (i === 1) row[1] = 'Handle 45% more returns. Fees fall 35%.'
      if (i === 3) row[1] = 'Twelve extra offline hours and double filing speed. Returns slow 20%.'
      if (i === 5) {
        row[1] = '40% more returns. Half fees until every branch reaches level 1.'
        row[2] = 'Reach level 2 on every branch.'
      }
    }
    return row
  }
  const bonusText = () =>
    c.mandateBonus(s)
      ? 'Bonus included.'
      : 'Optional bonus still open. ' + terms(s)[2] + ' ' + c.mandateProgress(s) + '.'
  const shortcut = () =>
    !c.mandateBonus(s) && [2, 3, 4].includes(b().order) && m.visible(s, 6)
      ? button('registry', 'Continue in Records')
      : !c.mandateBonus(s) && b().order === 5 && b().region
        ? button('network', s.post ? 'Inspect branches' : 'Inspect depots')
        : ''
  const heading = () => b().seals + ' Seals · ' + b().laws.length + '/35 projects'
  function resetItems() {
    if (s.post) return 'Branch levels, allocations, policy, grants'
    if (b().region) return 'Trains, depots, sorting, service mode'
    return 'Fittings (tiers 1–2), queue, timetable'
  }
  function resetLabel() {
    return operational(
      resetItems() + ', cash and Records reset. Charter bonuses apply again.',
      'At reform',
    )
  }
  function home() {
    const d = b(),
      [title, desc, bonus] = terms(s)
    const pending = d.found.length - d.display.length
    const earned = c.mandateBonus(s)
    const need = m.target(s)
    dialog(
      s.book.region ? scopes[scope(s)] : 'Bureau Charter',
      `<section class="order"><small>${s.post ? 'Director' : s.book.region ? 'Superintendent' : 'Municipal clerk'} · Run ${s.career + 1}</small><h3>${title}</h3><p>${desc}</p>
    <progress value="${s.n}" max="${need}" aria-label="Returns toward reform"></progress><div class="spread">${exact(s.n)} / ${exact(need)} returns <b>+${c.award(s)} Seals</b></div>
    <p>${d.order ? (earned ? '✓ Bonus met' : 'Bonus · +' + (c.has(s, 34) ? 4 : 2) + ' Seals') + ' · ' + bonus + ' ' + c.mandateProgress(s) : ''}</p>
    <p>${s.post ? 'Meet all three quotas and your return target. ' + w.requirement(s) : d.region ? 'Meet the three town quotas and the return target. National promotion at reform ' + Math.max(14, s.career + 1) + '.' : 'Open Historical Returns and meet your target. Promotion at reform ' + Math.max(3, s.career + 1) + '.'}</p></section>` +
        (m.reformable(s) ? button('review', 'Review reform', true) : '') +
        shortcut() +
        resetLabel() +
        permanent('Patents, Charter projects, Museum finds and case progress stay with you.') +
        button('engineering', 'Machine patents · ' + s.patents.flat().length + '/48') +
        button('roadmap', 'Promotion map') +
        (s.endings ? button('receipts', 'Final receipts and endowments') : '') +
        button(
          'charter',
          'Charter projects <small>' + d.seals + ' Seals</small>',
          s.career > 0 && !m.reformable(s),
        ) +
        button(
          'museum',
          'Museum <small>' + d.display.length + '/36 · ' + pending + ' new</small>',
        ) +
        (s.career
          ? button('logbook', 'Reform history')
          : '<p>Earn five Seals with your first reform. Inspect a branch to plan your next office.</p>') +
        button('close', 'Back to work'),
      heading(),
    )
  }
  function history() {
    dialog(
      'Reform history',
      `<p>${b().finished.length}/6 Mandate bonuses earned. The register keeps your ten latest reforms.</p>` +
        b()
          .history.map(([id, n, v]) => row(c.mandates[id][0], fmt(n, 0) + ' · +' + v))
          .join('') +
        (b().history.length < s.career && b().history.length < 10
          ? '<p>Previous reforms credited at five Seals each.</p>'
          : '') +
        button('career', 'Back to Charter'),
      heading(),
    )
  }
  function projectDescription(n) {
    if (!s.post) return n.desc
    const branch = w.chapters[s.post.id].names
    return (
      {
        1: branch[1] + ' gains 20% capacity.',
        2: branch[0] + ' gains 20% capacity.',
        3: 'One branch starts a level higher on your next assignment.',
        5: 'Start every branch one level higher on your next assignment.',
        22: branch[2] + ' gains 20% capacity.',
        25: 'Raise all returns by 15%.',
        26: 'Another branch starts one level higher on your next assignment.',
        30: 'Branch expansion costs fall 10%.',
      }[node] || n.desc
    )
  }
  function projects() {
    const n = c.nodes[node],
      owned = c.has(s, node),
      locked = n.needs.filter((id) => !c.has(s, id))
    const tree = c.nodes
      .slice(branch * 7, branch * 7 + 7)
      .map((p, j) => {
        const id = branch * 7 + j,
          done = c.has(s, id),
          ready = p.needs.every((k) => c.has(s, k))
        return `<button data-do="project" data-id="${id}" aria-pressed="${id === node}" class="step step${j} ${done ? 'done' : ready ? 'open' : ''}">${p.name}<small>${done ? '✓' : p.cost + ' S'}</small></button>`
      })
      .join('')
    const label = owned
      ? 'Ratified'
      : locked.length
        ? 'Needs ' + locked.map((id) => c.nodes[id].name).join(' + ')
        : n.cost > b().seals
          ? 'Need ' + (n.cost - b().seals) + ' more Seals'
          : 'Ratify · ' + n.cost + ' Seals'
    dialog(
      'Permanent Charter',
      permanent('Projects stay through every reform.') +
        `<div class="branchbar">${choice('section', (branch + 4) % 5, '‹')}<b>${pad(branch + 1)} · ${c.branches[branch]}</b>${choice('section', (branch + 1) % 5, '›')}</div>
  <div class="charterTree blueprint">
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M50 8V19H25V61H50V90M50 19H75V61H50"/></svg>${tree}</div>
  <div class="projectinfo"><b>${n.name}</b><p>${projectDescription(n)}</p></div>
  <button data-do="ratify" data-id="${node}" class="wide primary" ${owned || locked.length || n.cost > b().seals ? 'disabled' : ''}>${label}</button>` +
        button('career', 'Back to Charter'),
      heading(),
    )
  }
  function museum() {
    const d = b(),
      [name, desc, hint] = plates[plate],
      known = d.found.includes(plate)
    const grid = plates
      .slice(caseId * 6, caseId * 6 + 6)
      .map(([title], k) => {
        const i = caseId * 6 + k,
          found = d.found.includes(i)
        return choice(
          'plate',
          i,
          engraving(i) + '<small>' + (found ? title : '№ ' + pad(i + 1)) + '</small>',
          plate === i,
        ).replace('<button', '<button class="' + (found ? 'known' : 'missing') + '"')
      })
      .join('')
    dialog(
      'Unclaimed property',
      permanent('Finds and display bonuses stay with you.') +
        `<div class="branchbar">${choice('collection', (caseId + 5) % 6, '‹')}<b>${pad(caseId + 1)} · ${sets[caseId][0]}</b>${choice('collection', (caseId + 1) % 6, '›')}</div>
  <div class="gallery blueprint">${grid}</div>
  <section class="artifact">${engraving(plate)}<div><small>Accession ${pad(plate + 1)}</small><h3>${known ? name : 'Unrecovered'}</h3><p>${known ? desc : hint}</p></div></section>
  <p class="fine">${known ? 'Found · ' + hint + ' ' : ''}Each displayed item adds 1% to output. ${c.set(s, caseId) ? '✓ Set complete' : 'Full set'} · ${sets[caseId][1]}.</p>` +
        (d.found.length > d.display.length
          ? button(
              'exhibit',
              'Display all new finds · ' + (d.found.length - d.display.length),
              true,
            )
          : '') +
        button('career', 'Back to Charter'),
      d.display.length + '/36 displayed · ' + d.found.length + ' recovered',
    )
  }
  function review() {
    if (!m.reformable(s)) return
    order = 0
    if (s.career) {
      offer()
      return
    }
    const snapshot = overview()
    dialog(
      'Office of the Permanent Secretary',
      `<div class="revelation blueprint">
  <svg viewBox="0 0 400 450" aria-hidden="true"><g class="world">
  <path class="spurs" d="M-60 390H75V70H330V375H200V42M75 220H480M0 338H400"/>
  ${[
    [75, 70, 'Northwick'],
    [330, 70, 'Bellhaven'],
    [75, 220, 'Dunmere'],
    [330, 220, 'Archives'],
    [75, 375, '1907'],
    [200, 375, 'UNBUILT'],
    [330, 375, '2091'],
  ]
    .map(
      ([x, y, label], i) =>
        `<g transform="translate(${x} ${y})"><rect x="-40" y="-29" width="80" height="55" class="bluebox"/><path d="M-23 12h46M-20 7h40v-15h-40zM-24-8l24-13 24 13zM-12-8V7M0-8V7M12-8V7"/><text y="44">${label}</text></g>`,
    )
    .join('')}
  <image href="${snapshot}" x="150" y="168" width="100" height="104" preserveAspectRatio="xMidYMid slice"/>
  <rect x="150" y="168" width="100" height="104" fill="none" stroke="#ffcb5c"/><text x="200" y="292">YOUR OFFICE</text></g></svg></div>
  <p class="note">Your office has been operating without authorization since 1894. Fortunately, your application was submitted tomorrow.<br>— Margaret</p>` +
        button('offers', 'Review the new Charter', true),
      'Memorandum · 01',
    )
  }
  function opening(next) {
    if (next.post) {
      const { levels, id } = next.post
      const starts = levels.flatMap((n, i) => (n ? [w.chapters[id].short[i] + ' level ' + n] : []))
      return starts.length ? 'Starting branches · ' + starts.join(', ') + '.' : w.file(next)[1]
    }
    if (next.book.region) {
      const network = next.book.region
      return (
        c.fleet(network) +
        ' trains across three towns · All stops.' +
        (network.depots[0] ? ' All depots start at level ' + network.depots[0] + '.' : '')
      )
    }
    const fittings = next.fits.flatMap((r, i) => (r[0] < 0 ? [] : [m.trees[i][0][r[0]][0]]))
    return (
      'Your line starts automated.' +
      (fittings.length ? ' Starting fittings · ' + fittings.join(', ') + '.' : '') +
      (next.trains.length === 3 ? ' Timetable certified.' : '')
    )
  }
  function receipt(next, promotion) {
    const a = next.registry
    const number = (n, name) => n + ' ' + name + (n === 1 ? '' : 's')
    const funded = s.patents.flat().length
    const kept = `${funded ? number(funded, 'patent') : 'Patents'} (tiers 3–10), ${b().laws.length ? number(b().laws.length, 'Charter project') : 'Charter projects'}, <span id="nextFinds">${next.book.found.length}</span> Museum finds, game unlocks, case progress and lifetime returns.`
    const carries = c.has(s, 10)
      ? ' (includes <span id="carriedCash">$' + exact(c.carriedCash(s)) + '</span> carried over)'
      : ''
    const start = `<span id="nextBudget">$${exact(next.cash)}</span>${carries} · ${exact(next.n)} returns · ${fmt(m.rates(next).speed)}/min · ${m.limit(next) / 3600}h offline. Target ${exact(m.target(next))}. ${opening(next)}<br>Records · <span id="nextFiles">${a.files}</span> filed, ${number(a.staff, 'clerk')}, ${a.level} of 4 studies.`
    return `<div class="reform-receipt">
      ${operational(resetItems() + ', cash and Records.' + (promotion ? ' The old office stops earning income.' : ''), 'Resets')}
      ${permanent(kept, 'You keep')}
      <div class="restart"><strong>${promotion ? 'New office' : 'Next run'} · ${scopes[scope(next)]}</strong><span>${start}</span></div>
    </div>`
  }
  function offer(keepScroll = false) {
    const next = m.preview(s, order)
    if (!next) return
    const d = b(),
      promotion = scope(next) > scope(s)
    const [name, desc, bonus] = terms(next)
    const scroll = keepScroll ? modal.scrollTop : 0
    const options = c
      .choices(s)
      .map((i) =>
        choice('order', i, (d.finished.includes(i) ? '✓ ' : '') + c.mandates[i][0], order === i),
      )
      .join('')
    dialog(
      next.post
        ? promotion
          ? 'Promotion · ' + scopes[scope(next)]
          : w.file(next)[0]
        : promotion
          ? 'Promote to Superintendent'
          : 'Reform the Bureau?',
      `<div class="sealrow"><b id="earnedSeals">+${c.award(s)} Seals</b><span>${d.seals} → <span id="nextSeals">${next.book.seals}</span> · +30% base speed</span></div>
   ${d.order ? '<p class="fine" id="mandateBonus">' + bonusText() + '</p>' + shortcut() : ''}
   ${receipt(next, promotion)}
   ${next.post && promotion ? `<p class="note">${w.chapters[next.post.id].intro}</p>` : ''}
   <h3>Choose the next Mandate</h3><div class="orders">${options}</div>
   <section class="order"><b>${name}</b><p>${desc}</p>${order ? '<small>Bonus · +' + (c.has(s, 34) ? 4 : 2) + ' Seals</small><p>' + bonus + '</p>' : ''}</section>
   ` +
        button('reform', promotion ? 'Sign promotion' : 'Sign reform', true, order) +
        button('close', 'Keep this office'),
      'Reform ' + pad(s.career + 1) + ' · ' + exact(s.n) + ' returns',
    )
    if (keepScroll) modal.scrollTop = scroll
  }
  function update() {
    if (!modal.open || !modal.querySelector('#earnedSeals')) return
    const next = m.preview(s, order)
    const write = (id, value) => {
      const el = document.getElementById(id)
      if (el && el.textContent !== String(value)) el.textContent = value
    }
    write('earnedSeals', '+' + c.award(s) + ' Seals')
    write('nextSeals', next.book.seals)
    write('nextBudget', '$' + exact(next.cash))
    write('carriedCash', '$' + exact(c.carriedCash(s)))
    write('nextFiles', next.registry.files)
    write('nextFinds', next.book.found.length)
    if (b().order) write('mandateBonus', bonusText())
  }
  function signed(promotion) {
    const d = b()
    const next = terms(s)
    dialog(
      s.post ? scopes[s.post.id] : promotion ? 'Regional Operations' : 'Charter ratified',
      `<section class="order"><b>${next[0]}</b><p>${next[1]}</p></section><p>${s.post ? w.file(s)[0] + ' · ' + w.chapters[s.post.id].lesson : promotion ? 'The railway now earns your income. Assign trains to cover each town. When a depot fills, expand it or move its spare train.' : 'Margaret has filed your application in the order it will be received.'}</p>` +
        button('charter', 'Spend Seals · ' + d.seals, true) +
        button('engineering', 'Machine patents · Permanent') +
        button('museum', 'Museum · ' + d.found.length + ' finds') +
        button(
          'close',
          s.post ? 'Open the office' : d.region ? 'Run the network' : 'Start the line',
        ),
      'Reform ' + pad(s.career) + ' · +' + d.history[0][2] + ' Seals',
    )
  }
  function act(cmd, id) {
    switch (cmd) {
      case 'career':
        home()
        break
      case 'logbook':
        history()
        break
      case 'review':
        review()
        break
      case 'offers':
        offer()
        break
      case 'order':
        order = id
        offer(true)
        break
      case 'museum': {
        const i = b().found.find((k) => !b().display.includes(k))
        if (i != null) {
          plate = i
          caseId = Math.floor(i / 6)
        }
        museum()
        break
      }
      case 'collection':
        caseId = id
        plate = id * 6
        museum()
        break
      case 'plate':
        plate = id
        museum()
        break
      case 'exhibit':
        if (exhibit(s)) {
          sound.chime(880)
          render()
          museum()
        }
        break
      case 'charter':
        projects()
        break
      case 'section':
        branch = id
        node = id * 7
        projects()
        break
      case 'project':
        node = id
        projects()
        break
      case 'ratify':
        if (c.buy(s, id)) {
          m.inspect(s)
          sound.knock('metal')
          render()
          projects()
        }
        break
      case 'reform': {
        const before = scope(s)
        if (id === order && sign(order)) {
          branch = 0
          node = 0
          signed(scope(s) > before)
        }
        break
      }
      default:
        return false
    }
    save()
    return true
  }
  return { review, act, update }
}
