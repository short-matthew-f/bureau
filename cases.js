import { construction, fire, bombingHint } from './demolition.js'
import picks from './campaign.js'
import {
  railStart,
  service,
  railHint,
  refineClues,
  reason,
  order,
  packStart,
  promenade,
  clockLesson,
  weather,
  mailRoute,
} from './lessons.js'
import selected from './selection.js'
import { range, rand, rot, shuffle, adj } from './random.js'
import { hint, luggage, carouselStart } from './sorting.js'
import {
  spawn,
  slide,
  network,
  roads,
  createLogic,
  draw,
  file,
  shapes,
  fileHint,
  shelfHint,
} from './puzzles.js'
import { flight, launch, clocks, moveClock, clockRoute, arc, touches } from './routes.js'
import { freight, solve, travel } from './crates.js'
import { mailStart, mailStep } from './mail.js'
import docks from './docks.js'
export { hint, network, arc }
export const levels = 120
export const games = [
  [
    'Baggage Claim',
    'baggage-claim',
    'Carousel Crush',
    'Swipe to line up three. Four makes an express line. Five clears a cross. Corners burst in a square. Combine any two specials by swapping them.',
  ],
  [
    'Elevated Property Retrieval',
    'rocket',
    'Crash Delivery',
    'Drag on the aiming pad to move the crosshair without covering the sky. Lift to fly, or slide off the pad to cancel. You can also drag on the sky. Dark clouds stop the pod.',
  ],
  [
    'Dead Letter Office',
    'mail',
    'Parcel Python',
    'Swipe anywhere on the board to turn immediately. Keep dragging to turn again, or lift and swipe. Tap to pause. Pick a slower speed or one step per swipe in Upgrades. Streets wrap at the edges. Collect mail and spend postmarks on permanent upgrades.',
  ],
  [
    'Municipal Logistics',
    'route',
    'Local Line',
    'Tap a tile to rotate it. Connect every station to the red depot. Brass rivets hold some tracks in place.',
  ],
  [
    'The Lost & Foundry',
    'boxes',
    'Merge Works',
    'Swipe to slide the shelves. Each swipe adds a tile if there is space, even when nothing slides. Matching values merge. Make the target or higher. If there’s a gold shelf, slide it there. Bolted crates stay put.',
  ],
  [
    'Claims & Investigations',
    'fingerprint',
    'Whose Is It?',
    'Each person owns one item. Tap a square once for × to rule it out, twice for ✓ to assign it, and a third time to clear it. Tap a clue to cross it off. Left and right follow the item order.',
  ],
  [
    'Records Management',
    'archive',
    'Stack & File',
    'Drag files from the tray onto empty shelves. The preview sits just ahead of your finger. Complete a row or column to clear it. Clear every flagged space too.',
  ],
  [
    'Unclaimed Property Exchange',
    'package',
    'Gridlock',
    'Slide each crate along its long side. Clear the striped exit on the right and slide the red case to it. One full drag counts as one move.',
  ],
  [
    'Temporal Affairs',
    'hourglass',
    'Borrowed Time',
    'Drag from the center to the gold clock, then start again at the center for blue. Gold repeats your steps while you move blue. Reach both clocks without meeting on the same square. Collect matching keys first.',
  ],
  [
    'Missing Persons',
    'users',
    'Double Take',
    'Find each portrait in the crowd. Compare the coat, hair, hat and glasses. The crowd changes after each find. In twin rounds, tap either of the two identical people.',
  ],
]
export const genres = [
  'Match three',
  'Physics puzzle',
  'Mail snake',
  'Rail connections',
  'Number merging',
  'Logic grid',
  'Packing',
  'Sliding crates',
  'Time paths',
  'Spot the match',
]
export const sets = [
  'Left luggage|Ticket office|Rain check|Platform four|Night porter|Parcel post|Cross country|Grand tour|Express service|Last train',
  'Rooftop run|Weather vane|Evening post|High wire|Night flight|Stratosphere|Sun chasers|Cloud nine|Airmail|First light',
  'Mail room|Long streets|Post haste|Full satchel|Pigeon post|Side streets|Red priority|Last pickup|Express mail|All addresses',
  'First departure|Switchyard|Hill country|River loop|North branch|East junction|Central rail|Intercity|Scenic route|All aboard',
  'Spare parts|Workshop|Furnace|Treasure room|Forge|Salvage yard|Assembly line|Gold rush|Clockworks|Grand invention',
  'The first file|Witnesses|Crossed wires|Paper trail|New evidence|The line up|Suspects|Cold case|Small print|Final verdict',
  'First drawer|Top shelf|Red flags|Overtime|Backlog|Archives|End of month|Spring clean|Box files|Record breaker',
  'Loading bay|Trading post|Flea market|Harbor road|Stockroom|Crowded quay|Overstock|Container yard|Night shift|Last shipment',
  'Clockwork|Odd hours|Double shift|Split second|Parallel lines|Two Tuesdays|Midnight|Paradox|Second chance|Eternity',
  'The boardwalk|On holiday|Lookalikes|Class reunion|Lost tourists|By the sea|Long weekend|Costume party|School photo|Festival',
]
export const theme = (id, level) => sets[id].split('|')[Math.floor(level / 12) % 10]
export const props = [0, 6, 8, 9, 7, 10, 11, 13, 12, 14]
export const backdrop = (g) => (g.id === 1 ? [1, 10, 11][g.chapter % 3] : g.id)
export const rawSeed = (i, k) => (Math.imul(k + 1, 2654435761) ^ Math.imul(i + 1, 514229)) >>> 0
export const seedFor = (i, k) => picks[i]?.[k] ?? rawSeed(i, k)
function crowd(g) {
  const all = shuffle(g, range(160))
  g.find = all.pop()
  const count = g.n ** 2
  // Later promenades include more near twins sharing the target's accessories.
  const near = all.filter(
    (i) => Math.floor(i / 20) === Math.floor(g.find / 20) || i % 20 === g.find % 20,
  )
  g.b = shuffle(g, [...new Set([g.find, ...near.slice(0, 2 * g.chapter), ...all])].slice(0, count))
  if (g.twins) {
    const others = range(g.b.length).filter((k) => g.b[k] !== g.find)
    g.b[others[rand(g, others.length)]] = g.find
  }
  g.misses = []
}
export function newCase(id, level = 0, seed = seedFor(id, level), edition = 4) {
  const chapter = Math.floor(level / 12) % 10,
    k = level % 12
  const g = {
    id,
    edition,
    chapter,
    seed,
    start: seed,
    level,
    steps: 0,
    score: 0,
    sel: -1,
    note: '',
    help: 0,
  }
  switch (id) {
    case 0:
      carouselStart(g)
      if (edition >= 4 && level < 12) {
        g.target += g.wanted < 0 ? 12 : 3
        if ([1, 4, 7, 9, 11].includes(level)) g.locks[16] = level < 7 ? -1 : 1
      }
      break
    case 1:
      if (edition >= 4) {
        construction(g)
        break
      }
      flight(g)
      if (edition >= 3) weather(g)
      break
    case 2:
      mailStart(g)
      if (edition >= 3) mailRoute(g)
      g.par = 0
      break
    case 3:
      g.n = Math.min(6, 3 + Math.floor((chapter + Number(k > 7)) / 2))
      if (edition >= 4 && level >= 1) g.n = Math.max(4, g.n)
      roads(g)
      if (edition >= 3) railStart(g)
      break
    case 4: {
      g.n = chapter >= 6 || (chapter >= 3 && k % 3) ? 5 : 4
      g.target =
        2 **
        Math.min(
          9,
          5 +
            Math.floor(chapter / 2) +
            Number(k >= 7 || (edition >= 4 && level >= 1 && level <= 4)),
        )
      g.bay = edition >= 3 ? -1 : (selected.bays?.[level] ?? -1)
      g.b = range(g.n ** 2).fill(0)
      if (chapter > 0 && k % 4 !== 1) {
        g.b[1 + rand(g, g.n - 2) + g.n * (1 + rand(g, g.n - 2))] = -1
        if (g.n === 5 && chapter >= 6) g.b[8] = -1
      }
      g.next = 2
      for (let i = 0; i < 2 + (k % 3); i++) spawn(g)
      g.par = g.target * 0.86 + 10
      if (edition >= 3) order(g)
      if (edition >= 4 && level >= 1 && level <= 4) g.par = 44
      break
    }
    case 5:
      g.n = chapter === 0 && k < (edition >= 4 ? 1 : 5) ? 3 : chapter < 3 ? 4 : 5
      createLogic(g)
      if (edition >= 3) refineClues(g)
      g.par = g.n
      break
    case 6: {
      g.n = 7
      g.target = Math.min(14, 3 + chapter + (k % 4))
      if (edition >= 4 && level < 12) g.target += 2
      g.b = range(49).fill(0)
      const slots = shuffle(g, range(49))
      g.flags = slots.slice(0, chapter >= 1 && k % 3 ? 1 + Math.floor(chapter / 2) : 0)
      for (const i of slots.slice(0, 3 + chapter + (k % 5))) g.b[i] = 1 + rand(g, 3)
      for (let i = 0; i < 7; i++) {
        g.b[i * 8] = 0
      }
      draw(g)
      g.par = g.target * 3
      if (edition >= 3) packStart(g)
      break
    }
    case 7: {
      const [code, par] =
        docks[
          edition >= 3
            ? ({ 11: 49, 49: 11, 23: 52, 52: 23 }[level % 120] ?? level % 120)
            : level % 120
        ]
      g.n = 6
      g.boxes = freight(code)
      g.par = par
      break
    }
    case 8:
      clocks(g)
      if (edition >= 3) clockLesson(g)
      break
    case 9:
      g.twins = level >= 4 && k % 3 === 1
      g.n = Math.min(6, 4 + Math.floor((chapter + 1) / 3))
      g.target = g.twins ? 2 + Math.floor(chapter / 2) : 3 + Math.min(6, chapter) + (k % 3)
      g.left = 4
      if (edition >= 4 && level < 12) {
        if (level > 0) g.n = 5
        g.target += 2
      }
      g.par = g.target
      crowd(g)
      if (edition >= 3 && !g.twins) promenade(g)
      break
  }
  return g
}
export const dirNames = ['up', 'right', 'down', 'left']
export function assist(g) {
  switch (g.id) {
    case 0:
      g.tip = hint(g)
      g.note = g.tip?.[0] === g.tip?.[1] ? 'Tap the marked Porter.' : 'Swap the two glowing items.'
      break
    case 1: {
      if (g.blocks) {
        bombingHint(g)
        break
      }
      const a = g.shut
        ? g.paths[0]
        : g.paths.find((aim) => g.parcels.some((p) => touches(arc(aim, g.wind), p)))
      g.tip = a ?? g.parcels[0]
      g.note = 'Move the crosshair into the gold ring.'
      break
    }
    case 3:
      if (g.pins) {
        railHint(g)
        break
      }
      g.tip = g.b.findIndex((v, i) => v !== g.solution[i])
      g.note = 'Turn the marked section.'
      break
    case 4:
      g.tip = shelfHint(g)
      g.note = 'Try a swipe ' + dirNames[g.tip] + '.'
      break
    case 5: {
      if (g.proof) {
        reason(g)
        break
      }
      const i = g.b.findIndex((v, i) => v !== g.answer[i])
      g.tip = [i, g.answer[i]]
      g.note = 'Check the highlighted owner and item.'
      break
    }
    case 6:
      g.tip = fileHint(g)
      if (g.tip) g.sel = g.tip[0]
      g.note = 'Try the outlined space.'
      break
    case 7: {
      const plan = solve(g.boxes, 22000, g.edition >= 3)
      g.tip = plan?.hint
      if (g.edition >= 3 && g.tip && g.askedAt !== g.steps) {
        g.askedAt = g.steps
        g.tip = [g.tip[0], 0]
        g.openings = plan.choices
        g.note =
          plan.choices.length > 1
            ? 'Any marked crate can start a shortest route.'
            : 'Try the marked crate. Hint again for direction.'
        break
      }
      g.note = g.tip
        ? 'Slide the marked crate ' + Math.abs(g.tip[1]) + ' spaces.'
        : 'Undo a move to open the route.'
      break
    }
    case 8: {
      const route = clockRoute(g)
      g.tip = route
      g.note = route ? 'Trace the dotted path from the center.' : 'Redraw the first route or undo.'
      break
    }
    case 9:
      g.tip = Math.floor(g.b.indexOf(g.find) / g.n)
      g.note = 'Look along the highlighted row.'
      break
  }
}
export function play(g, act, x, y) {
  if (g.end) return
  g.note = ''
  delete g.tip
  delete g.openings
  delete g.evidence
  delete g.fx
  if (act === 'hint') {
    assist(g)
    if (!(g.id === 7 && g.tip?.[1] === 0)) g.help++
    return
  }
  switch (g.id) {
    case 0:
      if (act === 'send') {
        g.sel = -1
        g.address = y
        luggage(g, x)
        break
      }
      if (act === 'swap') {
        g.sel = x
        luggage(g, y)
      } else luggage(g, x)
      break
    case 1:
      if (act === 'ammo') {
        g.shell = x && g.blasts ? 1 : 0
        return
      }
      if (act === 'aim') {
        g.aim = [x, y]
        return
      }
      if (act === 'fly') g.aim = [x, y]
      if (g.blocks) fire(g)
      else launch(g)
      break
    case 2:
      return mailStep(g, x, y || [0, 0, 0, 0])
    case 3:
      if (g.pins && act === 'pin' && !g.fixed.includes(x)) {
        if (g.pins.includes(x)) g.pins.splice(g.pins.indexOf(x), 1)
        else g.pins.push(x)
        g.note = g.pins.includes(x) ? 'Track pinned · Hold to release.' : 'Track released.'
        break
      }
      if (g.pins?.includes(x)) {
        g.note = 'Hold to release the pin.'
        break
      }
      if (g.fixed.includes(x)) {
        g.note = 'This track is riveted in place.'
        break
      }
      if (g.b[x] !== 15) g.steps++
      g.b[x] = act === 'reverse' ? rot(rot(rot(g.b[x]))) : rot(g.b[x])
      if (service(g).ok) g.end = 'won'
      break
    case 4:
      slide(g, x)
      break
    case 5: {
      if (act === 'claim' && g.b[x] !== y && !g.notes.includes(x * g.n + y)) act = 'exclude'
      if (act === 'clue') {
        g.cross[x] = !g.cross[x]
        break
      }
      if (g.proof && act === 'mark' && g.b.includes(y) && g.b[x] !== y) {
        const prev = g.b.indexOf(y)
        if (g.replace !== x * g.n + y) {
          g.replace = x * g.n + y
          g.note = g.names[prev] + ' has this. Tap again to reassign.'
          break
        }
      }
      delete g.replace
      const k = x * g.n + y
      if (act === 'exclude') {
        if (g.b[x] === y) g.b[x] = -1
        if (g.notes.includes(k)) g.notes = g.notes.filter((i) => i !== k)
        else g.notes.push(k)
        break
      }
      g.steps++
      if (g.b[x] === y) g.b[x] = -1
      else {
        g.b = g.b.map((v) => (v === y ? -1 : v))
        g.b[x] = y
        g.notes = g.notes.filter((i) => i !== k)
      }
      if (g.b.every((v, i) => v === g.answer[i])) g.end = 'won'
      else if (!g.b.includes(-1)) g.note = 'These claims conflict. Check your clues.'
      break
    }
    case 6:
      if (act === 'select') g.sel = x
      else file(g, x, Number.isInteger(y) ? y : g.sel)
      break
    case 7: {
      const [a, b] = travel(g.boxes, x)
      const shift = Number.isFinite(y) ? Math.min(b, Math.max(a, y)) : b || a
      if (!shift) break
      const box = g.boxes[x]
      box.p += box.step * shift
      g.steps++
      if (g.boxes[0].p === 16) g.end = 'won'
      break
    }
    case 8: {
      if (act === 'rewind') {
        g.draft = g.echo.slice()
        g.replay = false
        g.echo = []
        g.path = g.path.slice(0, Math.min(x, g.path.length - 1))
        g.steps = g.path.length
        g.note = 'Gold route reopened · Continue from the clerk.'
        break
      }
      if (act === 'trim') {
        const line = g.replay ? g.echo : g.path
        line.splice(x)
        g.steps = g.echo.length + g.path.length
        break
      }
      if (act === 'trace' || act === 'clock') {
        if (act === 'clock') {
          x = [x]
          y = false
        }
        const line = g.replay ? 'echo' : 'path'
        if (y) {
          g.steps -= g[line].length
          g[line] = []
        }
        moveClock(g, x)
      } else {
        const pos = (g.replay ? g.echo : g.path).at(-1) ?? g.first
        moveClock(g, [x === 4 ? pos : adj(pos, g.n)[x]])
      }
      break
    }
    case 9:
      if (g.misses.includes(x)) return
      g.steps++
      if (x === g.find) {
        g.score++
        if (g.score >= g.target) g.end = 'won'
        else if (g.lineup) promenade(g)
        else crowd(g)
      } else {
        g.misses.push(x)
        g.left--
        g.note =
          g.neighbor >= 0 ? 'One seat ' + g.side + ' of the portrait.' : 'Close. Check the details.'
        if (!g.left && g.edition >= 3) {
          g.left = 4
          g.help++
          assist(g)
        } else if (!g.left) g.end = 'lost'
      }
  }
}
export function stars(g) {
  const clean =
    g.edition >= 3 && g.id === 5
      ? true
      : g.id === 2
        ? g.bumps === 0
        : g.id === 0
          ? g.left >= 2
          : g.steps <= g.par
  return Math.max(1, 3 - Number(!clean) - Math.min(2, g.help))
}
