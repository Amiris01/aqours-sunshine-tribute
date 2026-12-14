import { lazy, Suspense, useEffect, useRef } from 'react'
import { LazyMotion, MotionConfig } from 'motion/react'
import { useT } from './i18n'
import { useLang } from './store/lang'
import { usePlayer } from './store/player'
import { usePhaseObserver } from './lib/phase'
import { startDeepLinks } from './lib/deepLink'
import { startRenderSkip } from './lib/renderSkip'
import { ErrorBoundary } from './lib/ErrorBoundary'
import { SmoothScroll } from './features/layout/SmoothScroll'
import { TopBar } from './features/layout/TopBar'
import { Footer } from './features/layout/Footer'
import { Hero } from './features/day/Hero'
import { Statement } from './features/day/Statement'
import { Members } from './features/members/Members'
import { SubUnits } from './features/subunits/SubUnits'
import { Album } from './features/album/Album'
import { Dusk } from './features/dusk/Dusk'
import { Discography } from './features/music/Discography'
import { Journey } from './features/journey/Journey'
import { Rainbow } from './features/rainbow/Rainbow'
import { NowPlayingAnnouncer } from './features/music/NowPlayingAnnouncer'

// Split out of the entry chunk: the player (Radix Slider) until first play,
// Motion's animation features until after first paint.
const Player = lazy(() => import('./features/music/Player').then((mod) => ({ default: mod.Player })))
const loadMotionFeatures = () => import('./motion/features').then((mod) => mod.default)

/** A day in Uchiura that turns, through a scrolled sunset, into the night's live. */
export default function App() {
  const t = useT()
  const lang = useLang((s) => s.lang)
  const active = usePlayer((s) => s.index >= 0)
  const playerMounted = useRef(false)
  if (active) playerMounted.current = true
  const night = useRef<HTMLDivElement>(null)
  usePhaseObserver(night)

  // Shareable #member/<slug> and #card/<id> links; Back closes the overlay.
  useEffect(() => startDeepLinks(), [])
  // Off-screen sections skip rendering, so view transitions restyle only what is in view.
  useEffect(() => startRenderSkip(), [])

  useEffect(() => {
    document.title = t('meta.title')
    document.documentElement.lang = lang
  }, [t, lang])

  return (
    <LazyMotion features={loadMotionFeatures} strict>
      <MotionConfig reducedMotion="user">
        <SmoothScroll />
        <TopBar />
        <main>
          <Hero />
          <Statement />
          <Members />
          <SubUnits />
          <Album />
          <Dusk />
          <div ref={night} id="night" className="-mt-px theme-night bg-night">
            <Discography />
            <Journey />
            <Rainbow />
          </div>
        </main>
        <Footer />
        <NowPlayingAnnouncer />
        {playerMounted.current && (
          <ErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <Player />
            </Suspense>
          </ErrorBoundary>
        )}
      </MotionConfig>
    </LazyMotion>
  )
}
