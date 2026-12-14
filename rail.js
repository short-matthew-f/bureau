export const studies = [
  {
    name: 'Matching tags',
    cost: 125,
    size: 2,
    seconds: 60,
    load: 30,
    text: 'Matching labels prove ownership. Paired items bypass Claims.',
  },
  {
    name: 'Shared parcels',
    cost: 240,
    size: 3,
    seconds: 105,
    load: 15,
    text: 'Pack each pair together. Two items take one space in Dispatch.',
  },
]
export const trains = [
  { place: 'Mill Lane', start: 480, travel: 9, transfer: 2, wait: 4, leave: 493, aboard: 4 },
  { place: 'West Quay', start: 511, travel: 12, transfer: 3, wait: 6, leave: 532, aboard: 3 },
  { place: 'Market Street', start: 554, travel: 8, transfer: 4, wait: 5, leave: 570, aboard: 5 },
]
export const schedules = [
  {
    name: 'Full carriages',
    capacity: 1,
    catch: 1 / 3,
    text: 'Wait for every seat. One in three departures makes the connection.',
  },
  {
    name: 'Leave early',
    capacity: 2 / 3,
    catch: 1,
    text: 'Protect every connection. Give up a third of the seats.',
  },
  {
    name: 'Protect connections',
    capacity: 5 / 6,
    catch: 1,
    text: 'Wait only when safe. Keep 15 of 18 seats and every connection.',
  },
]
// Later careers change the manifests. The three loads retain 12 occupied
// seats and exactly one safe wait on the three-seat train.
export function service(i, career = 1) {
  if (career === 1) return trains[i]
  const t = trains[(i + career - 1) % trains.length]
  const day = career - 1
  const shift = (day % 7) * 27
  const travel = t.travel + (day % 4)
  const wait = t.wait + (day % 3)
  const start = trains[i].start + shift
  const leave =
    start + travel + t.transfer + wait + (t.aboard === 3 ? day % 3 : -1 - ((day + t.aboard) % 2))
  return { ...t, travel, wait, start, leave }
}
export function timetable(i, wait, career = 1) {
  const t = service(i, career)
  const depart = t.start + (wait ? t.wait : 0)
  const ready = depart + t.travel + t.transfer
  return { depart, ready, connects: ready <= t.leave, seats: wait ? 6 : t.aboard }
}
