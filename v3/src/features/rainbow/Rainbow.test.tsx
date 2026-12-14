import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { Rainbow } from './Rainbow'
import { BAND_SLUGS } from './arena'
import { countAt, ENCORE } from './encore'
import { useLang } from '../../store/lang'

beforeEach(() => useLang.getState().setLang('en'))

it('stays dark until the arena scrolls into view, then lights the rainbow', () => {
  type Entry = { isIntersecting: boolean; intersectionRatio: number; intersectionRect: { height: number }; rootBounds: { height: number } }
  let fire: (e: Entry[]) => void = () => {}
  const seen = (ratio: number, hall = 810, screen = 900): Entry => ({ isIntersecting: true, intersectionRatio: ratio, intersectionRect: { height: ratio * hall }, rootBounds: { height: screen } })
  const Original = globalThis.IntersectionObserver
  globalThis.IntersectionObserver = class {
    constructor(cb: (e: { isIntersecting: boolean }[]) => void) { fire = cb }
    observe() {}
    disconnect() {}
  } as unknown as typeof IntersectionObserver
  try {
    render(<Rainbow />)
    const crowd = screen.getByTestId('rainbow-crowd')
    expect(crowd.tagName).toBe('CANVAS')
    expect(crowd).toHaveAttribute('data-lit', 'false')
    act(() => fire([seen(0.5)]))
    expect(crowd).toHaveAttribute('data-lit', 'false') // half the hall: still on the way there
    act(() => fire([seen(0.8)]))
    expect(crowd).toHaveAttribute('data-lit', 'true')
  } finally {
    globalThis.IntersectionObserver = Original
  }
})

it('is already lit under reduced motion, with a factual caption', () => {
  const original = window.matchMedia
  window.matchMedia = ((q: string) => ({ ...original(q), matches: q.includes('reduce') })) as typeof window.matchMedia
  try {
    render(<Rainbow />)
    expect(screen.getByTestId('rainbow-crowd')).toHaveAttribute('data-lit', 'true')
    expect(screen.getByText(/arena glowed mikan orange/)).toHaveTextContent('Finale LoveLive!')
  } finally {
    window.matchMedia = original
  }
  vi.restoreAllMocks()
})

it("brightens a member's colour band while her penlight is hovered", async () => {
  const user = userEvent.setup()
  render(<Rainbow />)
  const crowd = screen.getByTestId('rainbow-crowd')
  expect(crowd).toHaveAttribute('data-focus', '')
  await user.hover(screen.getByRole('button', { name: 'Ruby: open profile' }))
  expect(crowd).toHaveAttribute('data-focus', 'ruby')
  await user.unhover(screen.getByRole('button', { name: 'Ruby: open profile' }))
  expect(crowd).toHaveAttribute('data-focus', '')
})

it('runs close-ups on the side screens, and puts her up there when her penlight is hovered', async () => {
  const user = userEvent.setup()
  render(<Rainbow />)
  const screens = screen.getByTestId('led-screen')
  expect(screens).toHaveAttribute('aria-hidden', 'true')
  expect(screens.querySelectorAll('[data-screen]')).toHaveLength(2)
  await user.hover(screen.getByRole('button', { name: 'Ruby: open profile' }))
  for (const s of screens.querySelectorAll('[data-screen]')) expect(s).toHaveAttribute('data-member', 'ruby')
})

it('puts the nine on a lit stage behind the crowd, with penlights to open their profiles', () => {
  render(<Rainbow />)
  expect(screen.getByTestId('lineup').querySelectorAll('img')).toHaveLength(9)
  expect(screen.getByRole('navigation', { name: 'Penlights: choose a member' })).toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 2, name: 'Aqours Rainbow' })).toBeInTheDocument()
})

it('keeps the crowd below the stage edge, never over the nine', () => {
  render(<Rainbow />)
  const stage = screen.getByTestId('stage')
  const edge = screen.getByTestId('stage-edge')
  const crowd = screen.getByTestId('rainbow-crowd')
  // jsdom has no WebGL: the hall falls back to its CSS rig.
  const hall = screen.queryByTestId('stage-light') ?? screen.getByTestId('stage-fallback')
  expect(stage.contains(crowd)).toBe(false)
  // Stacking: the hall and the crowd under the stage and its lit edge.
  for (const el of [crowd, hall]) expect(el.className).toMatch(/\bz-0\b/)
  for (const el of [stage, edge]) expect(el.className).toMatch(/\bz-10\b/)
  expect(stage.className).toMatch(/\boverflow-y-clip\b/)
})

it('brings the nine up one at a time, in roll-call order, each on her own number', () => {
  vi.useFakeTimers()
  try {
    render(<Rainbow />)
    const up = () => [...document.querySelectorAll('#rainbow [data-member][data-up=true]')].map((e) => e.getAttribute('data-member'))
    expect(up()).toEqual([]) // an empty stage while the hall calls
    fireEvent.click(screen.getByRole('button', { name: 'Call “Aqours!” again' }))
    act(() => void vi.advanceTimersByTime(ENCORE.arena - 50))
    expect(up()).toEqual([])
    let before: (string | null)[] = []
    BAND_SLUGS.forEach((slug, i) => {
      act(() => void vi.advanceTimersByTime(i === 0 ? 100 : countAt(i + 1) - countAt(i)))
      const now = up()
      expect(now.filter((s) => !before.includes(s))).toEqual([slug])
      for (const s of document.querySelectorAll('[data-screen]')) if (i < 8) expect(s).toHaveAttribute('data-member', slug)
      before = now
    })
    expect(before).toHaveLength(9)
    // A replay empties the stage again.
    fireEvent.click(screen.getByRole('button', { name: 'Call “Aqours!” again' }))
    expect(up()).toEqual([])
  } finally {
    vi.useRealTimers()
  }
})

it('keeps the rainbow in the crowd: no nine-colour backdrop behind the girls', () => {
  for (const f of ['hallShaders.ts', 'stageGl.ts', 'StageCanvas.tsx', 'CloseUpScreens.tsx', 'Rainbow.tsx']) {
    expect(readFileSync(resolve('src/features/rainbow', f), 'utf8'), f).not.toMatch(/uRainbow|RAINBOW|stripes/)
  }
})

it('offers to call the encore again (not under reduced motion)', async () => {
  const user = userEvent.setup()
  const { unmount } = render(<Rainbow />)
  const again = screen.getByRole('button', { name: 'Call “Aqours!” again' })
  // Inside the hall, out of the way until the encore is over.
  expect(screen.getByTestId('rainbow-crowd').parentElement).toContainElement(again)
  expect(again).toHaveAttribute('data-shown', 'false')
  await user.click(again)
  expect(screen.getByTestId('rainbow-crowd')).toHaveAttribute('data-lit', 'true')
  unmount()
  const original = window.matchMedia
  window.matchMedia = ((q: string) => ({ ...original(q), matches: q.includes('reduce') })) as typeof window.matchMedia
  try {
    render(<Rainbow />)
    expect(screen.queryByRole('button', { name: 'Call “Aqours!” again' })).toBeNull()
    expect(screen.queryByTestId('chant')).toBeNull()
  } finally {
    window.matchMedia = original
  }
})
