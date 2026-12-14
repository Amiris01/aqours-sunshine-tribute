import { act, renderHook } from '@testing-library/react'
import { useHideOnScroll } from './useHideOnScroll'

function scrollTo(y: number) {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true })
  window.dispatchEvent(new Event('scroll'))
}

afterEach(() => scrollTo(0))

it('stays shown near the top, hides while scrolling down, returns on any scroll up', () => {
  const { result } = renderHook(() => useHideOnScroll(false))
  act(() => scrollTo(60))
  expect(result.current).toBe(false) // still near the top
  act(() => scrollTo(400))
  expect(result.current).toBe(true) // reading down the page
  act(() => scrollTo(380))
  expect(result.current).toBe(false) // a small scroll up brings it back
  act(() => scrollTo(900))
  expect(result.current).toBe(true)
  act(() => scrollTo(20))
  expect(result.current).toBe(false)
})

it('never hides while it is pinned open (menu open, focus inside)', () => {
  const { result } = renderHook(() => useHideOnScroll(true))
  act(() => scrollTo(400))
  act(() => scrollTo(900))
  expect(result.current).toBe(false)
})
