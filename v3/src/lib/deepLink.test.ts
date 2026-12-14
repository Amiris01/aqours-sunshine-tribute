import { act } from '@testing-library/react'
import { parseHash, routeHash, startDeepLinks } from './deepLink'
import { useMemberView } from '../store/memberView'
import { useAlbum } from '../store/album'
import { cards, cardsOf } from '../content/cards'

const reset = () => {
  history.replaceState(null, '', '/')
  useMemberView.setState({ openNum: null, opener: null })
  useAlbum.setState({ member: null, set: null, unidolized: false, openCardId: null })
}
beforeEach(reset)

it('reads and writes the two kinds of link, ignoring section anchors and junk', () => {
  expect(parseHash('#member/riko')).toEqual({ kind: 'member', slug: 'riko' })
  expect(parseHash(`#card/${cards[3]!.id}`)).toEqual({ kind: 'card', id: cards[3]!.id })
  expect(parseHash('#members')).toBeNull()
  expect(parseHash('#member/nobody')).toBeNull()
  expect(parseHash('#card/999999')).toBeNull()
  expect(routeHash({ kind: 'member', slug: 'dia' })).toBe('#member/dia')
  expect(routeHash(null)).toBe('')
})

it('opens what a shared link points to', () => {
  history.replaceState(null, '', '/#member/riko')
  const stop = startDeepLinks()
  expect(useMemberView.getState().openNum).toBe('02')
  stop()
})

it('shows a linked card even if the album is filtered to someone else', () => {
  useAlbum.setState({ member: 'chika' })
  const notChika = cards.find((c) => !c.members.includes('chika'))!
  history.replaceState(null, '', `/#card/${notChika.id}`)
  const stop = startDeepLinks()
  expect(useAlbum.getState().openCardId).toBe(notChika.id)
  expect(useAlbum.getState().member).toBeNull()
  stop()
})

it('puts an opened overlay in the address bar, and steps without piling up history', () => {
  const stop = startDeepLinks()
  const before = history.length
  const [a, b] = cardsOf('ruby')
  act(() => useAlbum.getState().openCard(a!.id))
  expect(location.hash).toBe(`#card/${a!.id}`)
  expect(history.length).toBe(before + 1)
  act(() => useAlbum.getState().openCard(b!.id))
  expect(location.hash).toBe(`#card/${b!.id}`)
  expect(history.length).toBe(before + 1)
  stop()
})

it('closing goes back in history when we added the entry, so Back and close agree', () => {
  const stop = startDeepLinks()
  act(() => useMemberView.getState().open('05'))
  expect(location.hash).toBe('#member/you')
  const back = vi.spyOn(history, 'back').mockImplementation(() => {})
  act(() => useMemberView.getState().close())
  expect(back).toHaveBeenCalledTimes(1)
  back.mockRestore()
  stop()
})

it('closes the overlay when the visitor presses Back', () => {
  const stop = startDeepLinks()
  act(() => useMemberView.getState().open('05'))
  history.replaceState(null, '', '/')
  act(() => { window.dispatchEvent(new PopStateEvent('popstate')) })
  expect(useMemberView.getState().openNum).toBeNull()
  stop()
})
