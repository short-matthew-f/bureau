// A part is inked as the desk gains experience with its operation.
// Positions share the silhouettes and working parts of the three floor-plan machines.
const index = [
  [1, 'M10 75H110V82H10Z M16 82v5h9v-5 M94 82v5h9v-5'],
  [2, 'M16 75V22H81V75 M16 22l5 -5h65v52l-5 6 M81 22l5 -5'],
  [3, 'M21 56h25v14H21Z M29 62h9 M51 56h25v14H51Z M59 62h9'],
  [5, 'M21 41h25v14H21Z M29 47h9 M51 41h25v14H51Z M59 47h9'],
  [7, 'M21 26h25v14H21Z M29 32h9 M51 26h25v14H51Z M59 32h9'],
  [9, 'M26 17v-6h5V7h15v4h4v6 M53 17v-7h6V6h12v4h5v7'],
  [10, 'M86 43h18v32H86Z M91 48h8v10h-8z M91 63h8 M91 68h8'],
  [12, 'M88 43V30H98V13H77 M95 43v-7h10V7H77 M84 7v6 M92 7v6', 'accent'],
]
const press = [
  [1, 'M10 76H110V82H10Z M16 82v5h12v-5 M92 82v5h12v-5'],
  [2, 'M33 65h54v7H33Z M41 66l-4 5 M51 66l-4 5 M61 66l-4 5 M71 66l-4 5 M81 66l-4 5'],
  [3, 'M43 40h34v6H43Z M46 46h28v3H46Z', 'ram'],
  [5, 'M54 40v-7q-9 -6 -4 -14q10 -8 20 0q5 8 -4 14v7', 'ram handle'],
  [6, 'M40 63V53H80V63Z M40 53l20 7l20 -7', 'accent'],
  [10, 'M70 24L90 38 M67 29l20 14 M87 40a6 6 0 1 0 12 0a6 6 0 1 0 -12 0', 'accent'],
  [12, 'M88 72V28H105V72Z M16 72V28h16V72Z M20 53h8 M20 58h8 M20 63h8'],
  [16, 'M33 26V11h54v15z M40 14h40v9H40Z M44 11V7h5v4 M71 11V7h5v4'],
  [
    20,
    'M43 26v14 M47 26v14 M73 26v14 M77 26v14 M55 26v14 M65 26v14 M52 30h16 M52 35h16 M34 40h52v6H34Z',
    'accent',
  ],
  [
    23,
    'M96 24a16 16 0 1 0 .01 32a16 16 0 1 0 -.01 -32 M96 28a12 12 0 1 0 .01 24a12 12 0 1 0 -.01 -24',
  ],
  [26, 'M96 28v24 M86 34l20 12 M86 46l20 -12 M40 60h40 M40 57h40'],
  [29, 'M24 22a11 11 0 1 0 .01 22a11 11 0 1 0 -.01 -22 M24 33l5 -6 M16 33h2 M30 33h2 M24 25v2'],
  [32, 'M10 72V28Q10 16 22 16h11 M88 16h9v8 M88 58h17v12H88Z'],
  [35, 'M18 72v4 M102 72v4 M70 17h6 M92 62h3v3h-3z M98 62h3v3h-3z M89 11h12v11', 'accent'],
]
const mail = [
  [1, 'M10 76H110V82H10Z M16 82v5h12v-5 M92 82v5h12v-5'],
  [4, 'M23 46h73v26H23Z M23 46l5 -5h73v26l-5 5 M96 46l5 -5'],
  [8, 'M29 51h60v8H29Z M32 55h52'],
  [12, 'M29 63h32v5H29Z M74 62a4 4 0 1 0 .1 8a4 4 0 1 0 -.1 -8'],
  [20, 'M32 41V31Q32 13 50 13H64 M52 41v-4Q52 33 56 33H64'],
  [29, 'M64 13H90V33H64 M66 13v20 M71 13v20 M31 34h22v4H31Z'],
  [35, 'M90 10h6v26h-6Z M81 11h4v24h-4Z M95 56l13 -13'],
  [41, 'M106 38a4 4 0 1 0 .01 8a4 4 0 1 0 -.01 -8 M32 43h20'],
  [50, 'M42 32Q42 23 56 23h20 M71 18l5 5l-5 5', 'accent'],
  [55, 'M96 17h10v14H96 M20 65h-9V24h17'],
  [65, 'M99 31V48 M12 16a9 9 0 1 0 18 0a9 9 0 1 0 -18 0 M21 16l5 -5'],
  [75, 'M80 61h10v10H80z M85 63v6 M82 66h6 M26 72v4 M93 72v4 M96 22h12', 'accent'],
]
const pieces = [index, press, mail]
export function drafting(i, n, built = false) {
  const paths = pieces[i]
    .map(([at, d, cls = '']) => {
      if ((cls.includes('handle') && n >= 20) || (at > n && !built)) return ''
      return '<path pathLength="1" data-work="' + at + '" class="' + cls + '" d="' + d + '"/>'
    })
    .join('')
  return (
    '<svg class="machine ' +
    (built ? 'complete' : '') +
    '" viewBox="0 0 120 94" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path opacity=".4" stroke-dasharray="3 5" d="M60 0V92M0 76H120"/>' +
    paths +
    '</svg>'
  )
}
