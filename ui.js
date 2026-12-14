import icons from './icons.js'
export const icon = (name, size = 20) =>
  '<svg width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  (icons[name] || icons.star) +
  '</svg>'
export const fmt = (n, digits = 1) =>
  n >= 1e5
    ? Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n)
    : Number(n.toFixed(digits)).toLocaleString('en-US')
export const money = (n) => '$' + fmt(Math.floor(n))
export const time = (t) =>
  t < 60
    ? Math.floor(t) + 's'
    : t < 3600
      ? Math.floor(t / 60) + 'm ' + Math.floor(t % 60) + 's'
      : Math.floor(t / 3600) + 'h ' + Math.floor((t % 3600) / 60) + 'm'
export const pad = (n) => ('' + n).padStart(2, '0')
export const btn = (id, label, cls = '', extra = '') =>
  '<button data-a="' + id + '" class="' + cls + '" ' + extra + '>' + label + '</button>'
export const go = icon('arrow-right', 18)
export const badge = (name, i = 0) =>
  '<span class="badge c' + (i % 5) + '">' + icon(name, 26) + '</span>'
export const bar = (value, total, id = '') =>
  '<div class="bar"><i ' +
  (id ? 'id="' + id + '"' : '') +
  ' style="width:' +
  Math.min((value / total) * 100, 100) +
  '%"></i></div>'
export const amount = (id, value) => '<span id="' + id + '">' + value + '</span>'
