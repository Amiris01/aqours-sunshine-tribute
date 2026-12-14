import { useEffect, useState, type CSSProperties } from 'react'
import { BAND_COLOURS } from './arena'
import { chantAt, chantDuration, ENCORE } from './encore'

/** The colour a call is shown in: the count's member, white for "Aqours!" and "10!". */
function tint(call: string): string {
  const n = Number(call)
  return Number.isInteger(n) && n >= 1 && n <= 9 ? BAND_COLOURS[n - 1]! : '#f4f6fb'
}

/**
 * The calls of the encore, written large over the hall as it shouts them: "Aqours!"
 * three times, the count 1 to 9 as each colour lights, and the crowd's "10!".
 * Decorative (the caption below tells the story in words).
 */
export function Chant({ startedAt, className = '', style }: { startedAt: number | null; className?: string; style?: CSSProperties }) {
  const [call, setCall] = useState<{ text: string; n: number } | null>(null)

  useEffect(() => {
    if (startedAt === null) return
    let frame = 0
    let shown: string | null = null
    let n = 0
    const tick = () => {
      // The same clock as startedAt (performance.now()), whatever the frame's timestamp.
      const t = performance.now() - startedAt
      const c = chantAt(t)
      if (c !== shown) {
        shown = c
        n++
        setCall(c ? { text: c, n } : null)
      }
      if (t < ENCORE.ten + 1500) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      setCall(null)
    }
  }, [startedAt])

  return (
    <div aria-hidden="true" data-testid="chant" className={`pointer-events-none flex items-center justify-center ${className}`} style={style}>
      {call && (
        <span
          key={call.n}
          className="chant-pop font-display leading-none"
          style={{ animationDuration: `${chantDuration(call.text)}ms`, color: tint(call.text), WebkitTextStroke: '3px rgba(5, 7, 12, 0.85)', paintOrder: 'stroke fill', textShadow: `0 3px 14px rgba(5, 7, 12, 0.9)` }}
        >
          {call.text}
        </span>
      )}
    </div>
  )
}
