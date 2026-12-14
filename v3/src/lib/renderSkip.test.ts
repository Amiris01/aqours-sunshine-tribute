import { vi } from 'vitest'
import { startRenderSkip, SKIP_CLASS } from './renderSkip'
import { useLang } from '../store/lang'

const root = document.documentElement
let frames: FrameRequestCallback[] = []
const flushFrames = () => {
  const run = frames
  frames = []
  run.forEach((cb) => cb(performance.now()))
}
const nextFrames = (n: number) => { for (let i = 0; i < n; i++) flushFrames() }

beforeEach(() => {
  vi.useFakeTimers()
  frames = []
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb))
  vi.stubGlobal('CSS', { supports: () => true })
  root.classList.remove(SKIP_CLASS)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  root.classList.remove(SKIP_CLASS)
})

it('turns skipping on only after the page has been laid out and painted in full', async () => {
  const stop = startRenderSkip()
  expect(root).not.toHaveClass(SKIP_CLASS)
  await vi.runAllTimersAsync() // fonts settle
  nextFrames(1)
  expect(root).not.toHaveClass(SKIP_CLASS) // one full frame first, so every section records its height
  nextFrames(1)
  expect(root).toHaveClass(SKIP_CLASS)
  stop()
  expect(root).not.toHaveClass(SKIP_CLASS)
})

it('re-measures every section for a frame when the language changes', async () => {
  const stop = startRenderSkip()
  await vi.runAllTimersAsync()
  nextFrames(2)
  useLang.getState().setLang(useLang.getState().lang === 'en' ? 'ja' : 'en')
  expect(root).not.toHaveClass(SKIP_CLASS)
  nextFrames(2)
  expect(root).toHaveClass(SKIP_CLASS)
  stop()
})

it('re-measures after the width changes, not after a height-only resize (phone toolbars)', async () => {
  const stop = startRenderSkip()
  await vi.runAllTimersAsync()
  nextFrames(2)
  Object.defineProperty(window, 'innerHeight', { value: 700, configurable: true })
  window.dispatchEvent(new Event('resize'))
  await vi.advanceTimersByTimeAsync(300)
  expect(root).toHaveClass(SKIP_CLASS)
  Object.defineProperty(window, 'innerWidth', { value: 500, configurable: true })
  window.dispatchEvent(new Event('resize'))
  await vi.advanceTimersByTimeAsync(300)
  expect(root).not.toHaveClass(SKIP_CLASS)
  nextFrames(2)
  expect(root).toHaveClass(SKIP_CLASS)
  stop()
})

it('does nothing where content-visibility is unsupported', async () => {
  vi.stubGlobal('CSS', { supports: () => false })
  const stop = startRenderSkip()
  await vi.runAllTimersAsync()
  nextFrames(3)
  expect(root).not.toHaveClass(SKIP_CLASS)
  stop()
})
