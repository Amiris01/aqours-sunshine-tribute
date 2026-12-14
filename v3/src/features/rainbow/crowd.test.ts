import { createCrowd, beatPhase, type Beat } from './crowd'

const idle: Beat = { playing: false, bpm: 0, offset: 0, position: 0 }

function run(beat: (now: number) => Beat, ms: number, from = 0) {
  let b = beat(from)
  const crowd = createCrowd(() => b)
  let s = crowd.sample(from)
  let at = from
  for (let i = 1; i <= Math.round((ms * 60) / 1000); i++) {
    at = from + (i * 1000) / 60
    b = beat(at)
    s = crowd.sample(at)
  }
  return { ...s, at }
}

it('sways gently while no song plays', () => {
  const s = run(() => idle, 3000)
  expect(s.swing).toBeCloseTo(0.1, 2)
  expect(s.beatPulse).toBe(0)
})

it('locks the sway to the playing song: widest on every beat', () => {
  // 120 bpm, first downbeat at 0.25 s; playback started at t = 0.
  const song = (now: number): Beat => ({ playing: true, bpm: 120, offset: 0.25, position: now / 1000 })
  const s = run(song, 6000)
  expect(s.swing).toBeGreaterThan(0.28)
  const expected = beatPhase(song(s.at))
  const diff = Math.atan2(Math.sin(s.phase - expected), Math.cos(s.phase - expected))
  expect(Math.abs(diff)).toBeLessThan(0.05)
})

it('eases into step instead of jumping', () => {
  const song = (now: number): Beat => ({ playing: now > 500, bpm: 182, offset: 0, position: now / 1000 + 37.3 })
  let b = song(0)
  const crowd = createCrowd(() => b)
  let prev = crowd.sample(0).phase
  for (let now = 1000 / 60; now < 3000; now += 1000 / 60) {
    b = song(now)
    const p = crowd.sample(now).phase
    // Never more than a fraction of a swing per frame.
    expect(Math.abs(p - prev)).toBeLessThan(0.5)
    prev = p
  }
})

it('returns the same sample for the same frame', () => {
  const crowd = createCrowd(() => idle)
  crowd.sample(0)
  const a = { ...crowd.sample(16) }
  expect(crowd.sample(16)).toEqual(a)
})
