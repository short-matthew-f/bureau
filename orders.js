import { btn, icon, money, time } from './ui.js'
export const period = 600
export const fresh = () => ({
  rules: [false, false, false],
  types: 0,
  held: 0,
  elapsed: 0,
  bought: 0,
  signed: 0,
  spent: 0,
})
export function restore(s) {
  if (s.orders === undefined) s.orders = fresh()
  const a = s.orders
  if (
    !Array.isArray(a.rules) ||
    a.rules.length !== 3 ||
    !a.rules.every((x) => typeof x === 'boolean') ||
    !Number.isInteger(a.types) ||
    a.types < 0 ||
    a.types > 7 ||
    ![a.held, a.elapsed, a.bought, a.signed, a.spent].every((x) => Number.isFinite(x) && x >= 0) ||
    a.elapsed >= period
  )
    throw Error('Invalid delegation')
}
export const active = (s) => s.orders.rules.some(Boolean) || s.orders.types > 0
export const eligible = (s) => [
  s.personnel.highest >= 2 || s.careers > 0,
  s.personnel.highest >= 1 || s.careers > 0,
  s.personnel.highest >= 5,
  s.contracts >= 2,
]
export function handle(s, v, w, dialog) {
  const a = s.orders,
    can = eligible(s),
    k = Number(w)
  if (v === 'rule' && can[k]) {
    a.rules[k] = !a.rules[k]
    if (k === 1) a.held = a.rules[1] ? s.desk.cash * 0.3 : 0
  }
  if (v === 'type' && can[3]) a.types ^= 1 << k
  if (v === 'off') {
    a.types = 0
    a.rules.fill(false)
    a.held = 0
  }
  const titles = ['Smart equipment', 'Research reserve', 'Solar alignment']
  const notes = [
    'Buy station upgrades together for at least 5% more returns per minute. Stop when both quotas are met.',
    'Protect 30% of current funds and new fees from automatic purchases. Manual spending can use the reserve.',
    'At Solar, raise the lowest stations to within one level of the highest. Preserve alignment during automatic upgrades.',
  ]
  const locks = ['Reach National', 'Reach Regional', 'Reach Solar', 'File two contracts']
  const toggle = (code, name, on, gate) =>
    btn(
      code,
      '<span>' +
        name +
        '</span><b>' +
        (can[gate] ? (on ? 'On' : 'Off') : icon('lock', 16)) +
        '</b>',
      'wide spread ' + (on ? 'primary' : 'sub'),
      can[gate] ? 'aria-pressed="' + on + '"' : 'disabled',
    )
  dialog(
    'Delegation',
    '<p class="fine">Reviewed every ten minutes of office time, including offline. Orders carry across careers. You decide when to file, promote or retire.</p>' +
      titles
        .map(
          (name, i) =>
            toggle('orders-rule-' + i, name, a.rules[i], i) +
            '<p class="fine">' +
            (can[i] ? '' : locks[i] + ' to unlock. ') +
            notes[i] +
            (i === 1 && a.rules[i] ? ' Protected · ' + money(Math.min(a.held, s.desk.cash)) : '') +
            '</p>',
        )
        .join('') +
      '<hr><b>Accept contracts</b><p class="fine">' +
      (can[3]
        ? 'When idle, accept the first offer with a selected bottleneck. Withdrawing pauses acceptance.'
        : locks[3] + ' to unlock.') +
      '</p>' +
      (can[3]
        ? ['Intake', 'Claims', 'Dispatch']
            .map((name, i) => toggle('orders-type-' + i, name, !!(a.types & (1 << i)), 3))
            .join('')
        : '') +
      '<p class="fine">' +
      a.bought +
      ' upgrades · ' +
      money(a.spent) +
      ' spent · ' +
      a.signed +
      ' contracts signed</p>' +
      (active(s) ? btn('orders-off', 'Turn off all orders', 'sub wide') : ''),
    'Research · ' + (active(s) ? 'Next check in ' + time(Math.ceil(period - a.elapsed)) : 'Off'),
  )
}
