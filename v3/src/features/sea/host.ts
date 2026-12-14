import { hasWebGL } from '@shared/lib/webgl'
import { whenIdle } from '../../lib/whenIdle'
import { runCanvasLoop } from '../rainbow/loop'
import type { Look, Sea } from './sea3d'

// One three.js sea for the whole page. The morning and the evening are never on screen together,
// so a single canvas (one WebGL context, one set of shaders) moves to whichever is coming up.

let loading: Promise<Sea | null> | undefined

/** The scene, made once, in idle time; null where there is no GPU for it (or the visitor is saving data). */
export function loadSea(): Promise<Sea | null> {
  return (loading ??= new Promise((done) => {
    whenIdle(async () => {
      const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
      if (saving || !hasWebGL()) return done(null)
      try {
        const { createSea } = await import('./sea3d')
        const sea = createSea()
        if (!sea) return done(null)
        sea.canvas.setAttribute('aria-hidden', 'true')
        sea.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'
        sea.canvas.addEventListener('webglcontextlost', () => {
          lost3d = true
          release()
        })
        sea.canvas.addEventListener('webglcontextrestored', () => { lost3d = false })
        await sea.ready()
        done(sea)
      } catch (e) {
        console.warn('The 3D sea could not start; the drawn one stays.', e)
        done(null)
      }
    })
  }))
}

let holder: HTMLElement | null = null
let lost3d = false // the device took the GPU away (memory, sleep): the drawn versions stand in until it is back
let release: () => void = () => {}

/**
 * Give the canvas to `host`, drawing `look()` from now on; false if it can't be had.
 * `lost` is called when another takes it, or the GPU goes.
 */
export function takeSea(sea: Sea, host: HTMLElement, name: Look['at'], look: (now: number) => Look, lost: () => void): boolean {
  if (lost3d) return false
  if (holder === host) return true
  release()
  holder = host
  host.append(sea.canvas)
  const loop = runCanvasLoop(sea.canvas, {
    still: false,
    tier: sea.tier,
    gl: sea.gl,
    resize: (quality) => sea.resize(sea.canvas.clientWidth, sea.canvas.clientHeight, quality, name),
    draw: (now) => sea.draw(look(now), now),
  })
  release = () => {
    loop.stop()
    lost()
    holder = null
    release = () => {}
  }
  return true
}

export function dropSea(host: HTMLElement): void {
  if (holder === host) release()
}
