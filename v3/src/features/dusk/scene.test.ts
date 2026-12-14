import { BANDS, glitter, SKY_VIEW, stars, swell, VIEW } from './scene'

const spans = (d: string) => [...d.matchAll(/M([\d.-]+) ([\d.]+)Q[\d.-]+ [\d.-]+ ([\d.-]+) /g)].map((m) => ({ x0: +m[1]!, y: +m[2]!, x1: +m[3]! }))

it('breaks the light into glints: fine at the horizon, longer and wider spread towards the viewer', () => {
  const bands = glitter()
  expect(bands).toHaveLength(BANDS)
  const far = bands[0]!.flatMap(spans), near = bands.at(-1)!.flatMap(spans)
  const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length
  const len = (a: typeof far) => mean(a.map((s) => s.x1 - s.x0))
  const off = (a: typeof far) => mean(a.map((s) => Math.abs((s.x0 + s.x1) / 2 - VIEW.w / 2)))
  expect(len(near)).toBeGreaterThan(len(far) * 2)
  expect(off(near)).toBeGreaterThan(off(far))
  // Bands follow on from each other down the water, inside the picture.
  expect(Math.max(...far.map((s) => s.y))).toBeLessThanOrEqual(Math.min(...near.map((s) => s.y)))
  for (const s of [...far, ...near]) expect(s.y).toBeLessThanOrEqual(VIEW.h)
})

it('splits every band in layers that can flicker in turn, the same on every visit', () => {
  for (const b of glitter()) expect(b.every((d) => d.length > 0) && b.length === 2).toBe(true)
  expect(glitter()).toEqual(glitter())
})

it('fills the sky with stars, more of them high up, none on the horizon', () => {
  const ys = stars().flatMap((d) => [...d.matchAll(/M[\d.-]+ ([\d.]+)a/g)].map((m) => +m[1]!))
  expect(ys).toHaveLength(300)
  expect(ys.filter((y) => y < SKY_VIEW.h / 3).length).toBeGreaterThan(ys.filter((y) => y > (SKY_VIEW.h * 2) / 3).length * 1.5)
  expect(Math.max(...ys)).toBeLessThan(SKY_VIEW.h - 20)
  expect(stars()).toEqual(stars())
})

it('rolls a swell across the bay in two layers', () => {
  expect(swell().every((d) => spans(d).length > 100)).toBe(true)
  expect(swell()).toEqual(swell())
})
