import { useCallback, useRef, useState } from 'react'
import { m as motion, useScroll, useTransform } from 'motion/react'
import { members } from '../../content/members'
import { BELOW, easeOut, MOON, SUN } from './evening'
import { SeaCanvas } from '../sea/SeaCanvas'
import { glitter, SEA_VIEW, SKY_VIEW, stars, swell, VIEW } from './scene'
import { prefersReducedMotion } from '@shared/lib/motionPref'
import { useT } from '../../i18n'
import { Blade } from '../rainbow/Blade'

const SKY = ['#ffd9a3', '#ffc685', '#ff9a52', '#b44a6a', '#2a2350', '#0b1220', '#0a1428', '#000000']
const STOPS = [0, 0.1, 0.2, 0.3, 0.42, 0.54, 0.78, 1]

const STARS = stars()
const SWELL = swell()
const LIGHT = glitter()
const lightBox = 'absolute inset-y-0 left-1/2 h-full w-[calc(min(34vw,25svh,240px)*4.4)] -translate-x-1/2'

/** One band of light on the water: two layers of glints, flickering in turn (opacity only). */
function Glints({ band }: { band: number }) {
  return LIGHT[band]!.map((d, i) => (
    <svg key={i} viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} preserveAspectRatio="none" className={`${lightBox} ${i ? 'shimmer-b' : 'shimmer-a'}`} style={{ animationDelay: `${-(band * 0.7 + i * 1.1)}s` }}>
      <path d={d} fill="currentColor" />
    </svg>
  ))
}

/**
 * Sunset over Uchiura, scrubbed by scroll: the sky runs late-afternoon light → mikan → violet →
 * night as the sun sinks into the sea, its last glow along the horizon; once it is gone and the stars are out the moon rises, amber
 * at the horizon and silver above it, laying her light across the water, and nine penlights
 * come on along the shore. Reduced motion gets a short static band.
 */
