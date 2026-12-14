import { useEffect, useState } from 'react'

/**
 * Which of the sections (by id) is crossing the middle band of the screen right now, or
 * null when none is (the hero, the sunset). One IntersectionObserver, no scroll handler.
 */
export function useActiveSection(ids: readonly string[]): string | null {
  const [active, setActive] = useState<string | null>(null)
  const key = ids.join(',')
  useEffect(() => {
    const inBand = new Set<string>()
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) inBand.add(e.target.id)
          else inBand.delete(e.target.id)
        }
        // Of those in the band, the one furthest down the page is the one being read.
        const current = ids.filter((id) => inBand.has(id)).at(-1) ?? null
        setActive(current)
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    for (const id of ids) {
      const el = document.getElementById(id)
      if (el) io.observe(el)
    }
    return () => io.disconnect()
  }, [key])
  return active
}
