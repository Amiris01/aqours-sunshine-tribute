import { STAGE_FOOT, arenaLights, BAND_SLUGS, ARENA_DEPTH, sectorBounds, lightAngle } from './arena'

const W = 1440, H = 810, STAGE = 0.38

it('fills the arena with a crowd of penlights, never above the stage line', () => {
  const lights = arenaLights(W, H, STAGE)
  expect(lights.length).toBeGreaterThan(900)
  expect(lights.length).toBeLessThan(4500)
  for (const l of lights) {
    expect(l.y).toBeGreaterThanOrEqual(STAGE * H - 1)
    expect(l.y).toBeLessThanOrEqual(H + 20)
  }
})

it('leaves open floor between the stage and the crowd, even with the penlights pushed up on a call', () => {
  // [w, h, stageY, half the stage's width]: desktop, phone, upright tablet.
  for (const [w, h, sy, half] of [[1440, 810, 0.4, 0.32], [2560, 1440, 0.4, 0.32], [390, 488, 0.55, 0.4], [820, 1025, 0.55, 0.4]] as const) {
    const foot = h * (sy + STAGE_FOOT)
    for (const l of arenaLights(w, h, sy)) {
      if (Math.abs(l.x - w / 2) > w * half + l.size * 4) continue
      // Highest the blade reaches (arenaGl.ts): the hand lifted 1.4 sizes at most 1.5 times over, and the blade above it.
      const top = l.y - l.size * (1.4 * 1.51 + 2 * (1.25 + 0.35 * 1.51))
      expect(top, `${w}px, row ${l.row}`).toBeGreaterThan(foot)
    }
  }
})

// As reported from the Finale LoveLive!: the arena floor glowed mikan orange (Chika),
// the stands split into the other eight colours, making a rainbow over the dome.
const CHIKA = BAND_SLUGS.indexOf('chika')

it("lights the arena floor (rows nearest the stage) in Chika's mikan orange", () => {
  const lights = arenaLights(W, H, STAGE)
  const floor = lights.filter((l) => l.depth < ARENA_DEPTH)
  expect(floor.length).toBeGreaterThan(100)
  for (const l of floor) expect(l.band).toBe(CHIKA)
})

it('fans the other eight colours across the stands, left to right', () => {
  const lights = arenaLights(W, H, STAGE)
  const stands = lights.filter((l) => l.depth >= ARENA_DEPTH)
  expect(stands.some((l) => l.band === CHIKA)).toBe(false)
  expect(new Set(stands.map((l) => l.band)).size).toBe(8)
  expect(BAND_SLUGS).toHaveLength(9)
  expect(new Set(BAND_SLUGS).size).toBe(9)
  const row = stands.filter((l) => l.row === 19).sort((a, b) => a.x - b.x)
  const order = row.map((l) => l.band).filter((b, i, a) => b !== a[i - 1])
  expect(new Set(order).size).toBe(order.length) // each colour appears as one contiguous run
  // Roll-call order from You, left to right (You = 1 … Mari = 8).
  for (let i = 1; i < order.length; i++) expect(order[i]).toBeGreaterThan(order[i - 1]!)
})

it('makes nearer rows bigger and is the same every time', () => {
  const lights = arenaLights(W, H, STAGE)
  const size = (row: number) => lights.find((l) => l.row === row)!.size
  expect(size(19)).toBeGreaterThan(size(1))
  expect(arenaLights(W, H, STAGE)).toEqual(lights)
})

it('gives each stand colour a fair share, at any screen width', () => {
  for (const [w, h, sy] of [[1440, 810, 0.4], [390, 488, 0.55]] as const) {
    const stands = arenaLights(w, h, sy).filter((l) => l.depth >= ARENA_DEPTH)
    for (let b = 0; b < 9; b++) {
      if (b === CHIKA) continue
      const share = stands.filter((l) => l.band === b).length / stands.length
      expect(share, `band ${b} at ${w}px`).toBeGreaterThan(0.09)
    }
  }
})

it('gives the seven edges between stand colours, left to right', () => {
  const lights = arenaLights(W, H, STAGE)
  const b = sectorBounds(lights, W, H, STAGE)
  expect(b).toHaveLength(7)
  for (let i = 1; i < 7; i++) expect(b[i]).toBeLessThan(b[i - 1]!)
  // Every stand light sits on its own side of the edges around it.
  for (const l of lights.filter((x) => x.depth >= ARENA_DEPTH)) {
    const a = lightAngle(l, W, H, STAGE)
    const hi = l.band === 1 ? Infinity : b[l.band - 2]!
    const lo = l.band === 8 ? -Infinity : b[l.band - 1]!
    expect(a).toBeLessThanOrEqual(hi + 1e-9)
    expect(a).toBeGreaterThanOrEqual(lo - 1e-9)
  }
})

it('keeps the crowd about as dense on a phone as on a wide screen', () => {
  const density = (w: number, h: number, sy: number) => arenaLights(w, h, sy).length / (w * h * (1 - sy))
  // Phone lights are drawn smaller, so ~2.4× the count per px reads alike; 3.7× blew out to white.
  expect(density(390, 488, 0.55) / density(1440, 810, 0.4)).toBeLessThan(2.5)
})
