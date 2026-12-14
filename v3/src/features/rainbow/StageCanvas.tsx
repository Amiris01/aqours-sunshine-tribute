import { useCallback, useEffect, useRef, useState } from 'react'
import { arenaLights, sectorBounds, STAGE_FOOT } from './arena'
import { createGlStage, type GlStage } from './stageGl'
import { whenIdle } from '../../lib/whenIdle'
import { hallFrames } from './hallFrame'
import { runCanvasLoop } from './loop'
import { SeaCanvas } from '../sea/SeaCanvas'
import { bufferDpr, STAGE_SCALE } from './resolution'
import { stagePlan } from './stagePlan'
import type { Crowd } from './crowd'

interface Props {
  startedAt: number | null
  focus: string | null
  stageY: number
  narrow: boolean
  still: boolean
  crowd: Crowd
  className?: string
}

/** Without WebGL: the old CSS rig (spotlights and the screen's blue). */
function Fallback({ lit, stageY }: { lit: boolean; stageY: number }) {
  return (
    <div data-testid="stage-fallback" aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
      <div
        className={`absolute inset-0 mix-blend-screen transition-opacity duration-[1600ms] ${lit ? 'opacity-100' : 'opacity-30'} bg-[conic-gradient(from_160deg_at_18%_-6%,transparent_0deg,rgba(232,236,242,0.13)_10deg,transparent_22deg),conic-gradient(from_178deg_at_82%_-6%,transparent_0deg,rgba(232,236,242,0.13)_10deg,transparent_22deg),conic-gradient(from_172deg_at_50%_-10%,transparent_0deg,rgba(255,149,71,0.16)_8deg,transparent_16deg)]`}
      />
      <div
        className={`absolute inset-x-[14%] top-0 transition-opacity duration-[1600ms] ${lit ? 'opacity-60' : 'opacity-10'}`}
        style={{ height: `${stageY * 100}%`, background: '#12407a', maskImage: 'linear-gradient(to bottom, transparent, black 55%, transparent)', WebkitMaskImage: 'linear-gradient(to bottom, transparent, black 55%, transparent)', filter: 'blur(28px)' }}
      />
    </div>
  )
}

/**
 * The hall behind and around the crowd: rig, beams, the main screen and the penlights'
 * glow in the air. Decorative.
 */
export function StageCanvas({ startedAt, focus, stageY, narrow, still, crowd, className = '' }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [noGl, setNoGl] = useState(false)
  const state = useRef({ startedAt, focus, redraw: () => {} })
  // What the hall is doing at any moment: this flat hall and the 3D one are drawn from the same numbers.
  const frames = useRef(hallFrames(state.current, { crowd, still, stageY, narrow }))
  const look = useCallback((now: number) => ({ at: 'hall' as const, frame: frames.current(now) }), [])
  // Once the 3D hall shows, this one is put away.
  const [live, setLive] = useState(false)

  useEffect(() => {
    const s = state.current
    s.startedAt = startedAt
    s.focus = focus
    if (still) s.redraw()
  }, [startedAt, focus, still])

  useEffect(() => {
    frames.current = hallFrames(state.current, { crowd, still, stageY, narrow })
    const canvas = ref.current
    if (!canvas) return
    // Set up while the page is idle, off the main thread where possible (linkProgram.ts):
    // this section is the last on the page, and nobody should wait for it at the top.
    const abort = new AbortController()
    let stop = () => {}
    const s = state.current
    const start = (gl: GlStage) => {
      let w = 0
      let h = 0
      const loop = runCanvasLoop(canvas, {
        tier: gl.tier,
        gl: gl.gl,
        still,
        resize: (quality) => {
          w = canvas.clientWidth
          h = canvas.clientHeight
          const dpr = bufferDpr(w, h, gl.tier) * quality * STAGE_SCALE[gl.tier]
          canvas.width = Math.max(1, Math.round(w * dpr))
          canvas.height = Math.max(1, Math.round(h * dpr))
          gl.resize(w, h, stageY, narrow, sectorBounds(arenaLights(w, h, stageY), w, h, stageY))
        },
        draw: (now) => gl.draw(frames.current(now)),
        dispose: () => gl.dispose(),
      })
      s.redraw = loop.redraw
      stop = loop.stop
    }
    whenIdle(async () => {
      if (abort.signal.aborted) return
      const gl = await createGlStage(canvas, abort.signal)
      if (abort.signal.aborted) gl?.dispose()
      else if (gl) start(gl)
      else setNoGl(true)
    })
    return () => {
      abort.abort()
      stop()
      s.redraw = () => {}
    }
  }, [stageY, narrow, still, crowd])

  // The front of the stage; the 3D hall has its own.
  const side = `${(0.5 - stagePlan(narrow).half) * 100}%`
  const front = <div aria-hidden="true" className="absolute z-0 bg-[#0c0e13]" style={{ left: side, right: side, top: `${stageY * 100}%`, height: `${STAGE_FOOT * 100}%` }} />
  if (noGl) return <><Fallback lit={startedAt !== null} stageY={stageY} />{front}</>
  return (
    <>
      {/* Out of the layout, not just out of sight: that also stops its loop. */}
      <canvas ref={ref} data-testid="stage-light" aria-hidden="true" className={className} style={live ? { display: 'none' } : undefined} />
      {!live && front}
      {!still && <SeaCanvas name="hall" look={look} onShow={setLive} className="z-0" />}
    </>
  )
}
