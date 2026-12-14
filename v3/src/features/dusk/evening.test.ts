import { HORIZON, MOON, moonAt, SUN, sunAt, track } from './evening'

const SIZES = [[1440, 900], [390, 844], [820, 1180], [844, 390], [2560, 1440]] as const

it('takes the sun wholly under the horizon before any of the moon shows, on every screen', () => {
  for (const [w, h] of SIZES) {
    for (const p of [SUN.down, (SUN.down + MOON.rise) / 2, MOON.rise]) {
      const s = sunAt(p, w, h), m = moonAt(p, w, h)
      expect(s.y - s.r, `sun ${w}x${h} at ${p}`).toBeGreaterThan(HORIZON)
      expect(m.y - m.r, `moon ${w}x${h} at ${p}`).toBeGreaterThan(HORIZON)
    }
  }
})

it('leaves the moon high and whole at the end, the sun high at the start', () => {
  for (const [w, h] of SIZES) {
    const m = moonAt(1, w, h), s = sunAt(0, w, h)
    expect(m.y - m.r).toBeGreaterThan(0.05)
    expect(m.y + m.r).toBeLessThan(0.4)
    expect(s.y + s.r).toBeLessThan(HORIZON)
  }
})

it('reads a track between its stops and holds its ends', () => {
  const t = [[0.2, 0], [0.4, 10], [0.6, 4]] as const
  expect([0, 0.2, 0.3, 0.4, 0.5, 1].map((p) => +track(p, t).toFixed(6))).toEqual([0, 0, 5, 10, 7, 4])
})
