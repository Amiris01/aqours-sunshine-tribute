import { MOON, moonTile, NOISE, noiseTile } from './bake'

const noise = noiseTile()

it('tiles without a seam, with slopes centred so calm water stays level', () => {
  expect(noise).toHaveLength(NOISE * NOISE * 4)
  const at = (x: number, y: number, c: number) => noise[(y * NOISE + x) * 4 + c]!
  let seam = 0, inside = 0, mean = 0
  for (let y = 0; y < NOISE; y++) {
    seam += Math.abs(at(0, y, 0) - at(NOISE - 1, y, 0))
    inside += Math.abs(at(101, y, 0) - at(100, y, 0))
    for (let x = 0; x < NOISE; x++) mean += at(x, y, 1) + at(x, y, 2)
  }
  expect(seam).toBeLessThan(inside * 3)
  expect(mean / (2 * NOISE * NOISE)).toBeCloseTo(128, 0)
})

it('draws the moon with her seas in the north-west and bright highlands in the south', () => {
  const m = moonTile(noise)
  const mean = (x0: number, x1: number, y0: number, y1: number) => {
    let s = 0, n = 0
    for (let y = y0; y < y1; y += 0.02) for (let x = x0; x < x1; x += 0.02) { s += m[(Math.round(((y + 1) / 2) * MOON) * MOON + Math.round(((x + 1) / 2) * MOON)) * 4]!; n++ }
    return s / n
  }
  expect(mean(-0.45, -0.15, 0.3, 0.6)).toBeLessThan(mean(-0.2, 0.3, -0.8, -0.6) - 40)
})
