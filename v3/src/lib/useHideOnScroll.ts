import { useEffect, useState } from 'react'

const TOP = 120 // always shown this close to the top
const STEP = 6 // ignore jitter smaller than this

/**
 * Whether the top bar should step out of the way: hidden while the visitor reads down the
 * page, back on any scroll up, always there near the top or while `pinned` (menu open,
 * keyboard focus inside). Listens passively; one state change per direction change.
 */
export function useHideOnScroll(pinned: boolean): boolean {
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    if (pinned) {
      setHidden(false)
      return
    }
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      const d = y - last
      if (y < TOP) setHidden(false)
      else if (d > STEP) setHidden(true)
      else if (d < -STEP) setHidden(false)
      if (Math.abs(d) > STEP || y < TOP) last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [pinned])
  return hidden
}
