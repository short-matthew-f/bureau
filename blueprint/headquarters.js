import { operational, permanent } from './upgrade-labels.js'
import * as w from './frontier.js'
import * as m from './model.js'
import { scopes } from './patents.js'
import { money, fmt, pad, icon } from '../ui.js'
import { moving } from '../motion.js'
const $ = (id) => document.getElementById(id)
const ids = [0, 1, 2]
const signs = ['↑', '→', '↓', '←']
const positions = [
  null,
  null,
  [
    [82, 92],
    [210, 208],
    [338, 92],
  ],
  [
    [96, 192],
    [210, 65],
    [324, 192],
  ],
  [
    [78, 140],
    [210, 140],
    [342, 140],
  ],
  [
    [98, 91],
    [322, 91],
    [210, 213],
  ],
  [
    [86, 176],
    [210, 70],
    [334, 176],
  ],
]
const links = [
  '',
  '',
  'M82 92V150H210V208H338V92',
  'M96 192L210 65L324 192Z',
  'M78 140C112 -19 308 299 342 140C308 -19 112 299 78 140',
  'M98 91Q210 -4 322 91Q328 218 210 213Q92 218 98 91',
  'M86 176Q98 53 210 70Q326 28 334 176Q210 270 86 176',
]
const symbols = [
  null,
  null,
  ['files', 'stamp', 'mail'],
  ['compass', 'globe', 'plane'],
  ['clock-arrow-up', 'clock-3', 'hourglass'],
  ['lightbulb', 'sparkles', 'fingerprint'],
  ['sun', 'moon', 'star'],
]
function engraving(p, i) {
  const rings = Array.from(
    { length: 12 },
    (_, j) => `<path transform="rotate(${j * 30})" d="M0 -39v${j % 3 ? 3 : 7}"/>`,
  ).join('')
  const glyph = icon(symbols[p.id][i], 43).replace('<svg', '<svg x="-21.5" y="-21.5"')
  if (p.id === 4 || p.id === 6) {
    const angle = p.id === 6 ? p.dials[i] * 90 : i * 127 + 25
    return `<g stroke="#b0eded" stroke-width="2">${rings}<path stroke="#ffcb5c" stroke-width="5" transform="rotate(${angle})" d="M0 6V-26l-6 8m6-8 6 8"/><circle r="4" fill="#fff7cf"/></g>`
  }
  return glyph
}
function plate(s, selected) {
  const p = s.post,
    c = w.chapters[p.id]
  const path = links[p.id]
  const stars = Array.from(
    { length: 48 },
    (_, i) =>
      `<circle cx="${(i * 173 + i * i * 13) % 413}" cy="${(i * i * 19 + i * 41) % 277}" r="${(i % 3) * 0.6 + 0.5}"/>`,
  ).join('')
  const backgrounds = [
    null,
    null,
    '<path d="M0 25L96 19L172 55L248 28L364 32L412 118L368 227L215 277L75 245L8 169ZM150 45L126 179L162 268M282 32L254 155L287 254"/>',
    '<circle cx="210" cy="151" r="138"/><ellipse cx="210" cy="151" rx="68" ry="138"/><path d="M72 151H348M96 72Q210 145 324 72M96 228Q210 155 324 228"/>',
    '<path d="M0 140H420M210 6V274"/><circle cx="210" cy="140" r="115"/><circle cx="210" cy="140" r="98" stroke-dasharray="2 6"/>',
    '<circle cx="165" cy="108" r="94"/><circle cx="255" cy="108" r="94"/><circle cx="210" cy="174" r="94"/>',
    `<g fill="#bfefff">${stars}</g><ellipse cx="210" cy="140" rx="184" ry="93" transform="rotate(18 210 140)"/><ellipse cx="210" cy="140" rx="184" ry="93" transform="rotate(-18 210 140)"/>`,
  ]
  return `<svg viewBox="0 0 420 284" aria-label="${scopes[p.id]} · branch quotas"><g stroke="#86d6ed" fill="none" stroke-width="1.7" opacity=".5">${backgrounds[p.id]}</g>
 <path d="${path}" class="bed"/><path d="${path}" class="rail"/>
 ${moving() ? ids.map((i) => `<g fill="#ffcb5c" stroke="#092943" stroke-width="2"><circle r="7"/><animateMotion dur="6s" begin="-${i * 2}s" repeatCount="indefinite" path="${path}" keyPoints="${p.id === 3 && p.mode === 1 ? '1;0' : '0;1'}" keyTimes="0;1" calcMode="linear"/></g>`).join('') : ''}
 ${positions[p.id]
   .map(
     (
       [x, y],
       i,
     ) => `<g data-do="unit" data-id="${i}" transform="translate(${x} ${y})" class="instrument ${i === selected ? 'inspecting' : ''}">
 <circle r="43" fill="#092943" stroke="currentColor" stroke-width="2"/><circle r="47" pathLength="100" stroke-width="5" stroke="#71e8ce" fill="none" id="arc${i}" transform="rotate(-90)"/>
 ${engraving(p, i)}<rect x="-57" y="33" width="114" height="36" rx="2" fill="#092943" stroke="currentColor"/>
 <text y="56" id="progress${i}"></text></g>`,
   )
   .join('')}</svg>`
}
const percent = (n) => Math.min(100, Math.floor(n * 100)) + '%'
const duration = (min) =>
  !min
    ? 'Complete'
    : min < 60
      ? Math.ceil(min) + 'm'
      : min >= 1440
        ? Math.floor(min / 1440) + 'd ' + Math.floor((min % 1440) / 60) + 'h'
        : Math.floor(min / 60) + 'h ' + Math.floor(min % 60) + 'm'
