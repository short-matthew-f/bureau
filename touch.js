import { updateAim } from './demolition.js'
import { animate, resist } from './motion.js'
import { tick } from './feedback.js'
import { forecast } from './sorting.js'
import { travel } from './crates.js'
import { fits, shapes, lines, slide } from './puzzles.js'
import { sky, clocksBoard } from './play.js'
import { moveClock, trajectory, pickup, padAim, padMarker } from './routes.js'
import { adj } from './random.js'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export function bindGestures(main, get, move, action) {
  let state
  // Touch browsers may synthesize a click on a replacement cell after pointerup.
  // Cancel that compatibility event only for controls handled by this recognizer.
  main.addEventListener(
    'touchstart',
    (e) => {
      if (state?.touch && e.cancelable) e.preventDefault()
    },
    { passive: false },
  )
  const find = (q) => main.querySelector(q)
  function cancel() {
    const p = state
    if (!p) return
    state = null
    clearTimeout(p.hold)
    p.ghost?.remove()
    clearForecast()
    main.querySelectorAll('[data-arrival]').forEach((el) => delete el.dataset.arrival)
    main.querySelectorAll('.complete').forEach((el) => el.classList.remove('complete'))
    if (p.node) {
      p.node.style.translate = ''
      p.node.classList.remove('pressed')
    }
    main
      .querySelectorAll('.preview,.dragging,.canceled')
      .forEach((el) => el.classList.remove('preview', 'dragging', 'canceled'))
    if (get() === p.g) {
      if (p.g.id === 1) find('#surface').innerHTML = sky(p.g)
      if (p.g.id === 8) find('#surface').innerHTML = clocksBoard(p.g)
    }
  }
  main.addEventListener('contextmenu', (e) => {
    if (e.target.closest('.surface')) e.preventDefault()
  })
  main.addEventListener('pointerdown', (e) => {
    const g = get(),
      node = e.target.closest('[data-cell],[data-pack],[data-crate],[data-mark]')
    if (!g || state || !e.isPrimary || e.button !== 0 || !e.target.closest('.surface')) return
    const { id } = g
    if (
      ([3, 9].includes(id) && !node) ||
      (id === 8 && e.target.closest('.ticks')) ||
      (id === 6 && node?.dataset.pack == null) ||
      (id === 7 && !node) ||
      (id === 5 && node?.dataset.mark == null)
    )
      return
    const pad = e.target.closest('#aimPad')
    if (id === 1 && !pad && !e.target.closest('#sky')) return
    const board = pad || find(id === 1 ? '#sky' : '.board')
    if (!board || node?.disabled) return
    const r = board.getBoundingClientRect(),
      n = g.n
    const p = (state = {
      g,
      node,
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      r,
      step: r.width / n,
      touch: e.pointerType === 'touch',
      cell: Number(node?.dataset.cell),
      pad,
      aim: null,
      path: [],
      delta: 0,
      drag: false,
      slot: Number(node?.dataset.pack),
    })
    node?.classList.add('pressed')
    if (id === 7) {
      p.index = Number(node.dataset.crate)
      p.bounds = travel(g.boxes, p.index)
      p.vertical = g.boxes[p.index].step === 6
    }
    if (id === 8) {
      const line = g.replay ? g.echo : g.path
      p.redraw = p.cell === g.first && line.length > 0
      p.from = p.redraw ? g.first : (line.at(-1) ?? g.first)
      p.preview = structuredClone(g)
      if (p.redraw) p.preview[g.replay ? 'echo' : 'path'] = []
    }
    if ((id === 3 && g.pins) || id === 9)
      p.hold = setTimeout(() => {
        if (p !== state || p.drag) return
        p.held = true
        if (id === 3) move('pin', p.cell)
        else action('inspect-' + p.cell)
      }, 420)
    main.setPointerCapture(e.pointerId)
    if (!p.touch) e.preventDefault()
    if (id === 1) update(e)
  })
  const clearForecast = () =>
    main.querySelectorAll('.wave,.labelPreview').forEach((el) => {
      el.classList.remove('wave', 'labelPreview')
      delete el.dataset.ticket
    })
  function markForecast(p, target) {
    if (p.last === target) return
    p.last = target
    clearForecast()
    main.querySelectorAll('.gem.preview').forEach((el) => el.classList.remove('preview'))
    const f = forecast(p.g, p.cell, target)
    if (!f) return
    const cells = main.querySelectorAll('.gem')
    for (const i of f.hit) cells[i].classList.add('wave')
    for (const i of f.stops) cells[i].classList.add('preview')
    for (const [i, v] of Object.entries(f.created)) {
      cells[i].classList.add('labelPreview')
      cells[i].dataset.ticket = ['', '↔', '↕', '✦', '✹', 'P'][Math.floor(v / 10)]
    }
  }
  function update(e) {
    const p = state
    if (!p || p.id !== e.pointerId || p.held) return
    const { g, node, r, step } = p,
      n = g.n
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y,
      vert = Math.abs(dx) < Math.abs(dy)
    const x = e.clientX - r.left,
      y = e.clientY - r.top
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 7) p.drag = true
    // Commit the turn as soon as the finger crosses the threshold. Rebase
    // even on a straight run so a right angle can follow without lifting.
    if (g.id === 2) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) >= Math.max(10, step * 0.32)) {
        const d = vert ? (dy > 0 ? 2 : 0) : dx > 0 ? 1 : 3
        p.x = e.clientX
        p.y = e.clientY
        p.turned = true
        if (p.last !== d) {
          p.last = d
          move('dir', d)
        }
      }
      return
    }
    if (p.drag || g.id === 1) {
      p.dir = vert ? (dy > 0 ? 2 : 0) : dx > 0 ? 1 : 3
      if (g.id === 0 && node) {
        if (g.b[p.cell] >= 50) {
          p.target =
            x < 0 || y < 0 || x >= r.width || y >= r.height
              ? -1
              : Math.floor(x / step) + n * Math.floor(y / step)
          markForecast(p, p.target)
          return
        }
        if (g.locks?.[p.cell]) return
        if (g.locks) markForecast(p, adj(p.cell, n)[p.dir])
        node.style.translate = p.offset = vert
          ? '0 ' + clamp(dy, -step, step) + 'px'
          : clamp(dx, -step, step) + 'px 0'
        node.classList.add('dragging')
      }
      if (g.id === 1) {
        const lift = p.touch ? Math.min(68, r.height * 0.26) : 0
        p.aim = p.pad
          ? padAim(x, y, r.width, r.height)
          : [
              clamp(Math.round((100 * x) / r.width), 18, 91),
              clamp(Math.round((78 * (y - lift)) / r.height), 6, 55),
            ]
        p.cancel = x < 0 || x > r.width || y < 0 || y > r.height
        find('#crosshair').setAttribute('transform', `translate(${p.aim.join(' ')})`)
        const pad = find('#aimPad')
        pad.setAttribute('style', padMarker(p.aim))
        pad.classList.toggle('canceled', p.cancel)
        pad.classList.add('tracking')
        if (g.blocks) return updateAim(g, p.aim, p.cancel, main)
        const path = trajectory({ ...g, aim: p.aim })
        find('#flightpath').setAttribute('points', path.join(' '))
        find('.plotArc').setAttribute('points', path.join(' '))
        main
          .querySelectorAll('.aimGrid em')
          .forEach((el, i) => el.classList.toggle('on', pickup(g, path, g.parcels[i])))
        main
          .querySelectorAll('.delivery')
          .forEach((el, i) => el.classList.toggle('caught', pickup(g, path, g.parcels[i])))
        find('#sky').classList.toggle('canceled', p.cancel)
        const count = main.querySelectorAll('.delivery.caught').length
        find('#countFlight').textContent = p.cancel ? 'Release to cancel' : count + ' lined up'
      }
      if (g.id === 4 && g.edition >= 3 && p.last !== p.dir) {
        p.last = p.dir
        const sim = structuredClone(g)
        slide(sim, p.dir)
        main.querySelectorAll('.shelfbox').forEach((el, i) => {
          el.classList.toggle('preview', !!sim.fx?.merges.includes(i))
          if (i === sim.fx?.fresh) el.dataset.arrival = g.next
          else delete el.dataset.arrival
        })
      }
      if (g.id === 7) {
        const shift = clamp((p.vertical ? dy : dx) / step, ...p.bounds)
        node.classList.add('dragging')
        node.style.translate = p.vertical ? '0 ' + shift * step + 'px' : shift * step + 'px 0'
        p.shift = shift
        p.delta = Math.round(shift)
      }
      if (g.id === 6) {
        if (!p.ghost) {
          const el = (p.ghost = node.querySelector('.poly').cloneNode(true))
          el.classList.add('ghost', 'pack' + (p.slot + 1))
          document.body.append(el)
          node.classList.add('dragging')
          p.w = +el.style.getPropertyValue('--w')
          p.h = +el.style.getPropertyValue('--h')
          el.style.width = p.w * step + 'px'
          el.style.height = p.h * step + 'px'
        }
        // Place the preview ahead of the finger in the direction of the
        // board. Leave the last row reachable when the tray is on the left.
        const beside = p.touch && node.getBoundingClientRect().right <= r.left
        const offsetX = beside ? -0.55 : p.w / 2,
          offsetY = p.touch && !beside ? p.h + 0.45 : p.h / 2
        const left = clamp(Math.round(x / step - offsetX), 0, n - p.w),
          top = clamp(Math.round(y / step - offsetY), 0, n - p.h)
        const valid =
          x >= (beside ? -step : -12) &&
          x < r.width + 12 &&
          y >= -12 &&
          y < r.height + (p.touch ? step * 0.85 : 10) &&
          fits(g, top * n + left, g.tray[p.slot])
        p.place = valid ? top * n + left : -1
        p.ghost.style.left = (valid ? r.x + left * step : e.clientX - offsetX * step) + 'px'
        p.ghost.style.top = (valid ? r.y + top * step : e.clientY - step * offsetY) + 'px'
        p.ghost.classList.toggle('invalid', !valid)
        main.querySelectorAll('.preview').forEach((v) => v.classList.remove('preview'))
        main.querySelectorAll('.complete').forEach((el) => el.classList.remove('complete'))
        if (valid) {
          const placed = shapes[g.tray[p.slot]].map((k) => k + p.place)
          for (const line of lines)
            if (line.every((k) => g.b[k] || placed.includes(k)))
              for (const k of line) find('[data-cell="' + k + '"]').classList.add('complete')
        }
        if (valid)
          for (const offset of shapes[g.tray[p.slot]])
            find('[data-cell="' + (p.place + offset) + '"]').classList.add('preview')
      }
      if (g.id === 8 && x >= 0 && x < r.width && y >= 0 && y < r.height) {
        const dest = Math.floor(y / step) * n + Math.floor(x / step)
        if (p.last === dest || p.preview.end || p.preview.replay !== g.replay) return
        p.last = dest
        const line = p.preview[g.replay ? 'echo' : 'path']
        const prev = line.length
        let cur = line.at(-1) ?? g.first
        for (let j = 0; j < n && cur !== dest; j++) {
          const a = (dest % n) - (cur % n),
            b = Math.floor(dest / n) - Math.floor(cur / n)
          const next = cur + (Math.abs(a) >= Math.abs(b) ? Math.sign(a) : Math.sign(b) * n)
          const count = line.length
          moveClock(p.preview, [next])
          if (count === line.length) break
          p.path.push(next)
          cur = next
          if (p.preview.end || p.preview.replay !== g.replay) break
        }
        find('#surface').innerHTML = clocksBoard(p.preview)
        if (line.length !== prev) tick()
      }
    }
  }
  main.addEventListener('pointermove', update)
  main.addEventListener('pointerup', (e) => {
    const p = state
    if (!p || p.id !== e.pointerId) return
    const { g, node, cell } = p
    if (p.held || get() !== g) {
      cancel()
      return
    }
    if (p.drag || g.id === 1 || g.id === 2) update(e)
    cancel()
    const distance = Math.max(Math.abs(e.clientX - p.x), Math.abs(e.clientY - p.y))
    switch (g.id) {
      case 0: {
        if (!node) return
        if (distance < 14) return move('tile', cell)
        if (g.b[cell] >= 50) {
          if (p.target < 0 || p.target === cell) return
          if (adj(cell, g.n).includes(p.target) && g.b[p.target] >= 10)
            return move('swap', cell, p.target)
          return move('send', cell, p.target)
        }
        const to = adj(cell, g.n)[p.dir]
        if (to >= 0) move('swap', cell, to, p.offset)
        else resist(node, p.dir % 2 === 0)
        break
      }
      case 1:
        if (!p.cancel) move(p.touch && !p.drag ? 'aim' : 'fly', ...p.aim)
        break
      case 2:
        if (!p.turned && !p.drag) action('pause')
        break
      case 3:
        if (!p.drag) move('rotate', cell)
        else if (p.dir === 3 && g.pins) move('reverse', cell)
        break
      case 9:
        if (!p.drag) move('face', cell)
        break
      case 4:
        if (distance >= 14) move('dir', p.dir)
        break
      case 5:
        if (!p.drag) action(node.dataset.a)
        break
      case 6:
        if (!p.drag) move('select', p.slot)
        else if (p.place >= 0) move('file', p.place, p.slot)
        break
      case 7: {
        if (!p.drag) {
          const b = node.getBoundingClientRect(),
            minus = p.vertical ? e.clientY < b.y + b.height / 2 : e.clientX < b.x + b.width / 2
          p.delta = minus ? p.bounds[0] || p.bounds[1] : p.bounds[1] || p.bounds[0]
        }
        if (p.delta) move(p.drag ? 'drag' : 'crate', p.index, p.delta, p.shift)
        else if (p.shift)
          animate(
            node,
            [
              {
                translate: p.vertical ? '0 ' + p.shift * p.step + 'px' : p.shift * p.step + 'px 0',
              },
              { translate: '0 0' },
            ],
            98,
          )
        else resist(node, p.vertical)
        break
      }
      case 8:
        if (p.drag && p.path.length) move('trace', p.path, p.redraw)
        else if (!p.drag && Number.isFinite(cell)) move('clock', cell)
        break
    }
  })
  main.addEventListener('pointercancel', (e) => {
    if (e.pointerId === state?.id) cancel()
  })
  main.addEventListener('lostpointercapture', (e) => {
    if (e.pointerId === state?.id) cancel()
  })
  document.addEventListener('visibilitychange', cancel)
  window.matchMedia('(orientation: landscape)').addEventListener('change', cancel)
  document.addEventListener('keydown', (e) => {
    const g = get()
    if (!g || e.altKey || e.ctrlKey || e.metaKey) return
    const d = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(e.key)
    if (g.id === 1 && e.key === 'Enter' && e.target.id === 'sky') {
      e.preventDefault()
      move('fly', ...g.aim)
    }
    if (d < 0 || ![1, 2, 4, 7, 8].includes(g.id)) return
    e.preventDefault()
    if (g.id === 1)
      move(
        'aim',
        clamp(g.aim[0] + [0, 2, 0, -2][d], 18, 91),
        clamp(g.aim[1] + [-2, 0, 2, 0][d], 6, 55),
      )
    else if (g.id === 7) {
      const i = +e.target.dataset.crate
      if (g.boxes[i]?.step === (d % 2 ? 1 : 6)) move('crate', i, d === 1 || d === 2 ? 1 : -1)
    } else move('dir', d)
  })
}
