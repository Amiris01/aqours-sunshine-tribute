import { gpuQueue } from './gpuQueue'
import { createGovernor, type Tier } from './resolution'

/**
 * Runs `draw` every frame while the canvas is on screen (once, and on resize, when
 * `still`), keeps the canvas sized to its element (`quality` < 1 asks for a smaller buffer,
 * when the machine can't hold 60 fps), and tears everything down on cleanup.
 */
export function runCanvasLoop(
  canvas: HTMLCanvasElement,
  { resize, draw, still, tier, gl, dispose }: { resize: (quality: number) => void; draw: (now: number) => void; still: boolean; tier?: Tier; gl?: WebGLRenderingContext | WebGL2RenderingContext; dispose?: () => void },
): { stop: () => void; redraw: () => void } {
  let frame = 0
  let visible = true
  const governor = createGovernor(tier)
  const queue = gl && gpuQueue(gl)
  let last = 0 // 0: just (re)started, no frame to time yet
  const tick = (now: number) => {
    // The GPU is behind: sit this one out. `last` stays, so the governor sees how long frames really take.
    if (!still && queue?.behind()) {
      frame = requestAnimationFrame(tick)
      return
    }
    // Resizing clears the canvas, so it happens right before a draw, never between frames.
    if (!still && last && governor.frame(now - last)) resize(governor.quality)
    last = now
    draw(now)
    queue?.drawn()
    if (!still && visible) frame = requestAnimationFrame(tick)
  }
  resize(governor.quality)
  // One frame now, while nobody is looking, so the hall is already drawn when it scrolls in.
  draw(performance.now())
  // The observer also reports when the section comes back on screen at the same size;
  // rebuilding then would cost a long frame just as it scrolls into view.
  const sizeKey = () => `${canvas.clientWidth}x${canvas.clientHeight}@${window.devicePixelRatio}`
  let size = sizeKey()
  const ro = new ResizeObserver(() => {
    const next = sizeKey()
    if (next === size) return
    size = next
    resize(governor.quality)
    if (still) draw(performance.now())
  })
  ro.observe(canvas)
  // Touching the edge of the screen counts as intersecting with nothing showing; frames drawn then
  // are never presented and pile up on the GPU, to be paid for all at once when it scrolls in.
  const io = new IntersectionObserver(([e]) => {
    visible = Boolean(e?.isIntersecting && e.intersectionRatio > 0)
    cancelAnimationFrame(frame)
    last = 0
    if (visible || still) frame = requestAnimationFrame(tick)
  }, { threshold: [0, 0.001] })
  io.observe(canvas)
  frame = requestAnimationFrame(tick)
  return {
    stop() {
      cancelAnimationFrame(frame)
      ro.disconnect()
      io.disconnect()
      dispose?.()
    },
    redraw: () => draw(performance.now()),
  }
}

/** Time into the encore at `now`: < 0 while dark; large (all done) when there is no motion. */
export function encoreTime(startedAt: number | null, now: number, still: boolean): number {
  if (startedAt === null) return -1
  if (still) return 1e6
  return Math.min(1e6, now - startedAt)
}

/** How long the previous rainbow takes to fade when the encore is called again. */
export const REPLAY_FADE_MS = 600

/**
 * Tracks replays: 1 → 0 over REPLAY_FADE_MS after startedAt moves on from an earlier
 * encore, so the old rainbow fades out instead of snapping off.
 */
export function replayFader() {
  let last: number | null = null
  let at = -Infinity
  return (startedAt: number | null, now: number): number => {
    if (startedAt !== last) {
      if (last !== null && startedAt !== null) at = now
      last = startedAt
    }
    return Math.min(1, Math.max(0, 1 - (now - at) / REPLAY_FADE_MS))
  }
}
