import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { AnimatePresence, m as motion } from 'motion/react'
import { members } from '../../content/members'
import { castCard, cardSrc } from '../../content/cards'
import { faceOf } from '../../content/faces'
import { placeByFace } from '../../lib/arrange'
import { asset } from '../../lib/asset'

const ASPECT = 16 / 10
const CYCLE_MS = 2800

function CloseUp({ slug, side }: { slug: string | null; side: 'left' | 'right' }) {
  const m = members.find((x) => x.slug === slug)
  const card = m && castCard(m.slug, 'stage')
  // Head and shoulders, with room above for the tallest hat (1.5 face widths over the face).
  const p = card ? placeByFace(faceOf(card.id), { cx: 0.5, cy: 0.315, fw: 0.185 }) : null
  return (
    <div
      data-screen={side}
      data-member={slug ?? ''}
      className="relative overflow-hidden p-[2px]"
      style={{ aspectRatio: ASPECT, background: m?.color ?? '#2a2f3a' } as CSSProperties}
    >
      <div className="relative h-full w-full overflow-hidden" style={{ background: m ? `color-mix(in srgb, ${m.color} 26%, #000)` : '#000' }}>
        <AnimatePresence initial={false}>
          {card && p && (
            <motion.img
              key={slug}
              src={cardSrc(card)}
              alt=""
              decoding="async"
              loading="lazy"
              initial={{ opacity: 0, scale: 1.06 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="absolute max-w-none"
              style={{ left: `${p.left * 100}%`, top: `${p.top * ASPECT * 100}%`, width: `${p.size * 100}%` }}
            />
          )}
        </AnimatePresence>
        {m && <span className="absolute bottom-1.5 left-2 text-sm text-moon">{m.name.split(' ')[0]}</span>}
        {/* Between songs a dome's screens show the group's logo, not a black panel. */}
        {!m && <img src={asset('assets/logo/aqours-logo.webp')} alt="" decoding="async" loading="lazy" className="absolute inset-0 m-auto w-[62%]" />}
      </div>
    </div>
  )
}

/**
 * The two big screens either side of the stage, cutting between close-ups of the
 * nine like the camera feed at a live. While they come up they show whoever was just
 * called; hovering a member's penlight puts her up on both.
 */
export function CloseUpScreens({ focus, up, still, className = '' }: { focus: string | null; up: string[]; still: boolean; className?: string }) {
  const [i, setI] = useState(0)
  const all = up.length === members.length
  // The cutting only runs while the screens are on screen (no timer ticking for a hall scrolled away).
  const ref = useRef<HTMLDivElement>(null)
  const [seen, setSeen] = useState(true)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => e && setSeen(e.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [])
  useEffect(() => {
    if (still || focus || !all || !seen) return
    const id = window.setInterval(() => setI((n) => (n + 1) % members.length), CYCLE_MS)
    return () => window.clearInterval(id)
  }, [still, focus, all, seen])
  const latest = up.at(-1) ?? null
  const left = focus ?? (all ? members[i]!.slug : latest)
  const right = focus ?? (all ? members[(i + 4) % members.length]!.slug : latest)
  return (
    <div ref={ref} data-testid="led-screen" aria-hidden="true" className={`pointer-events-none ${className}`}>
      <div className="absolute left-[2.5%] top-[7.5%] w-[16%]"><CloseUp slug={left} side="left" /></div>
      <div className="absolute right-[2.5%] top-[7.5%] w-[16%]"><CloseUp slug={right} side="right" /></div>
    </div>
  )
}
