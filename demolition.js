import Matter from './matter.js'
import { rand } from './random.js'
import { padMarker } from './routes.js'
import solutions from './ballistics.js'

const { Bodies, Body, Engine, Composite, Events } = Matter
const gravity = 1000 / 3600
const materials = {
  wood: ['#d28744', '#ffd283', 6],
  glass: ['#7be5fa', '#e2fcff', 3.1],
  steel: ['#566e83', '#bbced7', Infinity],
  fuse: ['#d14429', '#ffd166', 2.5],
  mail: ['#ffc449', '#fffcde', 2.5],
}

export function construction(g) {
  const l = g.level % 120
  // Alternate lot surveys for sites where steel could permanently bury a parcel.
  if ([21, 47, 59, 102].includes(l)) rand(g, 2)
  if (l === 47) rand(g, 2)
  g.blocks = []
  g.aim = [43, 31]
  g.blasts = 1
  g.shell = 0
  const count = l === 0 ? 1 : l < 12 || l % 5 === 0 ? 2 : 3
  const add = (kind, x, y, w, h) =>
    g.blocks.push({ id: g.blocks.length, x, y, w, h, kind, angle: 0 })
  for (let i = 0; i < count; i++) {
    const x = (count === 1 ? 634 : count === 2 ? 458 + i * 371 : 375 + i * 257) + rand(g, 66) - 33
    let y = 690
    const floors = l === 0 ? 2 : 1 + rand(g, l < 6 ? 2 : l < 24 ? 3 : 4)
    const width = 142 + rand(g, 5) * 10
    const low = l >= 6 && (l + i) % 3 === 0
    for (let k = 0; k < floors; k++) {
      const height = 80 + rand(g, 6) * 8
      for (const side of [-1, 1]) {
        const kind =
          k === 0 && side < 0 && l >= 10 && l % 4 === 2
            ? 'steel'
            : rand(g, 5) < 2
              ? 'glass'
              : 'wood'
        add(kind, x + side * (width / 2 - 21), y - height / 2, 28, height)
      }
      if (!k && low) add('mail', x, y - 29, 62, 58)
      else if (!k && ((i + l) % 2 === 0 || l < 3)) add('fuse', x, y - 25, 49, 50)
      else if (k === 1 && l >= 18 && (l + i) % 2) add('mail', x, y - 29, 62, 58)
      y -= height
      add(l > 15 && rand(g, 5) === 0 ? 'steel' : 'wood', x, y - 13, width, 26)
      y -= 26
    }
    if (!low || l >= 24) add('mail', x, y - 29, 62, 58)
    else add('fuse', x, y - 25, 49, 50)
    if (l >= 36 && i === 0 && l % 2) add('steel', x - 120, 602, 30, 176)
  }
  g.target = g.blocks.filter((b) => b.kind === 'mail').length
  g.par = count + Math.floor((g.target - count) / 2)
  g.left = g.par + (l < 12 ? 2 : 1)
  g.paths = solutions[l] ?? []
}

// The pad controls horizontal range and arc height independently.
function velocity([x, y]) {
  const vy = -Math.sqrt(2 * gravity * (615 - y * 10))
  return { x: (-(200 + (770 * (x - 18)) / 73) * gravity) / (2 * vy), y: vy }
}
function guide(g, aim) {
  const v = velocity(aim),
    points = []
  for (let t = 0; t < 145; t++) {
    const x = 80 + t * v.x,
      y = 615 + t * v.y + (gravity * t * t) / 2
    points.push([x / 10, y / 10])
    if (
      x > 1000 ||
      y >= 664 ||
      g.blocks.some((b) => {
        const c = Math.cos(b.angle),
          s = Math.sin(b.angle),
          dx = x - b.x,
          dy = y - b.y
        return Math.abs(dx * c + dy * s) < b.w / 2 + 23 && Math.abs(dy * c - dx * s) < b.h / 2 + 23
      })
    )
      break
  }
  return points
}
export function sight(g, b, h) {
  const y = Math.min(h, Math.floor(b.y / 10) - 1)
  const reach = (2 * (b.x - 80)) / (1 + Math.sqrt((b.y - y * 10) / (615 - y * 10)))
  return [Math.max(18, Math.min(91, Math.round(18 + ((reach - 200) * 73) / 770))), y]
}
export function bombingHint(g) {
  const b = g.blocks.find((b) => b.kind === 'fuse') ?? g.blocks.find((b) => b.kind === 'mail')
  g.tip = !g.steps && g.paths.length ? g.paths[0] : sight(g, b, 16)
  g.note = 'Drag the pad marker to the gold ring. Lift to launch.'
}

