import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { m as motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { useT } from '../../i18n'
import { asset } from '../../lib/asset'
import { renderRich } from '../../lib/richText'
import { FaceGroup, DAY_NARROW, DAY_WIDE } from './FaceGroup'
import { NowPlayingCard } from './NowPlayingCard'
import { Sea } from './Sea'
import { SeaCanvas } from '../sea/SeaCanvas'
import { usePlayer } from '../../store/player'
import { heroSunBox } from '../sea/morning'

/**
 * Morning in Uchiura, and the page's one opening moment: the sun comes up out of the
 * bay, then the Aqours logo, and the nine stand on the beach in front of the sea.
 */
export function Hero() {
  const t = useT()
  const reduce = useReducedMotion() ?? false
  const ref = useRef<HTMLElement>(null)
  // Once the three.js bay shows, the drawn sun and sea under it are put away.
  const [live, setLive] = useState(false)
  // The player bar docks at the bottom once music starts; the corner card steps up above it.
  const barUp = usePlayer((s) => s.index >= 0 && !s.minimized)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const look = useCallback(() => ({ at: 'morning' as const, p: scrollYProgress.get() }), [scrollYProgress])
  // The girls and the sun drift a little as you leave; the logo stays put.
  const crowdY = useTransform(scrollYProgress, [0, 1], ['0%', reduce ? '0%' : '-10%'])
  const sunY = useTransform(scrollYProgress, [0, 1], ['0%', reduce ? '0%' : '60%'])
  // The sun's place is worked out from the hero's size, clear of both logos (see heroSunBox).
  const [sun, setSun] = useState<{ left: number; top: number; size: number } | null>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const fit = () => setSun(heroSunBox(el.clientWidth, el.clientHeight))
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <section
      ref={ref}
      id="top"
      className="relative h-svh min-h-[640px] overflow-hidden bg-[linear-gradient(to_bottom_in_oklab,var(--color-sky),var(--color-haze)_58%)] text-ink"
    >
      {/* The sun, rising out of the bay on arrival (behind the sea), then drifting with the scroll. */}
      <motion.div
        style={{ y: sunY, visibility: live || !sun ? 'hidden' : undefined, left: sun?.left, top: sun?.top, width: sun?.size, height: sun?.size }}
        className="absolute z-0 will-change-transform"
      >
        <div
          aria-hidden="true"
          data-testid="sun"
          style={{ '--rise': '150%', '--dur': '1.6s' } as CSSProperties}
          className="rise-only size-full rounded-full bg-[#ffb067]"
        />
      </motion.div>

      {/* Where sky meets sea: on phones just above the two-row line-up (so the sea shows
          between the tagline and their heads), on wide screens behind their shoulders. */}
      <Sea className={`absolute inset-x-0 bottom-0 top-[47%] z-[1] wide:top-[60%] ${live ? 'invisible' : ''}`} />
      {!reduce && <SeaCanvas name="morning" look={look} onShow={setLive} className="z-[1]" />}

      <div className="relative z-30 mx-auto flex max-w-[1440px] items-start justify-end px-5 pt-20 md:px-10">
        <img src={asset(t('hero.seriesLogo'))} alt={t('hero.seriesLogoAlt')} className="hidden h-12 w-auto md:block" />
      </div>

      {/* The group's own logo, coming up out of the bay after the sun. */}
      <h1 className="absolute inset-x-0 top-[17%] z-[2] mx-auto w-[78vw] select-none tall:top-[10%] tall:w-[74vw] wide:top-[max(13%,6.5rem)] wide:w-[min(46vw,66svh)]">
        <img
          src={asset('assets/logo/aqours-logo-2038.webp')}
          srcSet={`${asset('assets/logo/aqours-logo.webp')} 900w, ${asset('assets/logo/aqours-logo-2038.webp')} 2038w`}
          sizes="(min-width: 768px) and (orientation: landscape) min(46vw, 66svh), (min-width: 768px) 74vw, 78vw"
          alt="Aqours"
          width={2038}
          height={760}
          fetchPriority="high"
          className="rise-in h-auto w-full"
          style={{ '--rise': '30%', '--dur': '1.1s', '--delay': '0.45s' } as CSSProperties}
        />
      </h1>

      {/* Under the name, on its centre line from tablets up (left on phones, clear of the sun), above the girls' heads: the line. The logo is
          0.373 as tall as it is wide, so its foot sits at top + 0.373 × width. */}
      <div className="absolute inset-x-0 top-[calc(17%+31vw)] z-20 mx-auto flex max-w-[1440px] flex-col items-start px-5 md:items-center md:text-center tall:top-[calc(10%+30vw)] wide:top-[calc(max(13%,6.5rem)+min(17.2vw,24.6svh)+0.5rem)] md:px-10">
        <p className="max-w-[22ch] font-display text-lead tall:text-3xl leading-tight [&:lang(ja)]:max-w-[12em]">
          {renderRich(t('hero.tagline'))}
        </p>
      </div>

      {/* The nine, on the beach: one row, every face clear (two rows on phones). */}
      <motion.div style={{ y: crowdY }} className="absolute inset-x-0 bottom-0 z-10 will-change-transform">
        {/* On short screens the row narrows so the heads stay below the line of text. */}
        <FaceGroup role="day" layout={DAY_WIDE} priority className="mx-auto hidden wide:block" style={{ width: 'min(100%, calc((100svh - 340px) * 2.3))' }} />
        <FaceGroup role="day" layout={DAY_NARROW} priority testId="lineup-narrow" className="mx-auto tall:w-[min(100%,calc((90svh-30vw-5rem)*1.04))] wide:hidden" />
      </motion.div>

      <NowPlayingCard className={`absolute left-5 z-30 transition-[bottom] duration-500 md:left-10 ${barUp ? 'bottom-[152px] md:bottom-24' : 'bottom-5 md:bottom-8'}`} />
    </section>
  )
}
