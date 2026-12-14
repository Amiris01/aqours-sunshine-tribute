// The order of the evening over Uchiura, as shares of the scroll (0..1), and where the sun and
// the moon stand at each moment. Shared by the three.js scene and the drawn fallback, so both
// show the same evening and the heading stays clear of the moon in either.

/** The sun is gone before the moon shows. */
export const SUN = { from: -2, down: 0.4 }
export const MOON = { rise: 0.46, up: 0.78 }
/** The horizon, as a share of the screen's height from the top. */
export const HORIZON = 0.66
/** How far down (svh) puts the sun or the moon wholly under the horizon. */
export const BELOW = 58
export const easeOut = (t: number) => 1 - (1 - t) ** 1.6

const clamp = (t: number) => Math.min(1, Math.max(0, t))

export interface Disc {
  /** Centre, as a share of the screen's height from the top. */
  y: number
  /** Radius, as a share of the screen's height. */
  r: number
}

export function sunAt(p: number, w: number, h: number): Disc {
  const size = Math.min(0.38 * w, 0.42 * h, 380) / h
  return { y: 0.12 + (SUN.from + (BELOW - SUN.from) * clamp(p / SUN.down)) / 100 + size / 2, r: size / 2 }
}

export function moonAt(p: number, w: number, h: number): Disc {
  const size = Math.min(0.34 * w, 0.25 * h, 240) / h
  return { y: 0.09 + (BELOW * (1 - easeOut(clamp((p - MOON.rise) / (MOON.up - MOON.rise))))) / 100 + size / 2, r: size / 2 }
}

/** Piecewise-linear: the value at `p` of a track of [position, value] stops. */
export function track(p: number, stops: readonly (readonly [number, number])[]): number {
  if (p <= stops[0]![0]) return stops[0]![1]
  for (let i = 1; i < stops.length; i++) {
    const [b, y] = stops[i]!
    if (p <= b) {
      const [a, x] = stops[i - 1]!
      return x + ((y - x) * (p - a)) / (b - a)
    }
  }
  return stops.at(-1)![1]
}