export function fire(g) {
  const engine = Engine.create({ positionIterations: 8 })
  const world = engine.world
  const blast = g.shell && g.blasts
  if (blast) g.blasts--
  g.shell = 0
  const bodies = g.blocks.map((b) => {
    const body = Bodies.rectangle(b.x, b.y, b.w, b.h, {
      angle: b.angle,
      friction: 0.8,
      frictionAir: 0.006,
      density: b.kind === 'steel' ? 0.003 : 0.001,
    })
    body.block = b
    return body
  })
  const pod = Bodies.circle(80, 615, 25, { density: 0.0035, frictionAir: 0, restitution: 0.23 })
  const v = velocity(g.aim)
  Body.setVelocity(pod, { x: v.x, y: v.y - gravity / 4 })
  Composite.add(world, [
    ...bodies,
    pod,
    Bodies.rectangle(500, 750, 4000, 120, { isStatic: true, friction: 1 }),
  ])
  const frames = [],
    broken = new Set(),
    hits = new Set()
  let impact = false,
    detonate = false
  Events.on(engine, 'collisionStart', ({ pairs }) => {
    for (const { bodyA: a, bodyB: b } of pairs) {
      const direct = a === pod || b === pod
      if (direct && !impact) {
        impact = true
        detonate = !!blast
      }
      if (!impact) continue
      const speed = Math.hypot(a.velocity.x - b.velocity.x, a.velocity.y - b.velocity.y)
      for (const o of [a, b]) {
        const k = o.block?.kind
        if (k && k !== 'steel' && (speed >= materials[k][2] || (direct && speed > 2))) hits.add(o)
      }
    }
  })
  let spent = false,
    quiet = 0,
    bonus = 0
  function explode(p, radius) {
    for (const o of bodies) {
      if (broken.has(o)) continue
      const dx = o.position.x - p.x,
        dy = o.position.y - p.y,
        d = Math.hypot(dx, dy) || 1
      if (d >= radius) continue
      const force = (1 - d / radius) * 19
      if (o.block.kind !== 'steel' && d < radius * 0.74) hits.add(o)
      Body.setVelocity(o, {
        x: o.velocity.x + (force * dx) / d,
        y: o.velocity.y + force * (dy / d - 0.55),
      })
    }
  }
  for (let frame = 0; frame < 235; frame++) {
    const sparks = []
    for (let j = 0; j < 2; j++) {
      Engine.update(engine, 1000 / 120)
      if (detonate) {
        detonate = false
        spent = true
        Composite.remove(world, pod)
        sparks.push([pod.position.x, pod.position.y, 'fuse'])
        explode(pod.position, 228)
      }
      for (const o of bodies) {
        if (o.block.kind === 'mail' && o.position.y > o.block.y + 52) hits.add(o)
        if (o.position.x < -20 || o.position.x > 1020) hits.add(o)
      }
      for (const o of hits) {
        if (broken.has(o)) continue
        broken.add(o)
        Composite.remove(world, o)
        const k = o.block.kind
        sparks.push([o.position.x, o.position.y, k])
        if (k === 'mail') g.score++
        else if (k === 'fuse') explode(o.position, 202)
        else bonus++
      }
      hits.clear()
    }
    const alive = bodies.filter((b) => !broken.has(b))
    frames.push({
      pod: spent ? null : [pod.position.x, pod.position.y],
      pieces: alive.map((o) => [o.block.id, o.position.x, o.position.y, o.angle]),
      sparks,
    })
    if (impact || pod.position.x > 1040) {
      quiet = alive.every((b) => b.speed < 0.32 && Math.abs(b.angularVelocity) < 0.01)
        ? quiet + 1
        : 0
      if (quiet >= 14) break
    }
  }
  g.blocks = bodies
    .filter((b) => !broken.has(b))
    .map((o) => ({ ...o.block, ...o.position, angle: o.angle }))
  Engine.clear(engine)
  g.last = frames.filter((f, i) => i % 3 === 0 && f.pod).map((f) => f.pod.map((n) => n / 10))
  g.fx = { frames }
  g.steps++
  g.left--
  if (bonus >= 5 && !g.refund) {
    g.refund = true
    g.left++
    g.note = 'Five supports down! One bonus shot.'
  } else
    g.note = broken.size
      ? 'Try a different angle to free the remaining parcels.'
      : 'Aim for a red charge or a glass support.'
  if (g.score === g.target) g.end = 'won'
  else if (!g.left) g.end = 'lost'
}

