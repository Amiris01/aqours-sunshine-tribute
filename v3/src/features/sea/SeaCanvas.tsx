import { useEffect, useRef } from 'react'
import { dropSea, loadSea, takeSea } from './host'
import type { Look } from './sea3d'

/**
 * A window onto the page's three.js canvas. It takes the canvas when it is on screen or about to be,
 * and says so through `onShow`, so the drawn version behind it can be put away (and brought back
 * when another part of the page needs the canvas). `look` is asked for the picture every frame;
 * keep it the same function between renders.
 */
export function SeaCanvas({ name, look, onShow, className = '' }: { name: Look['at']; look: (now: number) => Look; onShow: (shown: boolean) => void; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const host = ref.current
    if (!host) return
    let gone = false
    let io: IntersectionObserver | undefined
    let timer: number | undefined
    void loadSea().then((sea) => {
      if (!sea || gone) return
      io = new IntersectionObserver(
        ([e]) => {
          if (!e?.isIntersecting) return
          const got = takeSea(sea, host, name, look, () => {
            window.clearTimeout(timer)
            host.style.opacity = '0'
            onShow(false)
          })
          if (!got) return
          window.clearTimeout(timer)
          host.style.opacity = '1'
          // The drawn one goes once this one has faded in over it.
          timer = window.setTimeout(() => onShow(true), 900)
        },
        { rootMargin: '60% 0px' },
      )
      io.observe(host)
    })
    return () => {
      gone = true
      io?.disconnect()
      window.clearTimeout(timer)
      dropSea(host)
    }
  }, [name, look, onShow])
  return <div ref={ref} data-testid={`sea-${name}`} aria-hidden="true" style={{ opacity: 0 }} className={`pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-700 ${className}`} />
}
