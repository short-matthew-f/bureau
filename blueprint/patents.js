// Office fittings reset at reform. Patents belong to the machine wherever its work goes.
export const scopes = [
  'Municipal Office',
  'Regional Operations',
  'National Bureau',
  'International Bureau',
  'Temporal Affairs',
  'Abstract Property',
  'Universal Bureau',
]
export const ranks = [0, 3, 14, 18, 22, 26, 30]
export const scope = (s) => s.post?.id ?? (s.book.region ? 1 : 0)
export const costs = [1, 2, 3, 4, 5, 6, 8, 10]
export const unlockedBy = ['Reform 1', 'Reform 2', ...scopes.slice(1)]
export const blank = () => Array.from({ length: 6 }, () => [])
// Add within a category, multiply between categories. The same figures drive previews and production.
const effects = {
  R: ['returns', 'return speed', 6],
  F: ['fees', 'fees per return', 14],
  H: ['hours', 'offline hours', 2],
  C: ['case', 'returns for case wins', 25],
  D: ['discount', 'works costs', 3],
  S: ['staff', 'clerk speed', 30],
  A: ['first', 'output on the first branch', 18],
  B: ['second', 'output on the middle branch', 18],
  E: ['third', 'output on the last branch', 18],
  P: ['reports', 'extra returns per early report', 60],
  L: ['legacy', 'starting cash', 450],
  M: ['museum', 'return speed per displayed find', 0.2],
  K: ['ink', 'postmarks per hour', 3],
  T: ['grants', 'extra Seal per reform', 1],
}
// Each entry is a two-way patent. The letter specifies its measured effect.
const catalog = [
  [
    ['S Duplicate drawer', 'A Rolling catalogue'],
    ['F Genealogy tax', 'C Evidence locker'],
    ['D Punch-card census', 'B Switchboard index'],
    ['A Census of aliases', 'M Public accessions'],
    ['B Borderless alphabet', 'F Transliteration duty'],
    ['P Yesterday’s directory', 'H Append-only ledger'],
    ['E Index of intentions', 'R Mnemonic typesetter'],
    ['M Atlas of everything', 'T Last accession'],
  ],
  [
    ['R Counterweight', 'F Embossed receipt'],
    ['D Cast-iron standard', 'B Counter-signature'],
    ['B Piston exchange', 'E Pneumatic docket'],
    ['R Federal watermark', 'L Treasury die'],
    ['A Consular press', 'F Visa foil'],
    ['P Pre-dated rubber', 'R Causality Exemption Engine'],
    ['C Seal of conviction', 'E Intangible die'],
    ['T First impression', 'R Big Bang stamp'],
  ],
  [
    ['H Night collection', 'E Zip sorter'],
    ['K Sunday post', 'R Pneumatic bypass'],
    ['E Depot manifold', 'H Sleeper chute'],
    ['D Rural free delivery', 'C Misaddressed parcels'],
    ['F Diplomatic bag', 'B Bonded warehouse'],
    ['H Midnight twice', 'P Tomorrow’s envelope'],
    ['A Unsent letters', 'M Letters to nobody'],
    ['E Wormhole express', 'R Return to origin'],
  ],
  [
    ['A Through carriage', 'L Lost ticket office'],
    ['R Junction box', 'H Bed carriage'],
    ['B Flyover', 'D Shared bogies'],
    ['E National trunk line', 'F First class'],
    ['A Gauge converter', 'B Channel tunnel'],
    ['R Nonstop yesterday', 'H Clockwork siding'],
    ['C Missed connections', 'E Train of thought'],
    ['R Orbital ring', 'T Platform infinity'],
  ],
  [
    ['S Field notebooks', 'C Trace analysis'],
    ['P Peer pre-review', 'M Curator fellowship'],
    ['D Standard samples', 'R Double-blind sorter'],
    ['B Weights and measures', 'S Research council'],
    ['C Joint expedition', 'A Universal solvent'],
    ['P Paradox chamber', 'D Reversible trials'],
    ['R Memory distillery', 'F Dream royalties'],
    ['M Observatory', 'T Theory of lost things'],
  ],
  [
    ['M Provenance tags', 'L Back pay'],
    ['H Long weekend', 'P Backdated warrant'],
    ['C Cold case bureau', 'F Antiquity premium'],
    ['S Public register', 'M National trust'],
    ['E Repatriation desk', 'D Common calendar'],
    ['A Forgotten century', 'P Prior authorization'],
    ['M Remembrance vault', 'B Oral histories'],
    ['T Final footnote', 'H Eternity clause'],
  ],
]
export const patents = catalog.map((machine) =>
  machine.map((row, t) =>
    row.map((spec) => {
      const [key, desc, base] = effects[spec[0]]
      const amount = base * (t >= 5 && !['grants', 'museum', 'discount'].includes(key) ? 2 : 1)
      const suffix = ['hours', 'ink', 'reports', 'legacy', 'grants'].includes(key) ? '' : '%'
      return {
        name: spec.slice(2),
        key,
        amount,
        desc:
          key === 'legacy'
            ? '+$' + amount + ' ' + desc
            : `${key === 'discount' ? '−' : '+'}${amount}${suffix} ${desc}`,
      }
    }),
  ),
)
export function validPatents(s) {
  return (
    Array.isArray(s.patents) &&
    s.patents.length === 6 &&
    s.patents.every((r) => Array.isArray(r) && r.length <= 8 && r.every((n) => n === 0 || n === 1))
  )
}
export function requirement(s, i, t) {
  const owned = s.patents[i].length
  if (owned > t) return ''
  if (t < 2 ? s.career < t + 1 : scope(s) < t - 1) return unlockedBy[t]
  if (owned < t) return 'Fund tier ' + (t + 2)
  if (t === 0 && s.career === 1) {
    if (i === 0 && !s.registry.level && !s.book.found.includes(12))
      return 'Study Cross-reference or sign reform 2'
    if (i === 2 && s.book.display.length < 3) return 'Display 3 Museum finds or sign reform 2'
  }
  if (t === 2 && s.career === 3 && !s.book.laws.some((k) => k < 7))
    return 'Fund Engineering or sign reform 4'
  return ''
}
export function install(s, i, t, k) {
  if (
    ![0, 1].includes(k) ||
    !Number.isInteger(i) ||
    !Number.isInteger(t) ||
    !patents[i]?.[t] ||
    requirement(s, i, t)
  )
    return false
  const row = s.patents[i]
  const cost = row.length === t ? costs[t] : 0
  if (s.book.seals < cost || row[t] === k) return false
  s.book.seals -= cost
  row[t] = k
  return true
}
export function benefits(s) {
  const b = {
    returns: 0,
    fees: 0,
    hours: 0,
    case: 0,
    discount: 0,
    staff: 0,
    first: 0,
    second: 0,
    third: 0,
    reports: 0,
    legacy: 0,
    museum: 0,
    ink: 0,
    grants: 0,
  }
  s.patents.forEach((row, i) =>
    row.forEach((option, t) => {
      const { key, amount } = patents[i][t][option]
      b[key] += amount
    }),
  )
  b.speed = 1 + (b.returns + b.museum * s.book.display.length) / 100
  b.fee = 1 + b.fees / 100
  b.cost = 1 - b.discount / 100
  b.boost = [b.first, b.second, b.third].map((v) => 1 + v / 100)
  return b
}
