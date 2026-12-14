import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { useT } from '../../i18n'
import { prefersReducedMotion } from '../../lib/motionPref'
import { SectionHeading } from '../../lib/SectionHeading'
import { FaceGroup, STAGE_CUT, type GroupLayout } from '../day/FaceGroup'
import { ArenaCanvas } from './ArenaCanvas'
import { StageCanvas } from './StageCanvas'
import { Chant } from './Chant'
import { Confetti } from './Confetti'
import { createCrowd } from './crowd'
import { BAND_COLOURS, BAND_SLUGS } from './arena'
import { countAt, ENCORE } from './encore'
import { stagePlan } from './stagePlan'
import { Penlights } from './Penlights'
import { CloseUpScreens } from './CloseUpScreens'

/** Where the stage's front edge cuts a line-up, as a share of its width (the last slot is in the front row). */
const stageCut = (l: GroupLayout) => l.slots.at(-1)!.cy + l.slots.at(-1)!.fw * STAGE_CUT

// The encore waits until the hall is in front of you: most of it showing or, where it is
// taller than the screen (a phone on its side), most of the screen filled by it.
const IN_VIEW = 0.75
const STEPS = Array.from({ length: 21 }, (_, i) => i / 20)
function mostlyInView(e: IntersectionObserverEntry): boolean {
  if (!e.isIntersecting) return false
  const screen = e.rootBounds?.height ?? window.innerHeight
  return e.intersectionRatio >= IN_VIEW || e.intersectionRect.height >= IN_VIEW * screen
}

/** When the replay button comes up: the crowd's "10!" is over. */
const REPLAY_AT = ENCORE.ten + 1600

