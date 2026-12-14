import { fireEvent, render, screen } from '@testing-library/react'
import { useSwipe } from './useSwipe'

function Pad(props: { onNext(): void; onPrev(): void; onDown(): void }) {
  return <div data-testid="pad" {...useSwipe(props)} />
}
const swipe = (dx: number, dy: number, pointerType = 'touch') => {
  const pad = screen.getByTestId('pad')
  fireEvent.pointerDown(pad, { clientX: 200, clientY: 300, pointerType })
  fireEvent.pointerUp(pad, { clientX: 200 + dx, clientY: 300 + dy, pointerType })
}

it('swipes left for next, right for previous, down to close', () => {
  const h = { onNext: vi.fn(), onPrev: vi.fn(), onDown: vi.fn() }
  render(<Pad {...h} />)
  swipe(-120, 10)
  expect(h.onNext).toHaveBeenCalledTimes(1)
  swipe(130, -8)
  expect(h.onPrev).toHaveBeenCalledTimes(1)
  swipe(6, 160)
  expect(h.onDown).toHaveBeenCalledTimes(1)
})

it('ignores small or diagonal moves, and the mouse (so text selection still works)', () => {
  const h = { onNext: vi.fn(), onPrev: vi.fn(), onDown: vi.fn() }
  render(<Pad {...h} />)
  swipe(-30, 4)
  swipe(-90, 85)
  swipe(-150, 0, 'mouse')
  expect(h.onNext).not.toHaveBeenCalled()
  expect(h.onPrev).not.toHaveBeenCalled()
  expect(h.onDown).not.toHaveBeenCalled()
})
