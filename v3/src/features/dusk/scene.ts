// The evening over Uchiura, as SVG path data: stars, the swell, and light on the water.
// Deterministic (seeded), so every visit sees the same sky and sea.

function rng(seed: number) {
  let s = seed >>> 0 || 1
  return () => {
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    return (s >>> 0) / 4294967296
  }
}

// Light on the water: the glitter path under a low sun or moon. Each glint is a thin lens of
// light on one wave. Near the horizon they are fine and crowd together under the light; towards
// the viewer they are longer, further apart and stray further to the sides.

export const VIEW = { w: 1000, h: 340 }
/** Down the water in this many bands, so the light can reach the shore step by step. */
export const BANDS = 3
const ROWS = 46

const n1 = (n: number) => Math.round(n * 10) / 10

/** SVG path data per band, far to near, each in two layers that flicker in turn. */
export function glitter(seed = 17): [string, string][] {
  const rand = rng(seed)
  // Nearly normal, -1..1: most of the light stays in the middle.
  const spread = () => (rand() + rand() + rand()) / 1.5 - 1
  const out: [string, string][] = Array.from({ length: BANDS }, () => ['', ''])
  for (let r = 0; r < ROWS; r++) {
    const t = r / (ROWS - 1)
    const y = 2 + t ** 1.7 * (VIEW.h - 12)
    const band = out[Math.min(BANDS - 1, Math.floor((y / VIEW.h) * BANDS))]!
    const half = 95 + t * 230
    const glints = Math.round(9 - t * 3)
    for (let i = 0; i < glints; i++) {
      const s = spread()
      const x = VIEW.w / 2 + s * half
      // Shorter and thinner away from the middle, where the light is failing.
      const fade = 1 - Math.abs(s) * 0.75
      const len = (12 + t * 92) * (0.45 + rand() * 0.8) * fade
      const thick = (0.9 + t * 4.6) * (0.6 + rand() * 0.6) * fade
      const yy = y + (rand() - 0.5) * (1 + t * 7)
      const a = n1(x - len / 2), b = n1(x + len / 2), m = n1(x), yc = n1(Math.min(VIEW.h, Math.max(1, yy)))
      band[rand() < 0.5 ? 0 : 1] += `M${a} ${yc}Q${m} ${n1(yc - thick)} ${b} ${yc}Q${m} ${n1(yc + thick)} ${a} ${yc}Z`
    }
  }
  return out
}

export const SKY_VIEW = { w: 1600, h: 700 }

/**
 * The stars, in two layers that twinkle in turn: many faint points, a few bright ones,
 * thinning out towards the horizon where the air is thicker.
 */
export function stars(count = 300, seed = 7): [string, string] {
  const rand = rng(seed)
  const out: [string, string] = ['', '']
  for (let i = 0; i < count; i++) {
    const x = n1(rand() * SKY_VIEW.w)
    const y = n1(rand() ** 1.5 * (SKY_VIEW.h - 30) + 4)
    const r = n1(0.5 + rand() ** 5 * 1.7)
    out[i % 2] += `M${n1(x - r)} ${y}a${r} ${r} 0 1 0 ${n1(2 * r)} 0a${r} ${r} 0 1 0 ${n1(-2 * r)} 0Z`
  }
  return out
}

export const SEA_VIEW = { w: 1600, h: 340 }

/** The swell across the whole bay: wave crests, fine and close at the horizon, long and far apart up close. */
export function swell(seed = 11): [string, string] {
  const rand = rng(seed)
  const out: [string, string] = ['', '']
  const rows = 30
  for (let r = 0; r < rows; r++) {
    const t = r / (rows - 1)
    const y = 3 + t ** 1.6 * (SEA_VIEW.h - 10)
    const n = Math.round(34 - t * 23)
    for (let i = 0; i < n; i++) {
      const x = ((i + rand()) / n) * (SEA_VIEW.w + 200) - 100
      const len = (14 + t * 150) * (0.4 + rand() * 0.9)
      const thick = (0.4 + t * 1.9) * (0.5 + rand() * 0.7)
      const yc = n1(y + (rand() - 0.5) * (2 + t * 12))
      out[(r + i) % 2] += `M${n1(x - len / 2)} ${yc}Q${n1(x)} ${n1(yc - thick * 2)} ${n1(x + len / 2)} ${yc}Q${n1(x)} ${n1(yc - thick * 0.4)} ${n1(x - len / 2)} ${yc}Z`
    }
  }
  return out
}
