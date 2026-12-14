import { create } from 'zustand'
import { cards, cardsOf, type Card } from '../content/cards'

// The card album's filter, view and open card, shared so a member's profile can
// open the album on her cards and a link (#card/<id>) can open a card directly.
interface AlbumState {
  /** Member slug, or null for everyone. */
  member: string | null
  /** Card set (its English name), NEWEST for the ones without a set yet, or null for all sets. */
  set: string | null
  /** Show pre-idolized renders where a card has one. */
  unidolized: boolean
  /** The card open in the viewer, if any. */
  openCardId: number | null
  setMember(member: string | null): void
  setSet(set: string | null): void
  setUnidolized(v: boolean): void
  openCard(id: number): void
  closeCard(): void
}

/** The newest cards aren't filed under a set by the source. */
export const NEWEST = '(newest)'
const setKey = (c: Card) => c.set ?? NEWEST

/** The cards of one member (or everyone) in one set (or all). */
export const albumCards = (member: string | null, set: string | null): Card[] =>
  (member ? cardsOf(member) : cards).filter((c) => set === null || setKey(c) === set)

/** The sets a member (or everyone) has cards in, in release order, with how many. */
export function albumSets(member: string | null): { key: string; card: Card; n: number }[] {
  const out = new Map<string, { key: string; card: Card; n: number }>()
  for (const card of albumCards(member, null)) {
    const key = setKey(card)
    const had = out.get(key)
    if (had) had.n++
    else out.set(key, { key, card, n: 1 })
  }
  return [...out.values()]
}

export const useAlbum = create<AlbumState>()((set) => ({
  member: null,
  set: null,
  unidolized: false,
  openCardId: null,
  // Choosing a member keeps the set, unless she isn't in it.
  setMember: (member) => set((s) => ({ member, set: albumCards(member, s.set).length ? s.set : null })),
  setSet: (name) => set({ set: name }),
  setUnidolized: (unidolized) => set({ unidolized }),
  openCard: (openCardId) => set({ openCardId }),
  closeCard: () => set({ openCardId: null }),
}))
