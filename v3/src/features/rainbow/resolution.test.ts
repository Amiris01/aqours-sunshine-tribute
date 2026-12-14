import { bufferDpr, createGovernor, forgetQuality, MAX_PIXELS, MIN_QUALITY, tierOf } from './resolution'

const run = (g: ReturnType<typeof createGovernor>, ms: number, frames: number) => {
  let steps = 0
  for (let i = 0; i < frames; i++) if (g.frame(ms)) steps++
  return steps
}
beforeEach(forgetQuality)

it('tells a graphics card from built-in graphics and from no GPU at all', () => {
  expect(tierOf('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)')).toBe('low')
  expect(tierOf('ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe('low')
  expect(tierOf('ANGLE (NVIDIA, NVIDIA GeForce RTX 5060 Laptop GPU (0x00002D59) Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe('high')
  expect(tierOf('ANGLE (AMD, AMD Radeon RX 6600 Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe('high')
  expect(tierOf('ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)')).toBe('high')
  expect(tierOf('ANGLE (Intel, Intel(R) UHD Graphics (0x0000A78B) Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe('mid')
  expect(tierOf('ANGLE (AMD, AMD Radeon(TM) Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe('mid')
  expect(tierOf('Adreno (TM) 610')).toBe('mid')
  expect(tierOf('Apple GPU')).toBe('mid')
  expect(tierOf('')).toBe('mid')
})

it('draws at the screen’s own density until the canvas would be too many pixels for the GPU', () => {
  expect(bufferDpr(390, 488, 'mid', 3)).toBe(2) // phones: capped at 2, well inside the budget
  expect(bufferDpr(1440, 810, 'mid', 1)).toBe(1)
  const d = bufferDpr(1600, 900, 'mid', 2)
  expect(d).toBeLessThan(2)
  expect(1600 * d * 900 * d).toBeLessThanOrEqual(MAX_PIXELS.mid * 1.001)
  expect(bufferDpr(1600, 900, 'high', 2)).toBe(2) // a strong GPU gets the screen's full sharpness
  expect(bufferDpr(1600, 900, 'high', 1)).toBe(2) // and smoother edges than an ordinary monitor has pixels for
  expect(2560 * bufferDpr(2560, 1440, 'high', 1.5)).toBeGreaterThan(3820) // a full-screen hall on a 4K monitor is 4K
  expect(bufferDpr(0, 0, 'mid', 2)).toBe(2) // not laid out yet
})

it('leaves the resolution alone at 60 fps and above', () => {
  const g = createGovernor()
  expect(run(g, 16.7, 600)).toBe(0)
  expect(run(g, 6.1, 600)).toBe(0)
  expect(g.quality).toBe(1)
})

it('steps down while the frame rate stays low, further when it is far off, to a floor', () => {
  const near = createGovernor()
  expect(run(near, 22, 30)).toBe(1)
  forgetQuality()
  const far = createGovernor()
  expect(run(far, 45, 30)).toBe(1)
  expect(far.quality).toBeLessThan(near.quality)
  run(near, 22, 2000)
  expect(near.quality).toBe(MIN_QUALITY)
  expect(run(near, 22, 600)).toBe(0)
})

it('starts low without a GPU, and remembers what a machine turned out to manage', () => {
  expect(createGovernor('low').quality).toBe(MIN_QUALITY)
  const g = createGovernor()
  run(g, 22, 30)
  expect(createGovernor().quality).toBe(g.quality)
})

it('ignores single hitches and the gap after a hidden tab', () => {
  const g = createGovernor()
  for (let i = 0; i < 10; i++) { run(g, 16.7, 50); g.frame(60); g.frame(5000) }
  expect(g.quality).toBe(1)
})
