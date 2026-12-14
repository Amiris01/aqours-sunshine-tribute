import { ENCORE, chantAt, countAt, pulseAt, switchAt, standsLitAt } from './encore'
import { ARENA_DEPTH, BAND_SLUGS } from './arena'

// The order of events at the Finale encore (lisani, Day 2): the "Aqours!" call, then the
// arena turns mikan, then the stands split into the other eight colours in roll-call
// order, a nine-colour rainbow. Here each colour lights on its roll-call number, and the
// crowd answers "10!" (animatetimes: the nine called 1 to 9, the crowd 10).

it('calls "Aqours!" three times, then counts 1 to 9, and the crowd answers 10', () => {
  const seen: string[] = []
  let prev: string | null = null
  for (let t = 0; t < ENCORE.ten + 2000; t += 10) {
    const c = chantAt(t)
    if (c && c !== prev) seen.push(c)
    prev = c
  }
  expect(seen).toEqual(['Aqours!', 'Aqours!', 'Aqours!', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10!'])
  expect(chantAt(-1)).toBeNull()
  expect(chantAt(ENCORE.ten + 5000)).toBeNull()
})

it('pulses the crowd on each call and is quiet in between', () => {
  for (const c of ENCORE.calls) expect(pulseAt(c + 120)).toBeGreaterThan(0.6)
  expect(pulseAt(ENCORE.calls[0]! - 300)).toBe(0)
  expect(pulseAt(ENCORE.ten + 4000)).toBe(0)
})

it('turns the arena mikan on "1", from the stage outwards, before any stand', () => {
  const chika = BAND_SLUGS.indexOf('chika')
  const nearest = switchAt(chika, 0)
  const back = switchAt(chika, ARENA_DEPTH - 0.01)
  expect(nearest).toBe(ENCORE.arena)
  expect(back).toBeGreaterThan(nearest)
  for (let b = 1; b < 9; b++) expect(switchAt(b, 0.8)).toBeGreaterThan(back)
})

it('lights the stands one colour at a time in roll-call order, from You', () => {
  expect(BAND_SLUGS).toEqual(['chika', 'you', 'riko', 'hanamaru', 'ruby', 'yoshiko', 'dia', 'kanan', 'mari'])
  const times = BAND_SLUGS.slice(1).map((_, i) => switchAt(i + 1, 0.8))
  for (let i = 1; i < times.length; i++) expect(times[i]).toBeGreaterThan(times[i - 1]!)
  expect(times.at(-1)).toBeLessThan(ENCORE.ten)
})

it('calls each number as that colour lights', () => {
  for (let b = 0; b < 9; b++) expect(countAt(b + 1)).toBe(switchAt(b, b === 0 ? 0 : 0.8))
  for (let n = 1; n <= 9; n++) expect(chantAt(countAt(n) + 10)).toBe(String(n))
})

it('reports how far the stands have come', () => {
  expect(standsLitAt(0)).toBe(0)
  expect(standsLitAt(ENCORE.ten)).toBe(8)
  expect(standsLitAt(switchAt(3, 0.8) + ENCORE.fade)).toBeCloseTo(3, 1)
})
