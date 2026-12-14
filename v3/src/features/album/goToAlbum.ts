import { getLenis } from '../../motion/lenis'

/** Glide to the card album and put focus on its active member filter. */
export function goToAlbum() {
  const el = document.getElementById('album')
  if (!el) return
  const lenis = getLenis()
  if (lenis) lenis.scrollTo(el, { offset: -64 })
  else el.scrollIntoView()
  el.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({ preventScroll: true })
}
