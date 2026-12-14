import { useEffect, useRef } from 'react'
import { BAND_COLOURS } from './arena'
import { ENCORE } from './encore'
import { bufferDpr, currentTier } from './resolution'

interface Piece {
  x: number
  y: number
  vx: number
  vy: number
  rot: number
  spin: number
  flip: number
  flipRate: number
  w: number
  h: number
  colour: string
}

const COLOURS = [...BAND_COLOURS, '#ffffff', '#dfe6ee']
const GRAVITY = 900 // px/s²
const MAX_MS = 6500

/** Paper confetti from two cannons at the front corners of the stage, up and over the hall. */
export function burst(w: number, h: number, stageY: number, count: number, rand: () => number = Math.random): Piece[] {
  const out: Piece[] = []
  for (let i = 0; i < count; i++) {
    const left = i % 2 === 0
    const angle = 0.12 + rand() * 0.42 // radians from straight up, leaning towards the middle
    const speed = h * (1.1 + rand() * 0.7)
    const size = Math.max(6, Math.min(w, 2600) / 120) * (0.7 + rand() * 0.6)
    out.push({
      x: w * (left ? 0.2 : 0.8) + (rand() - 0.5) * 20,
      y: h * stageY,
      vx: (left ? 1 : -1) * Math.sin(angle) * speed,
      vy: -Math.cos(angle) * speed,
      rot: rand() * Math.PI * 2,
      spin: (rand() - 0.5) * 9,
      flip: rand() * Math.PI * 2,
      flipRate: 6 + rand() * 8,
      w: size,
      h: size * 0.55,
      colour: COLOURS[i % COLOURS.length]!,
    })
  }
  return out
}

/** One step of the fall: gravity, air drag, flutter. */
export function step(p: Piece, dt: number, t: number) {
  p.vy += GRAVITY * dt
  const drag = Math.exp(-dt * (p.vy > 0 ? 3.2 : 1.4)) // paper floats once it starts to fall
  p.vx *= drag
  p.vy *= drag
  p.x += (p.vx + Math.sin(t * 2.3 + p.flip) * 40) * dt
  p.y += p.vy * dt
  p.rot += p.spin * dt
  p.flip += p.flipRate * dt
}

/** Confetti on "10!", in the nine colours and silver-white. Runs only while it falls. Decorative. */
export function Confetti({ startedAt, stageY, still, className = '' }: { startedAt: number | null; stageY: number; still: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (startedAt === null || still || !canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let frame = 0
    let pieces: Piece[] = []
    let last = 0
    let firedAt = 0
    const start = (now: number) => {
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      const tier = currentTier()
      const dpr = Math.min({ low: 0.6, mid: 1.5, high: 3 }[tier], bufferDpr(w, h, tier))
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      pieces = burst(w, h, stageY, w < 768 ? 90 : 200)
      last = firedAt = now
      frame = requestAnimationFrame(tick)
    }
    const tick = (now: number) => {
      const dpr = canvas.width / Math.max(1, canvas.clientWidth)
      const h = canvas.clientHeight
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const age = now - firedAt
      const fade = Math.min(1, Math.max(0, (MAX_MS - age) / 1200))
      let alive = 0
      for (const p of pieces) {
        step(p, dt, now / 1000)
        if (p.y > h + 30) continue
        alive++
        const c = Math.cos(p.rot)
        const s = Math.sin(p.rot)
        const squash = Math.cos(p.flip)
        ctx.setTransform(c * dpr, s * dpr, -s * squash * dpr, c * squash * dpr, p.x * dpr, p.y * dpr)
        ctx.globalAlpha = fade * (0.55 + 0.45 * Math.abs(squash))
        ctx.fillStyle = p.colour
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h)
      }
      ctx.globalAlpha = 1
      if (alive > 0 && age < MAX_MS) frame = requestAnimationFrame(tick)
      else {
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.clearRect(0, 0, canvas.width, canvas.height)
      }
    }
    const wait = startedAt + ENCORE.ten - performance.now()
    if (wait < -1500) return // long past "10!" (e.g. remounted): no late burst
    const timer = window.setTimeout(() => (frame = requestAnimationFrame(start)), Math.max(0, wait))
    return () => {
      window.clearTimeout(timer)
      cancelAnimationFrame(frame)
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
    }
  }, [startedAt, stageY, still])

  return <canvas ref={ref} data-testid="confetti" aria-hidden="true" className={className} />
}
