import * as t from './patents.js'
import * as m from './model.js'
import * as c from './career.js'
import { icon, fmt, money } from '../ui.js'
import { chapters } from './frontier.js'

const seals = (n) => n + (n === 1 ? ' Seal' : ' Seals')
export function engineering(s, { dialog, button, modal, save, sound, render, focus }) {
  let machine = 0,
    level = 0,
    side = 0
  const active = (i, j) => (j < 2 ? s.fits[i][j] : (s.patents[i][j - 2] ?? -1))
  function reason(i, j) {
    if (j >= 2) return t.requirement(s, i, j - 2)
    return s.book.region ? 'Municipal service automated' : m.requirement(s, i, j)
  }
  function list() {
    const cards = m.rooms
      .slice(0, 6)
      .map((name, i) => {
        const count = s.patents[i].length
        const rule =
          count === 8
            ? 'Complete'
            : t.requirement(s, i, count) || 'Tier ' + (count + 3) + ' · ' + seals(t.costs[count])
        return button(
          'schematic',
          `<span class="case-title">${name}<small>${count}/8 patents · ${rule}</small></span>`,
          false,
          i,
        )
      })
      .join('')
    dialog(
      'Machine blueprints',
      '<p class="fine">The first two tiers run locally. Tiers 3–10 stay with you through every promotion. Fund a tier once with Seals. Switch its two patents for free.</p>' +
        cards +
        button('roadmap', 'Promotion map') +
        button('career', 'Charter and Museum'),
      'Engineering · ' + seals(s.book.seals),
    )
  }
  function roadmap() {
    const current = t.scope(s)
    const offset = s.post
      ? s.career - t.ranks[current] - s.post.round
      : s.book.region
        ? Math.max(0, s.career + 1 - t.ranks[2])
        : 0
    dialog(
      'Promotion map',
      `<p class="fine">One office at a time. Your cases, Museum, Charter and patents travel with you. A signature is always required.</p><div class="ladder">${t.scopes.map((title, i) => `<article class="${current === i ? 'here' : ''}"><small>${current === i ? 'Current office' : i < current ? '✓ Completed' : 'Reform ' + (t.ranks[i] + offset)}</small><strong>${title}</strong><p>${i < 2 ? ['Automate the line and recover 1894.', 'Connect three towns by rail.'][i] : chapters[i].intro}</p></article>`).join('')}</div>` +
        button('engineering', 'Machine blueprints') +
        button('close', 'Back to work'),
      'Career · ' + s.career + (s.career === 1 ? ' reform' : ' reforms'),
    )
  }
  function drawTree(keep = false) {
    const y = keep ? modal.querySelector('.tech-scroll')?.scrollTop : 0
    const choices = (j) =>
      j < 2
        ? m.trees[machine][j].map(([name, sub, desc]) => ({ name, sub, desc }))
        : t.patents[machine][j - 2]
    const rows = Array.from({ length: 10 }, (_, j) => {
      const installed = active(machine, j)
      const rule = reason(machine, j)
      const status =
        rule ||
        (installed >= 0
          ? '✓ Fitted'
          : j < 2
            ? money(m.cashFor(machine, j, s))
            : seals(t.costs[j - 2]))
      return `<section data-level="${j}" class="${rule ? 'sealed' : ''}"><div><b>${String(j + 1).padStart(2, '0')}</b> ${rule ? icon('lock', 12) : ''}${status}</div>${choices(
        j,
      )
        .map(
          ({ name }, k) =>
            `<button data-do="inspectPatent" data-id="${2 * j + k}" class="${installed === k ? 'fitted' : ''}" aria-pressed="${j === level && side === k}">${installed === k ? '✓ ' : ''}${name}</button>`,
        )
        .join('')}</section>`
    }).join('')
    const entry = choices(level)[side]
    const why = reason(machine, level)
    const own = active(machine, level)
    const price = own < 0 ? t.costs[level - 2] : 0
    const data = machine * 20 + 2 * level + side
    const label =
      why ||
      (own === side
        ? 'Installed'
        : price > s.book.seals
          ? 'Need ' +
            (price - s.book.seals) +
            (price - s.book.seals === 1 ? ' more Seal' : ' more Seals')
          : price
            ? 'Patent · ' + seals(price)
            : 'Switch · Free')
    const action =
      level < 2
        ? m.visible(s, machine)
          ? button('localFit', 'Preview on machine', true, data)
          : '<p>' + why + '</p>'
        : `<button class="primary wide" data-do="patent" data-id="${data}" ${why || own === side || price > s.book.seals ? 'disabled' : ''}>${label}</button>`
    const preview = level < 2 ? entry.sub + ' · ' + entry.desc : entry.desc + '. ' + context(entry)
    dialog(
      m.rooms[machine],
      `<div class="tech-scroll blueprint" tabindex="0">${rows}</div><section class="tech-detail"><small>Tier ${level + 1} · ${level < 2 ? 'Local fitting' : 'Permanent · ' + (price ? seals(price) + ' · ' : '') + seals(s.book.seals) + ' held'}</small><h3>${entry.name}</h3><p>${preview}</p><div><button class="sub" data-do="engineering">Machines</button>${action}</div></section>`,
      'One per tier · Effects stack',
    )
    const scroller = modal.querySelector('.tech-scroll')
    const current = scroller.querySelector('[data-level="' + level + '"]')
    scroller.scrollTop = keep
      ? y
      : current.offsetTop - (scroller.clientHeight - current.offsetHeight) / 2
    if (keep) {
      const btn = current.querySelector('[aria-pressed=true]')
      btn.focus({ preventScroll: true })
      const top = current.offsetTop
      if (
        top < scroller.scrollTop ||
        top + current.offsetHeight > scroller.scrollTop + scroller.clientHeight
      )
        scroller.scrollTop = top - (scroller.clientHeight - current.offsetHeight) / 2
    }
  }
  function context(entry) {
    const idx = ['first', 'second', 'third'].indexOf(entry.key)
    if (idx !== -1)
      return (
        'Applies to ' +
        (s.post ? chapters[s.post.id].names : s.book.region ? c.towns : m.short)[idx] +
        '.'
      )
    if (entry.key === 'discount') return 'Applies to fittings, rail and branch upgrades.'
    if (entry.key === 'museum')
      return fmt(entry.amount * s.book.display.length) + '% from your displays.'
    if (entry.key === 'legacy') return 'Paid at the next reform.'
    if (entry.key === 'case') return 'Applies to first wins in all ten games.'
    return ''
  }
  function act(cmd, id) {
    switch (cmd) {
      case 'roadmap':
        roadmap()
        break
      case 'engineering':
        list()
        break
      case 'expanded':
        machine = Math.floor(id / 20)
        level = Math.floor((id % 20) / 2)
        side = id % 2
        drawTree()
        break
      case 'schematic':
        machine = id
        level = s.career ? Math.min(9, 2 + s.patents[id].length) : 0
        side = Math.max(0, active(id, level))
        drawTree()
        break
      case 'inspectPatent':
        level = Math.floor(id / 2)
        side = id % 2
        drawTree(true)
        break
      case 'localFit':
        modal.close()
        focus(machine, true, false, false, level, side)
        break
      case 'patent':
        if (id === machine * 20 + 2 * level + side && t.install(s, machine, level - 2, side)) {
          c.sync(s)
          save()
          sound.knock('metal')
          sound.chime(830, 120)
          render()
          drawTree(true)
        }
        break
      default:
        return false
    }
    return true
  }
  return { act }
}
