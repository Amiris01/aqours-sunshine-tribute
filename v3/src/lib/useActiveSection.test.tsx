import { act, renderHook } from '@testing-library/react'
import { useActiveSection } from './useActiveSection'

type Entry = { target: Element; isIntersecting: boolean }
let fire: (entries: Entry[]) => void = () => {}
const Original = globalThis.IntersectionObserver

beforeEach(() => {
  document.body.innerHTML = '<section id="a"></section><section id="b"></section><section id="c"></section>'
  globalThis.IntersectionObserver = class {
    constructor(cb: (e: Entry[]) => void) {
      fire = cb
    }
    observe() {}
    disconnect() {}
  } as unknown as typeof IntersectionObserver
})
afterEach(() => {
  globalThis.IntersectionObserver = Original
})

const el = (id: string) => document.getElementById(id)!

it('names the section crossing the middle of the screen, and none at first', () => {
  const { result } = renderHook(() => useActiveSection(['a', 'b', 'c']))
  expect(result.current).toBeNull()
  act(() => fire([{ target: el('b'), isIntersecting: true }]))
  expect(result.current).toBe('b')
  act(() => fire([{ target: el('b'), isIntersecting: false }, { target: el('c'), isIntersecting: true }]))
  expect(result.current).toBe('c')
})

it('goes back to none when no listed section is in the middle (e.g. the hero)', () => {
  const { result } = renderHook(() => useActiveSection(['a', 'b']))
  act(() => fire([{ target: el('a'), isIntersecting: true }]))
  act(() => fire([{ target: el('a'), isIntersecting: false }]))
  expect(result.current).toBeNull()
})
