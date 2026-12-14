import { members } from '../../content/members'

// The Aqours Rainbow, as reported from the Finale LoveLive! ~Eikyuu stage~ (official
// report via Animate Times; Natalie, OTOTOY, Lisani): the arena floor glowed mikan orange
// and the stands split into the other eight colours — a rainbow over the dome, as at the
// 5th LoveLive! in the same venue. Here: rows curving around the stage; the rows nearest
// it are the arena floor (Chika's mikan), the outer rows are the stands (eight sectors).

/**
 * Members in roll-call order (the page order): the arena took Chika's colour and the
 * stands "曜以降の点呼順8色", the eight colours in roll-call order from You (lisani).
 */
export const BAND_SLUGS = members.map((m) => m.slug)
export const BAND_COLOURS = members.map((m) => m.color)

/** Rows nearer the stage than this (0 = stage, 1 = front) are the arena floor. */
export const ARENA_DEPTH = 0.4
const FLOOR_BAND = BAND_SLUGS.indexOf('chika')
/** The stands' colours, left to right: every band but the floor's. */
const STAND_BANDS = BAND_SLUGS.map((_, i) => i).filter((i) => i !== FLOOR_BAND)

export interface ArenaLight {
  x: number
  y: number
  /** Radius of the light, px; nearer rows are bigger. */
  size: number
  band: number
  row: number
  /** 0 at the stage, 1 at the front row: drives the switch-on wave and the sway. */
  depth: number
  phase: number
}

function jitter(n: number) {
  const v = Math.sin(n * 12.9898) * 43758.5453
  return v - Math.floor(v)
}

const ROWS = 24

/** How tall the front of the stage is, and the open floor kept between it and the first row (shares of the hall's height). */
export const STAGE_FOOT = 0.045
export const PIT = 0.035

/** Where the crowd begins: nobody's penlight reaches the stage, even pushed up on a call. */
export const crowdTop = (stageY: number) => stageY + STAGE_FOOT + PIT

/** Half-width and depth of the row at depth t (0 = stage, 1 = front), px. Rows spread faster towards the viewer: perspective. */
export const rowRadii = (w: number, h: number, stageY: number, t: number): [number, number] => [
  w * (0.29 + t * t * 0.62 + t * 0.12),
  h * (1 - crowdTop(stageY)) * (0.05 + t * t * 1.0 + t * 0.12),
]

/**
 * Penlights on rows of half-ellipses opening out from the stage towards the viewer,
 * all of them below its front (crowdTop). Deterministic, so every render is the same crowd.
 */
export function arenaLights(w: number, h: number, stageY: number): ArenaLight[] {
  const cx = w / 2
  const cy = h * crowdTop(stageY)
  const out: ArenaLight[] = []
  let n = 0
  for (let r = 0; r < ROWS; r++) {
    const t = r / (ROWS - 1)
    const [rx, ry] = rowRadii(w, h, stageY, t)
    // Fewer per row on narrow screens, so the crowd is as dense (not 4× denser) on a phone.
    const count = Math.round((46 + t * 124) * Math.min(1, Math.max(0.22, w / 1440)))
    const size = Math.max(0.8, Math.min(w, 2600) / 1440) * (1.2 + t * t * 5.6)
    for (let i = 0; i < count; i++) {
      n++
      // Angle across the front of the stage: 0 = far left, π = far right.
      const a = 0.08 + ((i + 0.5 + (jitter(n) - 0.5) * 0.95) / count) * (Math.PI - 0.16)
      const x = cx - rx * Math.cos(a)
      const y = cy + ry * Math.sin(a) + (jitter(n + 3) - 0.5) * size * 3.4
      if (y > h + 20 || x < -20 || x > w + 20) continue
      out.push({
        x,
        y: Math.max(cy, y),
        size,
        band: 0,
        row: r,
        depth: t,
        phase: jitter(n + 7) * Math.PI * 2,
      })
    }
  }
  // The arena floor is all mikan. The stands are fan-shaped slices seen from the stage:
  // sliced by the angle each light makes on screen, in eight equal shares of the stand
  // lights actually visible, so every colour gets its part however wide the screen is.
  const angle = (l: ArenaLight) => Math.atan2(l.y - cy + 1, l.x - cx)
  const stands = out.filter((l) => l.depth >= ARENA_DEPTH)
  for (const l of out) if (l.depth < ARENA_DEPTH) l.band = FLOOR_BAND
  const order = [...stands].sort((p, q) => angle(q) - angle(p)) // left (≈π) to right (≈0)
  order.forEach((l, i) => {
    l.band = STAND_BANDS[Math.min(7, Math.floor((i / order.length) * 8))]!
  })
  return out
}


/** Screen angle of a light about the stage centre (as the stands are sliced above). */
export const lightAngle = (l: ArenaLight, w: number, h: number, stageY: number) => Math.atan2(l.y - h * crowdTop(stageY) + 1, l.x - w / 2)

/**
 * The seven edges between the eight stand colours, as screen angles about the stage
 * centre, left to right (descending): where the hall's coloured haze changes colour.
 */
export function sectorBounds(lights: ArenaLight[], w: number, h: number, stageY: number): number[] {
  const out: number[] = []
  for (let b = 1; b < 8; b++) {
    const mine = lights.filter((l) => l.band === b && l.depth >= ARENA_DEPTH).map((l) => lightAngle(l, w, h, stageY))
    const next = lights.filter((l) => l.band === b + 1 && l.depth >= ARENA_DEPTH).map((l) => lightAngle(l, w, h, stageY))
    out.push(mine.length && next.length ? (Math.min(...mine) + Math.max(...next)) / 2 : 0)
  }
  return out
}