export function headquarters(
  s,
  { dialog, button, modal, sound, render, slip, archiveDesk, review },
) {
  let selected = 3,
    key = ''
  const name = (i) => w.chapters[s.post.id].names[i]
  const left = (i, r) => Math.max(0, w.quota(s, i) - s.post.done[i]) / r.rates[i]
  const eta = (r) =>
    duration(Math.max(0, (w.target(s) - s.n) / r.speed, ...ids.map((i) => left(i, r))))
  function note(i, r) {
    const p = s.post,
      j = (i + 1) % 3
    switch (p.id) {
      case 2:
        return `${p.staff[i]} staff · capacity ${fmt(r.detail[i], 2)}. ${r.detail[i] === Math.min(...r.detail) ? 'This region limits assembly.' : 'Move a clerk to ' + name(j) + ' if it needs help.'}`
      case 3:
        return `${['No duty', 'Standard duty', 'High duty'][p.duties[i]]} · imports ${fmt(r.detail[i], 2)}. Exports ${fmt(r.strength[i], 2)} to ${p.mode === 2 ? 'the best port' : name((i + 1 + p.mode) % 3)}.`
      case 4:
        return `${Math.floor(p.bank)} minutes saved. ${p.loan === 1 ? 'One borrowed hour due.' : 'Spend saved time at this era’s current rate.'}`
      case 5:
        return `${w.chapters[5].materials[i]} ${fmt(r.detail[i][0], 2)} + ${w.chapters[5].materials[j]} ${fmt(r.detail[j][1], 2)}. The smaller supply sets output.`
      case 6:
        return `Signal ${signs[p.dials[i]]} · target ${signs[w.signals(s)[i]]}. Turning also moves ${name(j)} clockwise.`
    }
  }
  function paint() {
    const p = s.post,
      c = w.chapters[p.id],
      r = m.rates(s),
      i = selected
    const mark = [p.id, p.round, i, p.mode, ...p.dials, moving()].join()
    if (key !== mark) {
      key = mark
      $('district').innerHTML = plate(s, i)
      $('places').innerHTML = [3, ...ids]
        .map(
          (k) =>
            `<button data-do="unit" data-id="${k}" ${k === i ? 'aria-current="location"' : ''}>${c.short[k] || 'Office'}</button>`,
        )
        .join('')
    }
    for (const k of ids) {
      const ratio = p.done[k] / w.quota(s, k)
      $('arc' + k).setAttribute('stroke-dasharray', Math.min(100, 100 * ratio) + ' 100')
      $('progress' + k).textContent =
        p.id === 6
          ? signs[p.dials[k]] + ' / ' + signs[w.signals(s)[k]]
          : c.short[k] + ' ' + percent(ratio)
    }
    $('zoom').hidden = $('nodes').hidden = $('lineStatus').hidden = true
    $('plans').textContent = 'Policy'
    $('office').textContent = scopes[p.id]
    $('plate').textContent = `FILE ${pad(1 + (p.round % 4))}/04 · ${c.modes[p.mode]}`
    $('goal').textContent = '↗ ' + m.priority(s).title
    const waiting = w.requirement(s)
    if (i === 3) {
      const [title, story] = w.file(s)
      slip(
        `${fmt(s.n)} / ${fmt(w.target(s))} · ${w.done(s) ? 'Target met' : waiting || eta(r)}`,
        title,
        story + ' ' + (p.verdict >= 0 ? 'Final receipt filed.' : c.intro),
        m.reformable(s)
          ? w.reviewTitle(s)
          : w.finalFile(s) && w.done(s)
            ? 'Resolve File 000'
            : 'Manage office',
        'Records',
      )
    } else
      slip(
        `${fmt(r.rates[i])}/min · ${duration(left(i, r))}`,
        name(i) + ' · ' + percent(p.done[i] / w.quota(s, i)),
        note(i, r),
        'Manage branch',
        'Records',
      )
  }
  function overview() {
    const p = s.post,
      c = w.chapters[p.id],
      r = m.rates(s)
    dialog(
      w.file(s)[0],
      `<p>${c.lesson}</p><section class="order"><div class="spread">Returns <b id="worldTotal"></b></div><progress id="worldBar" max="${w.target(s)}" value="${s.n}"></progress><div id="worldTime"></div></section>` +
        (w.brief(s) ? button('grants', 'Choose a policy grant', true) : '') +
        (p.id === 4 ? clock() : '') +
        (p.id === 6 ? hint() : '') +
        operational('Policies, grants and branch levels reset at reform.') +
        c.modes
          .map((mode, i) => {
            const copy = { ...s, post: { ...p, mode: i } }
            const offer = m.rates(copy)
            return button(
              'policy',
              `<span class="case-title">${i === p.mode ? '✓ ' : ''}${mode} · ${fmt(offer.output)}/min<small>${c.terms[i]} · ${money(offer.income)}/min</small></span>`,
              i === p.mode,
              i,
            )
          })
          .join('') +
        ids
          .map((i) => button('tune', `${name(i)} <small data-progress="${i}"></small>`, false, i))
          .join('') +
        permanent('Follow you to every office', 'Patents') +
        button('engineering', 'Machine patents · ' + s.book.seals + ' Seals') +
        button('roadmap', 'Promotion map') +
        button('close', 'Back to work'),
      scopes[p.id],
    )
    update()
  }
  function hint() {
    const i = w.bearing(s)
    return i < 0
      ? '<p class="note">All receivers aligned.</p>'
      : button('tune', 'Hint · Turn ' + name(i), true, i)
  }
  function clock() {
    const p = s.post
    return (
      `<p class="note" id="clockBank"></p>` +
      (p.loan === 1 ? button('repay', 'Repay one hour', true, 0) : '')
    )
  }
  function manage(i) {
    selected = i
    paint()
    const p = s.post,
      c = w.chapters[p.id],
      r = m.rates(s),
      j = (i + 1) % 3
    const price = w.price(s, i),
      load = w.shipment(s, i)
    const specialized = () => {
      switch (p.id) {
        case 2:
          return ids
            .map((k) =>
              button(
                'transfer',
                `<span class="case-title">${name(k)} · ${p.staff[k]} staff<small>Capacity ${fmt(r.detail[k], 2)} · Send one to ${name((k + 1) % 3)}</small></span>`,
                false,
                k,
              ),
            )
            .join('')
        case 3:
          return (
            ids
              .map((k) =>
                button(
                  'tariff',
                  `<span class="case-title">${name(k)} · ${['No', 'Standard', 'High'][p.duties[k]]} duty<small>Import ${fmt(r.detail[k], 2)} · Export ${fmt(r.strength[k], 2)}</small></span>`,
                  false,
                  k,
                ),
              )
              .join('') +
            '<p class="fine">Tap to cycle. Higher duties pay more but reduce import capacity.</p>'
          )
        case 4:
          return (
            clock() +
            button('withdraw', 'Send up to 120 saved minutes', false, i) +
            (p.loan === 0
              ? button('borrow', 'Borrow one hour · repay before reform', false, i)
              : '')
          )
        case 5:
          return (
            ids
              .map((k) =>
                button(
                  'divide',
                  `<span class="case-title">${c.materials[k]} · ${25 * p.split[k]}% to ${name(k)}<small>${100 - 25 * p.split[k]}% to ${name((k + 2) % 3)}</small></span>`,
                  false,
                  k,
                ),
              )
              .join('') + '<p class="fine">Tap an ingredient to change the split by 25%.</p>'
          )
        case 6:
          return (
            `<div class="dials">${ids.map((k) => `<button ${w.bearing(s) < 0 ? 'disabled' : ''} data-do="turn" data-id="${k}">${c.short[k]}<b>${signs[p.dials[k]]}</b>Target ${signs[w.signals(s)[k]]}</button>`).join('')}</div>` +
            (w.bearing(s) < 0
              ? hint()
              : '<p class="fine">Hint · Turn ' + name(w.bearing(s)) + '</p>')
          )
      }
    }
    const next = { ...s, post: structuredClone(p) }
    next.post.levels[i]++
    const delta = m.rates(next).output - r.output
    dialog(
      name(i),
      operational('Branch upgrades reset at reform.') +
        `<section class="order"><div class="spread"><b>${fmt(r.rates[i])}/min</b><span data-progress="${i}"></span></div><p>${note(i, r)}</p></section>` +
        (isFinite(price)
          ? button(
              'develop',
              `<span class="case-title">Expand · ${money(price)}<small>${delta > 0.01 ? '+' + fmt(delta) + '/min overall' : 'Other branches limit output'}</small></span>`,
              true,
              i,
            )
          : load.open
            ? button(
                'express',
                `<span class="case-title">Express · ${money(load.cost)}<small>Deliver ${fmt(load.count)} now toward this quota and the total. No fees. Each shipment raises the price office-wide.</small></span>`,
                true,
                i,
              )
            : '<p>Fully expanded.</p>') +
        '<div class="fine" id="afford"></div>' +
        `<p class="fine">${c.lesson}</p>` +
        specialized() +
        button('network', 'Office policy') +
        button('close', 'Back to work'),
      `Level ${p.levels[i]}/10 · <span id="postFunds"></span>`,
    )
    update()
  }
  function grants() {
    const p = s.post
    dialog(
      'Policy grant',
      operational('Grants expire at reform.') +
        '<p>Choose one grant at 25%, 50% and 75% of your target.</p>' +
        ['+20% overall returns', '+60% fees', '+35% output at ' + name((3 - (p.round % 3)) % 3)]
          .map((label, k) => button('brief', label, false, k))
          .join('') +
        button('close', 'Decide later'),
      'Grant ' + (p.briefs.length + 1) + '/3',
    )
  }
  function ending() {
    const v = s.post.verdict
    if (v >= 0)
      return dialog(
        w.endings[v][0],
        `<p class="note">${w.endings[v][2]}</p><p>You returned the last lost thing. Keep this office or sign another reform to visit a new universe. Your signed endings stay in the Charter.</p>` +
          button('review', 'Begin another universe') +
          button('close', 'Stay here', true),
        'File 000 · Closed',
      )
    dialog(
      'The last return',
      '<p>Everything has been claimed except the Bureau itself. Margaret slides a form across your desk. Three boxes. One signature.</p>' +
        w.endings
          .map(([a, b], i) =>
            button('consider', `<span class="case-title">${a}<small>${b}</small></span>`, false, i),
          )
          .join(''),
      'File 000 · Final disposition',
    )
  }
  function goal() {
    const a = m.priority(s)
    if (a.action === 'reform') return review()
    if (a.action === 'brief') return grants()
    if (a.action === 'verdict') return ending()
    if (a.action === 'tune') return manage(a.id)
    overview()
  }
  function act(cmd, id) {
    if (!s.post) return false
    switch (cmd) {
      case 'goal':
        modal.close()
        goal()
        break
      case 'unit':
        selected = id
        paint()
        break
      case 'tune':
        manage(id)
        break
      case 'plans':
      case 'rates':
      case 'network':
        overview()
        break
      case 'secondary':
      case 'goto':
        archiveDesk()
        break
      case 'primary':
        if (selected !== 3) manage(selected)
        else if (m.reformable(s) || (w.finalFile(s) && w.done(s))) goal()
        else overview()
        break
      case 'grants':
        grants()
        break
      case 'consider':
        dialog(
          'Sign the last return?',
          `<p>${w.endings[id][0]}. This closes File 000 for this universe.</p>` +
            button('verdict', 'Sign · ' + w.endings[id][0], true, id) +
            button('final', 'Back'),
          'Permanent receipt',
        )
        break
      case 'final':
        ending()
        break
      case 'withdraw':
      case 'borrow':
        if (m.sendTime(s, id, cmd === 'borrow')) {
          sound.knock('metal')
          render()
          manage(id)
        }
        break
      case 'receipts':
        dialog(
          'Final receipts',
          w.endings
            .map(([a, , b], i) =>
              s.endings & (1 << i)
                ? `<h3>${a}</h3><p>${b}</p>`
                : '<p class="fine">Unfiled disposition</p>',
            )
            .join('') +
            permanent('Endowments apply in every universe.') +
            button('legacy', 'Endow a universe · 20 Seals', s.book.seals >= 20, 0) +
            `<p>Each endowment adds 2% to the permanent output multiplier. Currently +${2 * s.legacy}%. You hold ${s.book.seals} Seals.</p>`,
          'Archive · File 000',
        )
        modal.querySelector('[data-do=legacy]').disabled = s.book.seals < 20
        break
      case 'legacy':
      case 'develop':
      case 'express':
      case 'transfer':
      case 'policy':
      case 'brief':
      case 'tariff':
      case 'divide':
      case 'turn':
      case 'repay':
      case 'verdict':
        if (w.operate(s, cmd, id)) {
          sound.knock('metal')
          render()
          if (cmd === 'brief') modal.close()
          else if (cmd === 'verdict') ending()
          else if (cmd === 'legacy') act('receipts')
          else if (cmd === 'policy' || cmd === 'repay') overview()
          else {
            const offset = modal.scrollTop
            manage(selected)
            modal.scrollTop = offset
          }
        }
        break
      default:
        return false
    }
    return true
  }
  function update() {
    if (!modal.open) return
    const p = s.post
    if ($('worldTotal')) {
      $('worldTotal').textContent = fmt(s.n) + ' / ' + fmt(w.target(s))
      $('worldBar').value = s.n
      $('worldTime').textContent = w.requirement(s) || eta(m.rates(s)) + ' at current rates'
    }
    if ($('postFunds')) $('postFunds').textContent = money(s.cash)
    if ($('clockBank'))
      $('clockBank').textContent =
        Math.floor(p.bank) +
        ' min saved · ' +
        ['Advance available', '60 min due', 'Advance repaid'][p.loan]
    for (const el of modal.querySelectorAll('[data-progress]')) {
      const i = +el.dataset.progress
      el.textContent = fmt(Math.floor(p.done[i])) + ' / ' + fmt(w.quota(s, i))
    }
    for (const el of modal.querySelectorAll('button[data-do]')) {
      const i = +el.dataset.id
      switch (el.dataset.do) {
        case 'express':
        case 'develop': {
          const shipment = el.dataset.do === 'express'
          const load = w.shipment(s, i)
          const cost = shipment ? load.cost : w.price(s, i)
          el.disabled = s.cash < cost || (shipment && !load.open)
          $('afford').textContent =
            shipment && !load.open
              ? 'Quota covered.'
              : s.cash < cost
                ? 'Ready in about ' +
                  duration((cost - s.cash) / m.rates(s).income) +
                  ' at current fees.'
                : ''
          break
        }
        case 'transfer':
          el.disabled = p.staff[i] <= 1
          break
        case 'repay':
          el.disabled = p.bank < 60
          break
        case 'withdraw':
          el.disabled = p.bank < 1
          break
      }
    }
  }
  return {
    act,
    paint,
    update,
    reset() {
      selected = 3
      key = ''
    },
  }
}
