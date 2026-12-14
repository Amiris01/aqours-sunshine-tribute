// How many pixels the hall is drawn with. Its cost is nearly all GPU fill (thousands of
// overlapping glows), so it grows with the square of the screen's density: at 3200×1800 an
// integrated GPU managed ~85 fps, at 2000×1125 a steady 165. So the budget follows the GPU.

export type Tier = 'low' | 'mid' | 'high'

/** The most pixels one canvas draws: about 2300×1300, or a full 3840×2160 on a strong GPU. */
export const MAX_PIXELS: Record<Tier, number> = { low: 2_250_000, mid: 3_000_000, high: 8_300_000 }
/** The hall's lighting is soft, so half resolution will do; a strong GPU draws it in full. */
export const STAGE_SCALE: Record<Tier, number> = { low: 0.5, mid: 0.5, high: 1 }

/**
 * What kind of GPU a WebGL renderer name belongs to: drawn by the processor (low), a
 * graphics card or Apple's own chips (high), anything else, phones included (mid).
 * Only a starting point: the governor below corrects it if it guessed too high.
 */
export function tierOf(renderer: string): Tier {
  if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer)) return 'low'
  if (/geforce (rtx|gtx)|nvidia (rtx|quadro)|radeon (rx|pro)|apple m\d|intel.*arc.*[ab]\d{3}/i.test(renderer)) return 'high'
  return 'mid'
}

let current: Tier = 'mid'
/** The tier found when the hall was set up, for the parts of it that don't use WebGL. */
export const currentTier = () => current

/** The tier of a live context (Firefox gives the name directly, others through the extension). */
export function gpuTier(gl: WebGLRenderingContext): Tier {
  const name = (q: number) => String(gl.getParameter(q) ?? '')
  const ext = gl.getExtension('WEBGL_debug_renderer_info')
  current = tierOf(`${name(gl.RENDERER)} ${ext ? name(ext.UNMASKED_RENDERER_WEBGL) : ''}`)
  // For the stylesheet: without a GPU the hall itself is kept smaller (Rainbow.tsx).
  document.documentElement.dataset.gpu = current
  return current
}

/**
 * Device pixels per CSS pixel for a canvas of this CSS size. A strong GPU draws at least
 * twice the CSS size, so the blades' edges are smooth on an ordinary-density monitor too.
 */
export function bufferDpr(w: number, h: number, tier: Tier = 'mid', dpr: number = window.devicePixelRatio || 1): number {
  const area = w * h
  const want = tier === 'high' ? Math.min(3, Math.max(2, dpr)) : Math.min(2, dpr)
  return Math.min(want, area > 0 ? Math.sqrt(MAX_PIXELS[tier] / area) : Infinity)
}

export const MIN_QUALITY = 0.5
const WINDOW = 30 // frames averaged before judging
const SLOW_MS = 18.5 // below ~54 fps: a 60 Hz screen is missing frames
const PAUSE_MS = 250 // longer than this is a hidden tab, not a slow frame
const HITCH_MS = 50 // one long frame (an image decoding, say) counts for no more than this

// What this machine turned out to manage, so a canvas set up again doesn't have to relearn it.
let learned = 1
export const forgetQuality = () => { learned = 1 }

/**
 * Watches the frame rate and lowers the resolution while it stays under 60 fps: a small
 * step when it is close, a big one when it is far off. Never raises it again: going back
 * and forth would be more visible than either.
 */
export function createGovernor(tier: Tier = 'mid') {
  let sum = 0
  let n = 0
  return {
    quality: tier === 'low' ? MIN_QUALITY : learned,
    /** Report a frame's length; true when the quality has just dropped (resize now). */
    frame(ms: number): boolean {
      if (ms > PAUSE_MS || this.quality <= MIN_QUALITY) return false
      sum += Math.min(ms, HITCH_MS)
      if (++n < WINDOW) return false
      const mean = sum / n
      sum = n = 0
      if (mean <= SLOW_MS) return false
      this.quality = learned = Math.max(MIN_QUALITY, this.quality * (mean > 28 ? 0.6 : 0.8))
      return true
    },
  }
}