function pose(x, y, a = 0) {
  return `translate(${x} ${y}) rotate(${(a * 180) / Math.PI})`
}
function piece({ kind, id, x, y, w, h, angle }) {
  const [base, light] = materials[kind]
  const parcel = kind === 'mail'
  return `<g data-piece="${id}" transform="${pose(x, y, angle)}">
 <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="5" stroke="#162e3b" stroke-width="5" fill="${base}"/>
 <path d="M${5 - w / 2} ${h / 2 - 5}V${5 - h / 2}H${w / 2 - 5}" fill="none" stroke="${light}" stroke-width="4"/>
 ${parcel ? '<image href="art/cases/p6.webp" width="76" height="76" x="-38" y="-38"/>' : kind === 'fuse' ? '<path d="M6-20L-16 3H-3L-7 20L16-5H4Z" fill="#fff8b3" stroke="#692416" stroke-width="2"/>' : kind === 'glass' ? '<path d="M-10 0L10-18M-10 13L10-5" stroke="white" stroke-width="5"/>' : `<path d="M${9 - w / 2} ${9 - h / 2}L${w / 2 - 9} ${h / 2 - 9}" stroke="#31221855" stroke-width="4"/><circle cx="${10 - w / 2}" cy="${10 - h / 2}" r="4" fill="#223743"/><circle cx="${w / 2 - 10}" cy="${h / 2 - 10}" r="4" fill="#223743"/>`}
 </g>`
}
function rotation(aim) {
  const v = velocity(aim)
  return pose(80, 615, Math.atan2(v.y, v.x))
}
export function demolitionView(g) {
  const path = guide(g, g.aim)
  return `<div class="airspace"><svg id="sky" viewBox="0 0 100 78" tabindex="0" role="application" aria-label="Drag the pad to aim and release to launch, or use arrows and Enter.">
 <g transform="scale(.1)">
 <path fill="#26404f" d="M0 690H1000V780H0Z"/>
 <path stroke="#fff2bf" stroke-width="9" d="M0 690H1000"/>
 <path stroke="#d9963e" stroke-width="13" stroke-dasharray="24 12" d="M0 705H1000"/>
 <g stroke="#173040" stroke-width="6"><path d="M19 688L43 606H117L145 688Z" fill="#d95631"/>
 <g id="barrel" transform="${rotation(g.aim)}"><rect x="-30" y="-30" width="112" height="60" rx="11" fill="#2d5663"/><rect x="54" y="-36" width="25" height="72" rx="4" fill="#efb347"/></g>
 <circle cx="80" cy="615" r="36" fill="#f5b43f"/><circle cx="80" cy="615" r="15" fill="#fff6cc"/></g>
 ${g.blocks.map(piece).join('')}</g>
 ${g.last ? `<polyline points="${g.last.join(' ')}" stroke="#15304390" fill="none" stroke-dasharray="1 1" stroke-width=".5"/>` : ''}
 <polyline id="flightpath" points="${path.join(' ')}" fill="none" stroke="#fffce0" stroke-width="1.2" stroke-linecap="round" stroke-dasharray=".1 2.5"/>
 <g id="crosshair" transform="translate(${path.at(-1).join(' ')})"><circle r="${g.shell ? 12 : 3}" fill="${g.shell ? '#ff952e33' : 'none'}" stroke="#ffec99" stroke-width=".6" stroke-dasharray="1 1"/></g>
 <g id="pod" visibility="hidden"><circle r="2.5" stroke="#132e3b" stroke-width=".6" fill="${g.shell ? '#f7552b' : '#ffcc54'}"/><circle r="1" fill="#fff7d5"/></g></svg>
 <div class="shells"><button data-a="g-ammo-0" aria-pressed="${!g.shell}">Slug</button><button data-a="g-ammo-1" aria-pressed="${!!g.shell}" ${g.blasts ? '' : 'disabled'}>Blast ×${g.blasts}</button></div>
 <output id="countFlight">${g.shell ? 'Burst on impact' : 'Solid shot'}</output></div>
 <div id="aimPad" style="${padMarker(g.aim)}"><div class="aimGrid"><span>Short ← Range → Long</span><strong>↑ High arc</strong><i></i>
 ${g.tip ? `<b style="${padMarker(g.tip)}"></b>` : ''}</div></div>`
}
export function updateAim(g, aim, cancel, main) {
  const path = guide(g, aim)
  main.querySelector('#flightpath').setAttribute('points', path.join(' '))
  main.querySelector('#barrel').setAttribute('transform', rotation(aim))
  main.querySelector('#crosshair').setAttribute('transform', `translate(${path.at(-1).join(' ')})`)
  main.querySelector('#sky').classList.toggle('canceled', cancel)
  main.querySelector('#countFlight').textContent = cancel ? 'Release to cancel' : 'Release to fire'
}

