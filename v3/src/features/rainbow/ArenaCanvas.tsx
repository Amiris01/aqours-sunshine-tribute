import { useEffect, useRef } from 'react'
import { arenaLights, BAND_COLOURS, BAND_SLUGS, type ArenaLight } from './arena'
import { createGlArena, onAt, type GlArena } from './arenaGl'
import { whenIdle } from '../../lib/whenIdle'
import { ENCORE, pulseAt, switchAt } from './encore'
import { encoreTime, replayFader, runCanvasLoop } from './loop'
import { bufferDpr, type Tier } from './resolution'
import type { Crowd } from './crowd'

interface Props {
  /** performance.now() when the encore began; null while the hall is dark. */
  startedAt: number | null
  /** A member slug: her band glows, the others dim. */
  focus: string | null
  /** Where the stage line sits, as a fraction of the height. */
  stageY: number
  /** Reduced motion: one still frame of the finished rainbow. */
  still: boolean
  crowd: Crowd
  className?: string
}

const DARK = '#1c212b'

/** Mix a #rrggbb colour towards white: light reads brighter than paint on black. */
function lift(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16)
  const ch = (v: number) => Math.round(v + (255 - v) * k).toString(16).padStart(2, '0')
  return `#${ch((n >> 16) & 255)}${ch((n >> 8) & 255)}${ch(n & 255)}`
}

/** A soft round glow per colour, drawn once and stamped for every light. */
function glowSprite(colour: string): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')
  if (!g) return c
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  grad.addColorStop(0, '#ffffff')
  grad.addColorStop(0.12, colour)
  grad.addColorStop(0.4, `${colour}66`)
  grad.addColorStop(1, `${colour}00`)
  g.fillStyle = grad
  g.fillRect(0, 0, 64, 64)
  return c
}

/**
 * The hall from the stage's edge outwards: a few thousand penlights on curved rows.
 * They switch on (white) in a wave from the stage, push up on each "Aqours!" call,
 * then take their colours on the roll-call count: the arena mikan, the stands the
 * other eight in turn. They sway in time with whatever song is playing. Decorative.
 */
export function ArenaCanvas({ startedAt, focus, stageY, still, crowd, className = '' }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const state = useRef({ startedAt, focus, lights: [] as ArenaLight[], w: 0, h: 0, redraw: () => {} })

  // Keep the latest props for the draw loop without restarting it.
  useEffect(() => {
    const s = state.current
    s.startedAt = startedAt
    s.focus = focus
    // A still (reduced-motion) arena has no loop running; repaint it by hand.
    if (still) s.redraw()
  }, [startedAt, focus, still])

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const s = state.current
    // Set up while the page is idle, off the main thread where possible (linkProgram.ts):
    // this section is the last on the page, and nobody should wait for it at the top.
    const abort = new AbortController()
    let stop = () => {}
    const focusBand = () => (s.focus ? BAND_SLUGS.indexOf(s.focus) : -1)
    const fader = replayFader()
    const size = (quality: number, tier?: Tier) => {
      s.w = canvas.clientWidth
      s.h = canvas.clientHeight
      const dpr = bufferDpr(s.w, s.h, tier) * quality
      canvas.width = Math.round(s.w * dpr)
      canvas.height = Math.round(s.h * dpr)
      s.lights = arenaLights(s.w, s.h, stageY)
      return dpr
    }

    // Preferred: the GPU draws every light in one call (see arenaGl.ts).
    const startGl = (gl: GlArena) => {
      const loop = runCanvasLoop(canvas, {
        tier: gl.tier,
        gl: gl.gl,
        still,
        resize: (quality) => {
          const dpr = size(quality, gl.tier)
          gl.setLights(s.lights, s.w, s.h, dpr)
        },
        draw: (now) => {
          const t = encoreTime(s.startedAt, now, still)
          const c = crowd.sample(now)
          gl.draw({ t, focus: focusBand(), swing: still ? 0 : c.swing, beat: c.phase, pulse: still ? 0 : pulseAt(t), old: fader(s.startedAt, now) })
        },
        dispose: () => gl.dispose(),
      })
      s.redraw = loop.redraw
      stop = loop.stop
    }

    // Fallback: 2D canvas (no sway; colours and switch-on as above).
    const start2d = () => {
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const colours = BAND_COLOURS.map((c) => lift(c, 0.22))
      const sprites = [...colours.map(glowSprite), glowSprite('#dce6ff')]
      const blades = [...BAND_COLOURS.map((c) => lift(c, 0.35)), '#eef3ff']
      // Without the GPU: every other light, and no repaint once the picture stops changing.
      let shown = ''
      const loop = runCanvasLoop(canvas, {
        still,
        resize: (quality) => {
          const dpr = size(quality)
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
          shown = ''
        },
        draw: (now) => {
          const { w, h } = s
          const t = encoreTime(s.startedAt, now, still)
          const fb = focusBand()
          const settled = t < 0 || t > ENCORE.ten
          const key = `${settled ? (t < 0 ? 'dark' : 'done') : t}:${fb}:${s.startedAt}`
          if (key === shown) return
          shown = key
          const lights = s.lights.filter((_, i) => i % 2 === 0)
          ctx.clearRect(0, 0, w, h)
          ctx.globalCompositeOperation = 'lighter'
          for (const l of lights) {
            const on = t >= onAt(l)
            if (!on) {
              ctx.globalCompositeOperation = 'source-over'
              ctx.fillStyle = DARK
              ctx.fillRect(l.x - l.size * 0.35, l.y - l.size * 1.6, l.size * 0.7, l.size * 1.8)
              ctx.globalCompositeOperation = 'lighter'
              continue
            }
            const k = t >= switchAt(l.band, l.depth) + ENCORE.fade / 2 ? l.band : 9
            ctx.globalAlpha = fb >= 0 && l.band !== fb ? 0.16 : 0.95
            const g = l.size * 6
            ctx.drawImage(sprites[k]!, l.x - g / 2, l.y - l.size * 1.2 - g / 2, g, g)
            ctx.fillStyle = blades[k]!
            ctx.fillRect(l.x - l.size * 0.3, l.y - l.size * 2.4, l.size * 0.6, l.size * 2.4)
          }
          ctx.globalAlpha = 1
          ctx.globalCompositeOperation = 'source-over'
        },
      })
      s.redraw = loop.redraw
      stop = loop.stop
    }

    whenIdle(async () => {
      if (abort.signal.aborted) return
      const gl = await createGlArena(canvas, abort.signal)
      if (abort.signal.aborted) gl?.dispose()
      else if (gl) startGl(gl)
      else start2d()
    })
    return () => {
      abort.abort()
      stop()
      s.redraw = () => {}
    }
  }, [stageY, still, crowd])

  return (
    <canvas
      ref={ref}
      data-testid="rainbow-crowd"
      data-lit={startedAt !== null ? 'true' : 'false'}
      data-focus={focus ?? ''}
      aria-hidden="true"
      className={className}
    />
  )
}
