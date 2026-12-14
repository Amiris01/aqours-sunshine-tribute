import { ARENA_DEPTH } from './arena'

// The encore at the Finale LoveLive! (lisani, Day 2 report): the hall calls "Aqours!" for
// an encore; the arena turns Chika's mikan orange and the stands split into the other
// eight colours in roll-call order from You — a nine-colour rainbow. Each colour lights
// here on its roll-call number (1 to 9), and the crowd answers "10!" (animatetimes).
// Times are ms since the hall came into view.

export const ENCORE = {
  /** Penlights switch on (white) in a wave from the stage to the front row. */
  wave: 1300,
  /** The three "Aqours!" calls. */
  calls: [1500, 2250, 3000] as const,
  /** "1": the arena turns mikan, rippling out from the stage over `arenaSpread`. */
  arena: 3800,
  arenaSpread: 650,
  /** "2".."9": one stand colour per count, with time to see each girl come up. */
  stands: 4550,
  standStep: 650,
  /** "10!": the crowd's answer; the rainbow is complete. */
  ten: 9900,
  /** How long one light takes to change colour. */
  fade: 280,
} as const

const CALL_MS = 620
const COUNT_MS = 560
const TEN_MS = 1100

/** How long a call stays up, ms. */
export const chantDuration = (call: string) => (call === 'Aqours!' ? CALL_MS : call === '10!' ? TEN_MS : COUNT_MS)

/** When a light of this band and depth takes its own colour (ms). */
export function switchAt(band: number, depth: number): number {
  if (band === 0 && depth < ARENA_DEPTH) return ENCORE.arena + (depth / ARENA_DEPTH) * ENCORE.arenaSpread
  return ENCORE.stands + (band - 1) * ENCORE.standStep
}

/** When the n-th count (1..9) is called: her colour lights and she comes up on stage. */
export const countAt = (n: number) => (n === 1 ? ENCORE.arena : ENCORE.stands + (n - 2) * ENCORE.standStep)

/** The call on screen at time t, or null. */
export function chantAt(t: number): string | null {
  if (!(t >= 0)) return null
  for (const c of ENCORE.calls) if (t >= c && t < c + CALL_MS) return 'Aqours!'
  for (let n = 1; n <= 9; n++) if (t >= countAt(n) && t < countAt(n) + COUNT_MS) return String(n)
  if (t >= ENCORE.ten && t < ENCORE.ten + TEN_MS) return '10!'
  return null
}

/** 0..1: how hard the crowd is pushing its penlights up right now (on each call and on "10!"). */
export function pulseAt(t: number): number {
  const hit = (start: number, len: number) => {
    const u = (t - start) / len
    return u < 0 || u > 1 ? 0 : Math.sin(Math.PI * Math.min(1, u * 1.6)) ** 2 * (1 - u * 0.4)
  }
  return Math.max(...ENCORE.calls.map((c) => hit(c, CALL_MS)), hit(ENCORE.ten, TEN_MS))
}

/** 0..8: how many stand colours have come on (fractional while one is changing). */
export function standsLitAt(t: number): number {
  let n = 0
  for (let b = 1; b < 9; b++) n += Math.min(1, Math.max(0, (t - switchAt(b, 1)) / ENCORE.fade))
  return n
}

/** 0..1: how far the arena floor has turned mikan. */
export function arenaAt(t: number): number {
  return Math.min(1, Math.max(0, (t - ENCORE.arena) / (ENCORE.arenaSpread + ENCORE.fade)))
}