export async function showFlight(g, { frames }, { knock, chime }, timeline) {
  const svg = document.querySelector('#sky')
  const pod = svg.querySelector('#pod')
  const pieces = new Map(
    [...svg.querySelectorAll('[data-piece]')].map((el) => [+el.dataset.piece, el]),
  )
  svg.querySelector('#flightpath').style.opacity = 0.3
  svg.querySelector('#crosshair').style.display = 'none'
  knock('ink')
  let last = -1
  await timeline(Math.min(2750, frames.length * 16.7), (t) => {
    const at = Math.round(t * (frames.length - 1))
    const f = frames[at]
    pod.setAttribute('visibility', f.pod ? 'visible' : 'hidden')
    if (f.pod) pod.setAttribute('transform', pose(f.pod[0] / 10, f.pod[1] / 10))
    const visible = new Set()
    for (const [id, x, y, a] of f.pieces) {
      visible.add(id)
      pieces.get(id).setAttribute('transform', pose(x, y, a))
    }
    for (const [id, el] of pieces) if (!visible.has(id)) el.style.display = 'none'
    for (let i = last + 1; i <= at; i++)
      for (const [x, y, k] of frames[i].sparks) {
        if (k === 'mail') chime(960)
        else knock(k === 'fuse' ? 'ink' : 'paper')
        const spark = document.createElementNS(svg.namespaceURI, 'circle')
        spark.setAttribute('cx', x / 10)
        spark.setAttribute('cy', y / 10)
        spark.setAttribute('fill', 'none')
        spark.setAttribute('stroke', materials[k][1])
        spark.setAttribute('stroke-width', k === 'fuse' ? 4 : 2)
        spark.setAttribute('stroke-dasharray', '1.5 1')
        svg.append(spark)
        spark.animate(
          [
            { r: '1px', opacity: 1 },
            { r: k === 'fuse' ? '22px' : '8px', opacity: 0 },
          ],
          { duration: 320, fill: 'forwards' },
        )
      }
    last = at
  })
}
