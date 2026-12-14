import { usePlayer } from '../../store/player'

// How the hall moves, sampled once per frame and shared by every layer: the crowd
// sways its penlights side to side, one way per beat while a song plays (locked to the
// song's tempo and its first downbeat), slowly and gently while it doesn't.

export interface Beat {
  /** Playing, with a known tempo. */
  playing: boolean
  bpm: number
  /** Beat offset of the song's first downbeat, seconds. */
  offset: number
  /** Playback position estimate, seconds. */
  position: number
}

export interface CrowdSample {
  /** Sway phase, radians: one swing (half a cycle) per beat. */
  phase: number
  /** Sway amplitude, radians. */
  swing: number
  /** 0..1, peaks on each beat while playing. */
  beatPulse: number
}

const IDLE_RATE = Math.PI * 0.5 // a slow swing, ~4 s side to side and back
const IDLE_SWING = 0.1
const PLAY_SWING = 0.3

/** Wrap an angle to -π..π. */
const wrap = (a: number) => a - 2 * Math.PI * Math.floor((a + Math.PI) / (2 * Math.PI))

/** Beats elapsed, as a sway phase: the swing is at its widest on each beat. */
export const beatPhase = (b: Beat) => Math.PI * ((b.position - b.offset) * b.bpm / 60) + Math.PI / 2

export function createCrowd(read: () => Beat = readPlayer) {
  let last = -1
  let at = -1
  const s: CrowdSample = { phase: 0, swing: IDLE_SWING, beatPulse: 0 }
  return {
    /** The crowd at `now` (ms, a rAF timestamp); the same `now` gives the same sample. */
    sample(now: number): CrowdSample {
      if (now === at) return s
      const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, (now - last) / 1000))
      last = at = now
      const b = read()
      const play = b.playing && b.bpm > 0
      const rate = play ? (Math.PI * b.bpm) / 60 : IDLE_RATE
      s.phase += rate * dt
      if (play) {
        // Phase-lock to the song: close a little of the gap every frame, so a seek or a
        // new song eases into step instead of jumping.
        s.phase += wrap(beatPhase(b) - s.phase) * Math.min(1, dt * 4)
      }
      s.swing += ((play ? PLAY_SWING : IDLE_SWING) - s.swing) * Math.min(1, dt * 2)
      const target = play ? Math.abs(Math.sin(s.phase)) ** 14 : 0
      s.beatPulse += (target - s.beatPulse) * Math.min(1, dt * 18)
      return s
    },
  }
}

export type Crowd = ReturnType<typeof createCrowd>

// Spotify reports the position every so often; extrapolate between reports.
let lastPos = -1
let lastPosAt = 0
function readPlayer(): Beat {
  const p = usePlayer.getState()
  const track = p.index >= 0 ? p.queue[p.index] : undefined
  const now = performance.now()
  if (p.position !== lastPos) {
    lastPos = p.position
    lastPosAt = now
  }
  const playing = p.status === 'playing' && Boolean(track?.bpm)
  return {
    playing,
    bpm: track?.bpm ?? 0,
    offset: track?.beatOffset ?? 0,
    position: playing ? lastPos + (now - lastPosAt) / 1000 : lastPos,
  }
}
