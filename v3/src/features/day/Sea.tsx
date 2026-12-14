import { useEffect, useRef } from 'react'

/** One period of a wave across 800 units, drawn twice so a -50% shift loops seamlessly. */
function wavePath(amp: number, crest: number, top: number, height: number): string {
  const seg = (x0: number) => {
    const q = 800 / 4
    return `C ${x0 + q * 0.5} ${top - amp * crest}, ${x0 + q * 1.5} ${top - amp}, ${x0 + q * 2} ${top} ` +
      `S ${x0 + q * 3.5} ${top + amp}, ${x0 + 800} ${top}`
  }
  return `M 0 ${top} ${seg(0)} ${seg(800)} L 1600 ${height} L 0 ${height} Z`
}

const LAYERS = [
  // far swell near the horizon: slow, light
  { amp: 7, crest: 1.1, top: 16, fill: 'var(--color-shallows)', opacity: 0.55, dur: 26 },
  { amp: 13, crest: 1.3, top: 42, fill: 'color-mix(in oklab, var(--color-shallows) 55%, var(--color-logo))', opacity: 0.8, dur: 19 },
  { amp: 20, crest: 1.2, top: 86, fill: 'color-mix(in oklab, var(--color-logo) 60%, var(--color-deep))', opacity: 0.9, dur: 14 },
] as const

/**
 * The bay below the horizon: three swells drifting sideways at different speeds
 * (transform only, so the compositor does the work), deepening to Suruga Bay blue at
 * the bottom, where the About section's deep water carries on. Still under reduced
 * motion, and paused while off screen. Decorative.
 */
export function Sea({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => el.toggleAttribute('data-paused', !e?.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <div
      ref={ref}
      data-testid="sea"
      aria-hidden="true"
      className={`pointer-events-none overflow-hidden bg-[linear-gradient(to_bottom_in_oklab,var(--color-shallows),var(--color-logo)_45%,var(--color-deep))] ${className}`}
    >
      {/* The horizon: a thin bright line where sky meets sea. */}
      <div className="absolute inset-x-0 top-0 h-px bg-white/70" />
      {LAYERS.map((l, i) => (
        <svg
          key={i}
          viewBox="0 0 1600 200"
          preserveAspectRatio="none"
          className="sea-swell absolute inset-x-0 top-0 h-full w-[200%] will-change-transform"
          style={{ animationDuration: `${l.dur}s`, opacity: l.opacity }}
        >
          <path d={wavePath(l.amp, l.crest, l.top, 200)} fill={l.fill} />
          {/* A bright crest line along the top of each swell. */}
          <path d={wavePath(l.amp, l.crest, l.top, 200).split(' L ')[0]} fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
        </svg>
      ))}
    </div>
  )
}