export function Dusk() {
  const t = useT()
  const [still] = useState(prefersReducedMotion)
  const ref = useRef<HTMLElement>(null)
  // Once the three.js scene shows, the drawn one under it is put away.
  const [live, setLive] = useState(false)
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const look = useCallback(() => ({ at: 'evening' as const, p: p.get() }), [p])
  const sky = useTransform(p, STOPS, SKY)
  const sunY = useTransform(p, [0, SUN.down], [`${SUN.from}svh`, `${BELOW}svh`])
  const sunColor = useTransform(p, [0, 0.22, SUN.down], ['#ffb35c', '#ff7a3d', '#e8553f'])
  const moonY = useTransform(p, [MOON.rise, MOON.up], [`${BELOW}svh`, '0svh'], { ease: easeOut })
  // Opacity ramps carry explicit end stops (not just two): with only two, Motion hands the ramp
  // to the browser's scroll timeline, which mis-mapped it here (the stars and penlights faded
  // in and then out again as the sunset finished). With the stops spelled out it stays correct.
  const moonWarm = useTransform(p, [0, MOON.rise, MOON.up - 0.06, 1], [0.75, 0.75, 0, 0])
  const haloOpacity = useTransform(p, [0, MOON.rise, MOON.up, 1], [0, 0.25, 1, 1])
  const starsOpacity = useTransform(p, [0, 0.32, 0.56, 1], [0, 0, 0.9, 0.9])
  const swellOpacity = useTransform(p, [0, 0.25, 0.56, 1], [0.55, 0.3, 0.2, 0.2])
  // The last light lies along the horizon, and stays a while after the sun has gone.
  const glowOpacity = useTransform(p, [0, 0.14, 0.3, SUN.down + 0.1, 1], [0.2, 0.8, 1, 0, 0])
  const seaDrift = useTransform(p, [0, 1], ['2%', '-2%'])
  const sunGlint = useTransform(p, [0, 0.08, 0.24, SUN.down, 1], [0, 0, 0.95, 0, 0])
  // The moon's light reaches across the water as she climbs: faint at first, down to the shore at the top.
  const climb = MOON.up - MOON.rise
  const reach = (from: number, to: number) => [0, MOON.rise + climb * from, MOON.rise + climb * to, 1]
  const moonFar = useTransform(p, reach(0.04, 0.4), [0, 0, 1, 1])
  const moonMid = useTransform(p, reach(0.25, 0.7), [0, 0, 1, 1])
  const moonNear = useTransform(p, reach(0.5, 1), [0, 0, 1, 1])
  const lightsOpacity = useTransform(p, [0, MOON.up + 0.02, 0.94, 1], [0, 0, 1, 1])
  const seaColor = useTransform(p, [0, 0.18, 0.34, 0.5, MOON.up, 1], ['#9cc9e2', '#5e8fb8', '#33284f', '#0a1120', '#0c1a30', '#020407'])

  // No line over the scene: the sunset and the moonrise say it. The heading is for screen readers.
  const copy = <h2 className="sr-only">{t('dusk.line')}</h2>

  if (still) {
    return (
      <section
        ref={ref}
        data-testid="dusk"
        data-static="true"
        className="relative py-32 text-moon"
        style={{ background: `linear-gradient(180deg in oklab, ${SKY.join(', ')})` }}
      >
        {copy}
      </section>
    )
  }

  return (
    <section ref={ref} data-testid="dusk" data-static="false" className="relative h-[200svh] md:h-[250svh]">
      {/* Once the 3D evening covers the box, its colour stops following the scroll (no full-screen repaint per frame). */}
      <motion.div style={{ background: live ? '#000' : sky }} className="sticky top-0 flex h-svh items-center justify-center overflow-hidden">
        {/* The drawn evening: what shows until (or where) the 3D one can't. */}
        {!live && <>
        {/* The glow along the horizon: yellow low down, rose above it, widest around the sun. */}
        <motion.div aria-hidden="true" style={{ opacity: glowOpacity }} className="absolute inset-x-0 top-0 h-[66svh] bg-[radial-gradient(ellipse_60%_55%_at_50%_100%,rgba(255,214,130,0.85),rgba(255,150,90,0.35)_50%,transparent),linear-gradient(to_top,rgba(255,176,96,0.6),rgba(255,130,120,0.22)_35%,transparent_70%)]" />
        {/* Stars come out as the sky darkens, in two layers that twinkle in turn. */}
        <motion.div aria-hidden="true" style={{ opacity: starsOpacity }} className="absolute inset-x-0 top-0 h-[66svh] text-[#eef2ff]">
          {STARS.map((d, i) => (
            <svg key={i} viewBox={`0 0 ${SKY_VIEW.w} ${SKY_VIEW.h}`} preserveAspectRatio="xMidYMax slice" className={`absolute inset-0 size-full ${i ? 'twinkle-b' : 'twinkle-a'}`}>
              <path d={d} fill="currentColor" />
            </svg>
          ))}
        </motion.div>
        {/* The sun goes down behind the horizon (clipped at 66%); when it has gone, the moon comes up. */}
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[66svh] overflow-hidden">
          <motion.div
            data-testid="dusk-sun"
            style={{ y: sunY, background: sunColor }}
            className="absolute inset-x-0 top-[12svh] mx-auto size-[min(38vw,42svh,380px)] rounded-full will-change-transform"
          >
            <span className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_50%_42%,rgba(255,246,214,0.75),rgba(255,226,160,0.25)_55%,transparent_75%)]" />
          </motion.div>
          <motion.div data-testid="dusk-moon" style={{ y: moonY }} className="absolute inset-x-0 top-[9svh] mx-auto size-[min(34vw,25svh,240px)] will-change-transform">
            <motion.div style={{ opacity: haloOpacity }} className="absolute -inset-[90%] rounded-full bg-[radial-gradient(closest-side,rgba(200,218,255,0.34),rgba(150,180,240,0.12)_55%,transparent)]" />
            {/* Seas of the moon: a few soft grey patches, then the light from one side. */}
            <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_34%_36%,rgba(140,150,175,0.42),transparent_17%),radial-gradient(circle_at_52%_27%,rgba(140,150,175,0.34),transparent_13%),radial-gradient(circle_at_62%_48%,rgba(140,150,175,0.3),transparent_16%),radial-gradient(circle_at_40%_64%,rgba(140,150,175,0.26),transparent_14%),radial-gradient(circle_at_40%_38%,#fffdf4,#eef1f6_62%,#c9d2e4)]" />
            <motion.div style={{ opacity: moonWarm }} className="absolute inset-0 rounded-full bg-[#ffb469]" />
          </motion.div>
        </div>
        <motion.div aria-hidden="true" style={{ background: seaColor }} className="absolute inset-x-0 bottom-0 h-[34svh]" />
        {/* The swell, and first the sun's, then the moon's light laid across it. */}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[34svh] overflow-hidden">
          {/* Deeper water towards the viewer. */}
          <div className="absolute inset-0 bg-gradient-to-b from-white/10 via-transparent to-[#04101f]/45" />
          <motion.div style={{ opacity: swellOpacity, x: seaDrift }} className="absolute inset-y-0 -inset-x-[5%] text-[#dcebff]">
            {SWELL.map((d, i) => (
              <svg key={i} viewBox={`0 0 ${SEA_VIEW.w} ${SEA_VIEW.h}`} preserveAspectRatio="xMidYMin slice" className={`absolute inset-0 size-full ${i ? 'shimmer-b' : 'shimmer-a'}`} style={{ animationDuration: i ? '5.2s' : '6.4s' }}>
                <path d={d} fill="currentColor" />
              </svg>
            ))}
          </motion.div>
          <motion.div style={{ opacity: sunGlint, color: sunColor }} className="absolute inset-0">
            {LIGHT.map((_, i) => <Glints key={i} band={i} />)}
          </motion.div>
          <div data-testid="dusk-moonlight" className="absolute inset-0 text-[#f3f6ff]">
            {/* The sheen the glints sit in: brightest at the horizon under the moon, then down the path. */}
            <motion.div style={{ opacity: moonFar }} className={`${lightBox} bg-[radial-gradient(ellipse_34%_16%_at_50%_0%,rgba(226,235,255,0.75),transparent),radial-gradient(ellipse_50%_55%_at_50%_0%,rgba(170,196,250,0.3),transparent)]`} />
            <motion.div style={{ opacity: moonNear }} className={`${lightBox} bg-[radial-gradient(ellipse_26%_100%_at_50%_0%,rgba(190,210,255,0.34),transparent)]`} />
            {[moonFar, moonMid, moonNear].map((o, i) => (
              <motion.div key={i} style={{ opacity: o }} className="absolute inset-0"><Glints band={i} /></motion.div>
            ))}
          </div>
        </div>
        <div aria-hidden="true" className="absolute inset-x-0 top-[66svh] h-px bg-moon/30" />
        </>}
        <SeaCanvas name="evening" look={look} onShow={setLive} />
        {/* Nine penlights come on along the shore: the crowd is arriving. */}
        <motion.div aria-hidden="true" style={{ opacity: lightsOpacity }} className="absolute inset-x-0 top-[70%] flex justify-center gap-[3vw]">
          {members.map((m) => (
            <Blade key={m.num} color={m.color} className="h-14 w-auto [--glow-far:10px] [--glow-near:5px] md:h-20" />
          ))}
        </motion.div>
        {copy}
        {/* A way past the sunset for anyone who'd rather not scroll through it. */}
        <a
          href="#music"
          className="absolute bottom-6 right-5 z-20 inline-flex min-h-11 items-center border border-moon/40 bg-night/75 px-4 text-sm text-moon transition-colors hover:border-moon md:bottom-8 md:right-10"
        >
          {t('dusk.skip')}
        </a>
      </motion.div>
    </section>
  )
}
