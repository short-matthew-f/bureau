import { btn, icon, pad } from './ui.js'
import { posts } from './sim.js'

// Filed with the permanent casebook, so returning players keep their finds.
const objects = [
  [
    'The commuter glove',
    'The thumb has been travelling first class on a second-class ticket.',
    '<path fill="#e78445" d="M16 37C9 31 6 22 10 21Q13 19 17 26L14 11Q14 6 18 8L21 19L20 6Q22 1 25 6L26 18L28 7Q30 3 33 8L31 21L35 14Q39 11 39 17L36 29Q35 34 31 37Z"/><path fill="#ffc95c" d="M15 35H33V43H15Z"/><path d="M20 36V42M25 36V42M30 36V42"/>',
  ],
  [
    'The eighth minute',
    'Recovered under a seat. The glove has offered to sit on it again.',
    '<circle fill="#edb14a" cx="24" cy="8" r="5"/><circle fill="#e6ad48" cx="24" cy="27" r="17"/><circle fill="#fff7cf" cx="24" cy="27" r="13"/><path d="M24 17V27L32 23M17 33L16 34M33 33L32 32"/>',
  ],
  [
    'A spare town',
    'Both mayors insist this is the original. Both are standing in the spare.',
    '<path fill="#87b9aa" d="M19 19H40V37H19Z"/><path fill="#dc7449" d="M14 20L28 6L44 20Z"/><path fill="#ffce69" d="M7 27H29V42H7Z"/><path fill="#ce663d" d="M3 28L18 14L33 28Z"/><path d="M15 41V33H21V41M35 25V28"/>',
  ],
  [
    'A pocket border',
    'It keeps crossing itself. Customs has asked for a longer desk.',
    '<path fill="#f8d581" d="M5 12L18 6L30 12L43 6V36L30 42L18 36L5 42Z"/><path d="M18 6V36M30 12V42"/><path stroke="#b34424" stroke-width="3" stroke-dasharray="3 5" d="M6 29Q19 11 26 25T42 17"/>',
  ],
  [
    'A very local planet',
    'Includes one sea, three hills and the precise spot where you left your keys.',
    '<circle fill="#73b4ba" cx="24" cy="24" r="19"/><path fill="#afcf75" d="M6 18L15 13L19 6L26 5L30 12L21 20L18 26L9 25ZM41 18L31 22L26 30L33 40L40 34L43 26Z"/>',
  ],
  [
    'An overdue sunrise',
    'Please return by yesterday evening. Late fees accrue at dawn.',
    '<path fill="#ffc34d" d="M9 32A15 15 0 0 1 39 32Z"/><path d="M4 32H44M10 37H38M15 42H33M24 5V11M6 12L11 17M42 12L37 17M3 23L6 24M45 23L42 24"/>',
  ],
  [
    'The address of home',
    'The key fits every front door except the one marked “You are here.”',
    '<path fill="#eeb348" fill-rule="evenodd" d="M20 27A12 12 0 1 1 27 33L23 37H18V42H8V35ZM29 15A4 4 0 1 0 37 15A4 4 0 1 0 29 15Z"/>',
  ],
  [
    'The original parcel',
    'Inside, a single right glove is filling out a missing-persons report.',
    '<path fill="#fdcd75" d="M5 14L24 5L43 14V35L24 44L5 35Z"/><path fill="#dc8342" d="M24 23L43 14V35L24 44Z"/><path d="M5 14L24 23V44M15 10L34 18V26M10 29L19 33"/>',
  ],
]
export const found = (s, i) => s.book.best[i] === (i ? 3 : 2)
export const count = (s) => objects.filter((_, i) => found(s, i)).length
function item(i) {
  return (
    '<svg viewBox="0 0 48 48" class="relic" aria-hidden="true" stroke="#293934" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none">' +
    objects[i][2] +
    '</svg>'
  )
}
export function counter(s) {
  const depth = Math.min(5, 1 + Math.floor(Math.min(...s.desk.l) / 3))
  return btn(
    'exhibits-' + s.post,
    '<span class="files" aria-hidden="true">' +
      Array.from({ length: depth }, (_, i) => '<i style="--layer:' + i + '"></i>').join('') +
      '</span>' +
      item(s.post),
    'counter',
    'aria-label="Inspect ' + objects[s.post][0] + ' and view the collection"',
  )
}
export function collection(s, i, dialog) {
  const available = found(s, i) || i === s.post
  const title = available ? objects[i][0] : posts[i][0]
  const task = i ? 'Complete all three lessons at this posting.' : 'Finish both investigations.'
  dialog(
    'Recovered objects',
    '<div class="cabinetGrid">' +
      objects
        .map(([name], j) =>
          btn(
            'exhibits-' + j,
            (found(s, j) || s.post === j ? item(j) : icon('lock')) +
              '<small>' +
              pad(j + 1) +
              '</small>',
            'exhibit',
            'aria-pressed="' +
              (i === j) +
              '" aria-label="' +
              (found(s, j) || s.post === j ? name : posts[j][0]) +
              '"',
          ),
        )
        .join('') +
      '</div>' +
      '<div class="specimen"><small>' +
      posts[i][0] +
      ' · ' +
      (found(s, i) ? 'Filed' : s.book.best[i] + ' / ' + (i ? 3 : 2)) +
      '</small><h2>' +
      title +
      '</h2>' +
      (available ? '<p>' + objects[i][1] + '</p>' : '') +
      (!found(s, i) ? '<p>' + task + '</p>' : '<b class="inkMark">Recovered</b>') +
      '</div>' +
      (!found(s, i) && i === s.post
        ? btn(
            i ? 'file-lesson' : 'file-cabinet',
            i ? 'Open training' : 'Review evidence',
            'primary wide',
          )
        : '') +
      btn('file-archive', 'Open casebook', 'sub wide'),
    'Permanent collection · ' + count(s) + '/8',
  )
}
export const filed = (s) => objects[s.post][0] + ' filed in Recovered objects.'
