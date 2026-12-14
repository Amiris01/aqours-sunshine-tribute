import { vi } from 'vitest'
import { dropSea, takeSea } from './host'
import type { Sea } from './sea3d'

const fake = () => ({ canvas: document.createElement('canvas'), tier: 'mid', ready: async () => {}, resize: vi.fn(), draw: vi.fn(), dispose: vi.fn() }) as unknown as Sea

it('moves the one canvas to whoever needs it, telling the last holder to bring its own picture back', () => {
  const sea = fake(), hero = document.createElement('div'), dusk = document.createElement('div')
  const heroLost = vi.fn(), duskLost = vi.fn()
  const morning = () => ({ at: 'morning' as const, p: 0 }), evening = () => ({ at: 'evening' as const, p: 0.5 })
  expect(takeSea(sea, hero, 'morning', morning, heroLost)).toBe(true)
  expect(hero).toContainElement(sea.canvas)
  expect(takeSea(sea, hero, 'morning', morning, heroLost)).toBe(true) // asking again changes nothing
  expect(heroLost).not.toHaveBeenCalled()
  takeSea(sea, dusk, 'evening', evening, duskLost)
  expect(heroLost).toHaveBeenCalledTimes(1)
  expect(hero).toBeEmptyDOMElement()
  expect(dusk).toContainElement(sea.canvas)
  // Sized and drawn for its new place before anyone sees it.
  expect(sea.resize).toHaveBeenLastCalledWith(0, 0, 1, 'evening')
  expect(sea.draw).toHaveBeenLastCalledWith({ at: 'evening', p: 0.5 }, expect.any(Number))
  dropSea(hero) // not the holder any more: nothing to give back
  expect(duskLost).not.toHaveBeenCalled()
  dropSea(dusk)
  expect(duskLost).toHaveBeenCalledTimes(1)
})