function useNarrow() {
  // Phones, and tablets held upright: the tall hall, with the nine in two rows.
  const q = '(max-width: 767px), (orientation: portrait)'
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches)
  useEffect(() => {
    const mq = window.matchMedia(q)
    const on = () => setNarrow(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return narrow
}

/**
 * The Finale's encore, seen from the stands: an empty stage in front of the big screen;
 * the hall calls "Aqours!", and on each number of the roll-call one colour lights in the
 * crowd and the girl it belongs to comes up on stage, until the Aqours Rainbow is whole. Hover a member's penlight to find her colour.
 */
export function Rainbow() {
  const t = useT()
  const ref = useRef<HTMLDivElement>(null)
  const [reduced] = useState(prefersReducedMotion)
  // When the encore began (performance.now()); null while the hall is still dark.
  const [startedAt, setStartedAt] = useState<number | null>(() => (reduced ? 0 : null))
  const [focus, setFocus] = useState<string | null>(null)
  const narrow = useNarrow()
  const crowd = useMemo(() => createCrowd(), [])
  const stageY = narrow ? 0.55 : 0.4
  const lit = startedAt !== null
  const plan = stagePlan(narrow)
  // Have the nine ready a little before the hall comes into view.
  const [near, setNear] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) {
        setNear(true)
        io.disconnect()
      }
    }, { rootMargin: '150% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (lit) return
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => {
      if (e && mostlyInView(e)) {
        setStartedAt(performance.now())
        io.disconnect()
      }
    }, { threshold: STEPS })
    io.observe(el)
    return () => io.disconnect()
  }, [lit])

  // Who is on stage: one more on each number, in roll-call order, as her colour lights.
  const [called, setCalled] = useState(reduced ? 9 : 0)
  useEffect(() => {
    if (startedAt === null || reduced) return
    setCalled(0)
    const ids = BAND_SLUGS.map((_, i) => window.setTimeout(() => setCalled(i + 1), startedAt + countAt(i + 1) - performance.now()))
    return () => ids.forEach((id) => window.clearTimeout(id))
  }, [startedAt, reduced])
  const up = useMemo(() => BAND_SLUGS.slice(0, called), [called])

  // Offer the replay once the encore has finished.
  const [done, setDone] = useState(false)
  useEffect(() => {
    setDone(false)
    if (startedAt === null || reduced) return
    const id = window.setTimeout(() => setDone(true), REPLAY_AT)
    return () => window.clearTimeout(id)
  }, [startedAt, reduced])

  return (
    // The menu's link skips the empty night above: it lands on the heading with the hall under it,
    // or on screens wider than tall past the heading (its padding, line and margin), with the hall filling the screen.
    <section id="rainbow" className="relative scroll-mt-[-8.5rem] overflow-hidden bg-night pb-16 pt-40 text-moon landscape:scroll-mt-[calc(-16.25rem-1.02*clamp(2.6rem,7vw,6rem))]">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <SectionHeading title="rainbow.h2" />
      </div>

      {/* As wide as the screen, as long as the whole hall fits under the top bar; smaller without a GPU. */}
      <div ref={ref} className="relative mx-auto mt-16 md:mt-24 aspect-[4/5] w-full max-w-[max(1600px,calc((100svh-3.5rem)*16/9))] [[data-gpu=low]_&]:max-w-[1360px] wide:aspect-[16/9]">
        {/* The hall: rig, beams, main screen, the penlights' glow in the air. */}
        <StageCanvas startedAt={startedAt} focus={focus} stageY={stageY} narrow={narrow} still={reduced} crowd={crowd} className="absolute inset-0 z-0 h-full w-full" />
        {/* The stands. */}
        <ArenaCanvas startedAt={startedAt} focus={focus} stageY={stageY} still={reduced} crowd={crowd} className="absolute inset-0 z-0 h-full w-full" />

        {/* Side screens with close-ups, as at a dome live (wide screens only). */}
        <CloseUpScreens focus={focus} up={up} still={reduced} className={`absolute inset-0 z-[4] hidden transition-opacity duration-1000 wide:block ${lit ? 'opacity-100' : 'opacity-60'}`} />

        {/* A spotlight from the rig in her colour as she comes up, and again while her penlight is hovered. */}
        {plan.places.map(({ slug, x }) => (
          <div
            key={slug}
            data-testid="spot"
            aria-hidden="true"
            data-up={up.includes(slug) ? 'true' : 'false'}
            data-focus={focus === slug ? 'true' : 'false'}
            className="stage-spot pointer-events-none absolute z-[5]"
            style={{ left: `${(x - plan.step * 1.6) * 100}%`, width: `${plan.step * 320}%`, top: '9%', bottom: `${(1 - stageY) * 100}%`, '--c': BAND_COLOURS[BAND_SLUGS.indexOf(slug)], '--open': narrow ? '10deg' : '20deg' } as CSSProperties}
          />
        ))}

        {/* The stage: cut only at its front edge, so the nine stand on it, unobstructed. */}
        <div
          data-testid="stage"
          // min-h-0: or the box grows to fit the whole line-up, and they float above the edge.
          className="absolute left-1/2 z-10 min-h-0 -translate-x-1/2 overflow-x-visible overflow-y-clip"
          style={{ bottom: `${(1 - stageY) * 100}%`, width: `${plan.width * 100}%`, aspectRatio: 1 / stageCut(plan.layout) }}
        >
          <FaceGroup role="stage" layout={plan.layout} up={up} eager={near} testId={narrow ? 'lineup-narrow' : 'lineup'} className="absolute inset-x-0 top-0" />
        </div>

        {/* The edge of the stage: under each girl, her colour from when she is up. */}
        <div
          data-testid="stage-edge"
          aria-hidden="true"
          className="absolute z-10 flex h-1.5 justify-center bg-[#2a2f3a]"
          style={{ top: `${stageY * 100}%`, left: `${(0.5 - plan.half) * 100}%`, right: `${(0.5 - plan.half) * 100}%` }}
        >
          {plan.places.map(({ slug }) => (
            <span
              key={slug}
              className="h-full transition-opacity duration-300"
              style={{ width: `${(plan.step / (2 * plan.half)) * 100}%`, background: BAND_COLOURS[BAND_SLUGS.indexOf(slug)], opacity: up.includes(slug) ? 1 : 0 }}
            />
          ))}
        </div>

        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-[3] h-[14%] bg-gradient-to-t from-night to-transparent" />

        {/* Where the screen is wider than the hall, its sides fall into the dark instead of being cut off. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 -left-px z-[3] hidden w-[7%] bg-gradient-to-r from-night to-transparent min-[1601px]:block" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 -right-px z-[3] hidden w-[7%] bg-gradient-to-l from-night to-transparent min-[1601px]:block" />

        {/* The calls, over the hall. */}
        {!reduced && <Chant startedAt={startedAt} className="absolute inset-x-0 bottom-[8%] z-20" style={{ top: `${stageY * 100 + 6}%` }} />}
        {/* Confetti on "10!". */}
        <Confetti startedAt={startedAt} stageY={stageY} still={reduced} className="pointer-events-none absolute inset-0 z-30 h-full w-full" />
        {/* In the hall, so you are looking at it when it starts again. Keyboard focus always shows it. */}
        {!reduced && (
          <button
            type="button"
            data-shown={done ? 'true' : 'false'}
            onClick={() => setStartedAt(performance.now())}
            className="press absolute inset-x-0 bottom-[4%] z-[31] mx-auto min-h-11 w-fit border border-moon/40 bg-night/85 px-5 py-2 text-sm text-moon !transition-[opacity,border-color,transform] !duration-500 hover:border-moon focus-visible:opacity-100 data-[shown=false]:pointer-events-none data-[shown=false]:[&:not(:focus-visible)]:opacity-0"
          >
            {t('rainbow.replay')}
          </button>
        )}
      </div>

      <div className="mx-auto mt-10 max-w-[1440px] px-5 md:px-10">
        <div className="flex flex-col items-start gap-4">
          <p className="max-w-[56ch] tabular-nums text-lg leading-relaxed text-moon">{t('rainbow.caption')}</p>
        </div>
      </div>
      <div className="mt-12">
        <Penlights onHover={setFocus} />
        {/* Only where there is no hover (touch screens): how the penlights answer a tap. */}
        <p className="mx-auto mt-2 max-w-6xl px-5 text-center text-sm text-mono [@media(hover:hover)]:hidden">{t('rainbow.tapHint')}</p>
      </div>
    </section>
  )
}
