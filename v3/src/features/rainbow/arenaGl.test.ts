import { arenaLights } from './arena'
import { vertexData, STRIDE, colourUniforms, onAt } from './arenaGl'
import { switchAt, ENCORE } from './encore'

it('packs every light as x, y, size, band, depth, phase, switch-on and colour times', () => {
  const lights = arenaLights(1440, 810, 0.4)
  const data = vertexData(lights)
  expect(STRIDE).toBe(8)
  expect(data).toBeInstanceOf(Float32Array)
  expect(data.length).toBe(lights.length * STRIDE)
  const l = lights[37]!
  const row = [...data.slice(37 * STRIDE, 38 * STRIDE)]
  expect(row.slice(0, 6).map((v) => +v.toFixed(3))).toEqual(
    [l.x, l.y, l.size, l.band, l.depth, l.phase].map((v) => +Math.fround(v).toFixed(3)),
  )
  expect(row[6]).toBeCloseTo(onAt(l), 2)
  // Each fan changes colour close to her colour's call (a little scatter, never early).
  expect(row[7]).toBeGreaterThanOrEqual(switchAt(l.band, l.depth))
  expect(row[7]).toBeLessThan(switchAt(l.band, l.depth) + 150)
  for (let i = 0; i < lights.length; i++) expect(data[i * STRIDE + 6]).toBeLessThan(ENCORE.calls[0])
})

it('turns the nine band colours into 0..1 RGB for the shader, lifted towards white', () => {
  const u = colourUniforms(0)
  expect(u).toHaveLength(27)
  for (const v of u) {
    expect(v).toBeGreaterThanOrEqual(0)
    expect(v).toBeLessThanOrEqual(1)
  }
  // Chika's mikan (#FF9547) leads, in roll-call order; lifting never darkens a channel.
  expect(u.slice(0, 3).map((v) => Math.round(v * 255))).toEqual([0xff, 0x95, 0x47])
  const lifted = colourUniforms(0.3)
  for (let i = 0; i < 27; i++) expect(lifted[i]).toBeGreaterThanOrEqual(u[i]!)
})
