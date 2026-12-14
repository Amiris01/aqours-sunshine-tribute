import { act, render, screen } from '@testing-library/react'
import { useRef } from 'react'
import { usePhase, usePhaseObserver } from './phase'

type Cb = (entries: Partial<IntersectionObserverEntry>[]) => void
let fire: Cb = () => {}

beforeEach(() => {
  globalThis.IntersectionObserver = class {
    constructor(cb: Cb) { fire = cb }
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() { return [] }
  } as unknown as typeof IntersectionObserver
})

function Harness() {
  const ref = useRef<HTMLDivElement>(null)
  usePhaseObserver(ref)
  return <div ref={ref} data-testid="night">{usePhase()}</div>
}

it('is day until the night section reaches the middle of the screen, then night', () => {
  render(<Harness />)
  const shown = () => screen.getByTestId('night').textContent
  expect(shown()).toBe('day')

  act(() => fire([{ isIntersecting: true, boundingClientRect: { top: 300 } as DOMRect }]))
  expect(shown()).toBe('night')

  // Scrolled back up: the night section is below the fold again.
  act(() => fire([{ isIntersecting: false, boundingClientRect: { top: 900 } as DOMRect }]))
  expect(shown()).toBe('day')

  // Scrolled far past it (section above the viewport): still night.
  act(() => fire([{ isIntersecting: false, boundingClientRect: { top: -4000 } as DOMRect }]))
  expect(shown()).toBe('night')
})

it('never restyles the whole document when the phase flips (only the bar and player follow it)', () => {
  delete document.documentElement.dataset.phase
  render(<Harness />)
  act(() => fire([{ isIntersecting: true, boundingClientRect: { top: 300 } as DOMRect }]))
  expect(document.documentElement.dataset.phase).toBeUndefined()
})
