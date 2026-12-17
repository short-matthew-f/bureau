import { icon } from '../ui.js'

// Use the same words and symbols on the price, the plans and the reform receipt.
function label(kind, symbol, title, detail) {
  return `<div class="duration ${kind}"><strong>${icon(symbol, 16)}${title}</strong>${detail ? `<span>${detail}</span>` : ''}</div>`
}
export const operational = (detail = 'Resets at reform', title = 'This run') =>
  label('operational', 'rotate-ccw', title, detail)
export const permanent = (detail = 'Survives every reform', title = 'Permanent') =>
  label('permanent', 'award', title, detail)
export const tierKey = (retired) =>
  operational(retired ? 'Tiers 1–2 · Retired' : 'Tiers 1–2 · Reset at reform', 'Fittings') +
  permanent('Tiers 3–10 · Permanent', 'Patents')
