import { BAND_SLUGS } from './arena'
import type { Crowd } from './crowd'
import { arenaAt, pulseAt, standsLitAt } from './encore'
import { encoreTime, replayFader } from './loop'

/** What the hall is doing at one moment. The flat hall and the 3D one are drawn from the same numbers. */
export interface HallFrame {
  /** Seconds; runs on. */
  time: number
  /** 0..1: how far the house lights are up. */
  light: number
  /** 0..1: the arena floor in mikan. */
  arena: number
  /** 0..8: stand colours called so far. */
  stands: number
  /** The focused member's colour band, -1 for none. */
  focus: number
  beatPulse: number
  swing: number
  beat: number
  /** 0..1: the crowd pushing its penlights up on a call. */
  pulse: number
  stageY: number
  narrow: boolean
}

/** Returns the hall's state at any frame: house lights, colours called so far, the crowd's sway. */
export function hallFrames(
  s: { startedAt: number | null; focus: string | null },
  { crowd, still, stageY, narrow }: { crowd: Crowd; still: boolean; stageY: number; narrow: boolean },
) {
  const fader = replayFader()
  let lightUp = 0
  let last = -1
  return (now: number): HallFrame => {
    const t = encoreTime(s.startedAt, now, still)
    const c = crowd.sample(now)
    // The house lights come up with the penlights, and go down for a replay.
    const target = t >= 0 ? 1 : 0.25
    const dt = last < 0 ? 1 : Math.min(0.1, Math.max(0, now - last) / 1000)
    last = now
    lightUp = still ? target : lightUp + (target - lightUp) * Math.min(1, dt * 1.5)
    // On a replay the old colours fade out rather than snapping off.
    const old = fader(s.startedAt, now)
    const mix = (v: number, done: number) => v + (done - v) * old
    return {
      time: still ? 0 : now / 1000,
      light: lightUp,
      arena: mix(arenaAt(t), 1),
      stands: mix(standsLitAt(t), 8),
      focus: s.focus ? BAND_SLUGS.indexOf(s.focus) : -1,
      beatPulse: still ? 0 : c.beatPulse,
      swing: still ? 0 : c.swing,
      beat: c.phase,
      pulse: still ? 0 : pulseAt(t),
      stageY,
      narrow,
    }
  }
}
