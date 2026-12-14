import { vi } from 'vitest'
import { encoreTime, replayFader, REPLAY_FADE_MS, runCanvasLoop } from './loop'

it('gives the time into the encore: dark before, done when there is no motion', () => {
  expect(encoreTime(null, 5000, false)).toBe(-1)
  expect(encoreTime(1000, 3500, false)).toBe(2500)
  expect(encoreTime(1000, 3500, true)).toBe(1e6)
})

it('fades the old rainbow out on a replay, never on the first encore', () => {
  const fade = replayFader()
  expect(fade(null, 0)).toBe(0)
  expect(fade(100, 100)).toBe(0) // the first encore: nothing to fade
  expect(fade(100, 20000)).toBe(0)
  expect(fade(30000, 30000)).toBe(1) // called again
  expect(fade(30000, 30000 + REPLAY_FADE_MS / 2)).toBeCloseTo(0.5)
  expect(fade(30000, 30000 + REPLAY_FADE_MS + 1)).toBe(0)
})

it('rebuilds the canvas only when its size really changed', () => {
  let notify = () => {}
  vi.stubGlobal('ResizeObserver', class { constructor(cb: () => void) { notify = cb } observe() {} disconnect() {} })
  const canvas = document.createElement('canvas')
  let width = 800
  Object.defineProperty(canvas, 'clientWidth', { get: () => width })
  const resize = vi.fn()
  const loop = runCanvasLoop(canvas, { resize, draw: () => {}, still: false })
  expect(resize).toHaveBeenCalledTimes(1)
  notify() // coming back on screen at the same size
  expect(resize).toHaveBeenCalledTimes(1)
  width = 600
  notify()
  expect(resize).toHaveBeenCalledTimes(2)
  loop.stop()
  vi.unstubAllGlobals()
})

it('does not draw while the canvas only touches the edge of the screen', () => {
  let see: (e: { isIntersecting: boolean; intersectionRatio: number }[]) => void = () => {}
  let options: IntersectionObserverInit | undefined
  vi.stubGlobal('IntersectionObserver', class { constructor(cb: typeof see, o?: IntersectionObserverInit) { see = cb; options = o } observe() {} disconnect() {} })
  const frames: FrameRequestCallback[] = []
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb))
  vi.stubGlobal('cancelAnimationFrame', () => { frames.length = 0 })
  const draw = vi.fn()
  const loop = runCanvasLoop(document.createElement('canvas'), { resize: () => {}, draw, still: false })
  see([{ isIntersecting: true, intersectionRatio: 0 }]) // zero pixels showing, yet "intersecting"
  expect(frames).toHaveLength(0)
  see([{ isIntersecting: true, intersectionRatio: 0.01 }])
  expect(frames).toHaveLength(1)
  // It must hear about the step from touching to showing, which a single threshold of 0 misses.
  expect(options?.threshold).toEqual([0, 0.001])
  loop.stop()
  vi.unstubAllGlobals()
})
