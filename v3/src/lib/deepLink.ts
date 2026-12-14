import { members } from '../content/members'
import { cards } from '../content/cards'
import { useMemberView } from '../store/memberView'
import { albumCards, useAlbum } from '../store/album'

// Shareable links for the two overlays — #member/<slug> and #card/<id> — kept in step
// with the stores both ways. Opening pushes one history entry; stepping between members
// or cards replaces it; closing goes back. So the browser's Back button closes the
// overlay, and a pasted link opens it. Section anchors (#members …) are left alone.

export type Route = { kind: 'member'; slug: string } | { kind: 'card'; id: number } | null

const slugs = new Set(members.map((m) => m.slug))
const cardIds = new Set(cards.map((c) => c.id))

export function parseHash(hash: string): Route {
  const m = /^#member\/([a-z]+)$/.exec(hash)
  if (m && slugs.has(m[1]!)) return { kind: 'member', slug: m[1]! }
  const c = /^#card\/(\d+)$/.exec(hash)
  if (c && cardIds.has(Number(c[1]))) return { kind: 'card', id: Number(c[1]) }
  return null
}

export function routeHash(r: Route): string {
  if (!r) return ''
  return r.kind === 'member' ? `#member/${r.slug}` : `#card/${r.id}`
}

function currentRoute(): Route {
  const num = useMemberView.getState().openNum
  if (num) {
    const m = members.find((x) => x.num === num)
    if (m) return { kind: 'member', slug: m.slug }
  }
  const id = useAlbum.getState().openCardId
  return id !== null ? { kind: 'card', id } : null
}

function applyRoute(r: Route) {
  const mv = useMemberView.getState()
  const album = useAlbum.getState()
  if (r?.kind === 'member') {
    const num = members.find((m) => m.slug === r.slug)!.num
    if (mv.openNum !== num) mv.open(num)
  } else if (mv.openNum) mv.close()
  if (r?.kind === 'card') {
    const card = cards.find((c) => c.id === r.id)!
    // A linked card must be in the album's current list, so clear a filter that hides it.
    if (!albumCards(album.member, album.set).includes(card)) {
      album.setMember(null)
      album.setSet(null)
    }
    if (album.openCardId !== r.id) album.openCard(r.id)
  } else if (album.openCardId !== null) album.closeCard()
}

const PUSHED = 'aqoursRoute'

export function startDeepLinks(): () => void {
  let applying = false
  const fromLocation = () => {
    applying = true
    applyRoute(parseHash(location.hash))
    applying = false
  }
  const toLocation = () => {
    if (applying) return
    const want = routeHash(currentRoute())
    if (want === location.hash || (!want && !parseHash(location.hash))) return
    const pushedByUs = Boolean((history.state as Record<string, unknown> | null)?.[PUSHED])
    const base = location.pathname + location.search
    if (!want) {
      if (pushedByUs) history.back()
      else history.replaceState(null, '', base)
    } else if (parseHash(location.hash)) {
      history.replaceState({ [PUSHED]: pushedByUs }, '', base + want)
    } else {
      history.pushState({ [PUSHED]: true }, '', base + want)
    }
  }
  if (parseHash(location.hash)) fromLocation()
  const offMember = useMemberView.subscribe(toLocation)
  const offAlbum = useAlbum.subscribe(toLocation)
  window.addEventListener('popstate', fromLocation)
  return () => {
    offMember()
    offAlbum()
    window.removeEventListener('popstate', fromLocation)
  }
}
