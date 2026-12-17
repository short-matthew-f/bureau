import { operational, permanent, tierKey } from './upgrade-labels.js'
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
    return s.book.region ? 'Municipal office retired' : m.requirement(s, i, j)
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
      tierKey(!!s.book.region) +
        `<p class="fine">${s.book.region ? 'The municipal line no longer earns income. Your patents still work in this office.' : 'Spend cash on fittings and Seals on patents.'} Each funded tier adds one effect. Switch options for free.</p>` +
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
      `<p class="fine">Each promotion replaces the current office and its income. Your cases, Museum, Charter and patents travel with you.</p><div class="ladder">${t.scopes.map((title, i) => `<article class="${current === i ? 'here' : ''}"><small>${current === i ? 'Current office' : i < current ? '✓ Completed' : 'Reform ' + (t.ranks[i] + offset)}</small><strong>${title}</strong><p>${i < 2 ? ['Automate the line and recover 1894.', 'Connect three towns by rail.'][i] : chapters[i].intro}</p></article>`).join('')}</div>` +
        button('engineering', 'Machine blueprints') +
        button('close', 'Back to work'),
      'Career · ' + s.career + (s.career === 1 ? ' reform' : ' reforms'),
    )
  }
  // Only frame the selected row on entry or rotation. Never pin it while browsing.
  function frameSelection(scroller, current) {
    const bottom = current.offsetTop + current.offsetHeight
    if (bottom <= scroller.clientHeight) scroller.scrollTop = 0
    else scroller.scrollTop = current.offsetTop - (scroller.clientHeight - current.offsetHeight) / 2
  }
  window.addEventListener('resize', () => {
    const selected = modal.querySelector('.tech-scroll [aria-pressed="true"]')
    if (modal.open && selected)
      frameSelection(selected.closest('.tech-scroll'), selected.closest('section'))
  })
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
          ? j < 2
            ? '✓ Fitted'
            : '✓ Funded'
          : j < 2
            ? money(m.cashFor(machine, j, s))
            : seals(t.costs[j - 2]))
      const heading =
        j === 0
          ? operational(s.book.region ? 'Retired' : 'Reset at reform', 'Fittings · 1–2')
          : j === 2
            ? permanent('Permanent', 'Patents · 3–10')
            : ''
      return (
        heading +
        `<section data-level="${j}" class="${j < 2 ? 'fitting-row' : 'patent-row'} ${rule ? 'sealed' : ''}"><div><b>${String(j + 1).padStart(2, '0')}</b> ${rule ? icon('lock', 12) : ''}${status}</div>${choices(
          j,
        )
          .map(
            ({ name }, k) =>
              `<button data-do="inspectPatent" data-id="${2 * j + k}" class="${installed === k ? 'fitted' : ''}" aria-pressed="${j === level && side === k}">${installed === k ? '✓ ' : ''}${name}</button>`,
          )
          .join('')}</section>`
      )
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
    const duration =
      level < 2
        ? operational(
            s.book.region ? 'Retired' : 'Resets at reform',
            'Tier ' + (level + 1) + ' · Fitting',
          )
        : permanent(
            'Permanent' + (price ? ' · ' + seals(price) : ''),
            'Tier ' + (level + 1) + ' · Patent',
          )
    dialog(
      m.rooms[machine],
      `<div class="tech-scroll blueprint" tabindex="0">${rows}</div><section class="tech-detail">${duration}<h3>${entry.name}</h3><p>${preview}</p><div><button class="sub" data-do="engineering">Machines</button>${action}</div></section>`,
      seals(s.book.seals) + ' · Free switches',
    )
    const scroller = modal.querySelector('.tech-scroll')
    const current = scroller.querySelector('[data-level="' + level + '"]')
    if (keep) {
      scroller.scrollTop = y
      current.querySelector('[aria-pressed=true]').focus({ preventScroll: true })
      if (
        current.offsetTop >= y &&
        current.offsetTop + current.offsetHeight <= y + scroller.clientHeight
      )
        return
    }
    frameSelection(scroller, current)
  }
  function context(entry) {
    const idx = ['first', 'second', 'third'].indexOf(entry.key)
    if (idx !== -1)
      return (
        'Applies to ' +
        (s.post ? chapters[s.post.id].names : s.book.region ? c.towns : m.short)[idx] +
        ' now. Follows the same branch position after promotion.'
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
