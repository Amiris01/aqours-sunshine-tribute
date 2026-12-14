import { burst, step } from './Confetti'

let seed = 1
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647

it('fires from both front corners of the stage, up and towards the middle', () => {
  const ps = burst(1440, 810, 0.4, 40, rand)
  expect(ps).toHaveLength(40)
  for (const p of ps) {
    expect(p.vy).toBeLessThan(0)
    expect(Math.sign(p.vx)).toBe(p.x < 720 ? 1 : -1)
  }
})

it('rises, then falls back through the hall and out of the bottom', () => {
  const ps = burst(1440, 810, 0.4, 20, rand)
  let minY = Infinity
  for (let i = 0; i < 60 * 8; i++) {
    for (const p of ps) {
      step(p, 1 / 60, i / 60)
      minY = Math.min(minY, p.y)
    }
  }
  expect(minY).toBeLessThan(0.4 * 810 - 100)
  for (const p of ps) expect(p.y).toBeGreaterThan(810)
})
