import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { AnimatePresence, m as motion } from 'motion/react'
import { DUR, EASE } from '../../motion/tokens'
import { releases } from '../../content/discography'
import { pick } from '../../content/types'
import { onColor } from '../../lib/color'
import { PauseIcon, PlayIcon } from '../../lib/icons'
import { SectionHeading } from '../../lib/SectionHeading'
import { CdStage } from './CdStage'
import { usePlayer } from '../../store/player'
import { useLang } from '../../store/lang'
import { useT } from '../../i18n'

const code = (i: number) => `M${String(i + 1).padStart(2, '0')}`

/** The discography as the night's setlist: a LIVE strip, the cover on stage, the running order beside it. */
export function Discography() {
  const t = useT()
  const lang = useLang((s) => s.lang)
  const [sel, setSel] = useState(0)
  const { playingIndex, status } = usePlayer(useShallow((s) => ({ playingIndex: s.index, status: s.status })))
  const rowRefs = useRef<(HTMLButtonElement | null)[]>([])
  // The song on air, if any. Its row opens when it comes on (also when the player moves on by
  // itself), and its CD stays on stage while you look through the others.
  const onAirIndex = releases[playingIndex] && status !== 'idle' && status !== 'error' ? playingIndex : null
  useEffect(() => {
    if (onAirIndex !== null) setSel(onAirIndex)
  }, [onAirIndex])
  const stage = onAirIndex ?? sel
  const r0 = releases[stage]!

  const onKey = (e: KeyboardEvent, i: number) => {
    const d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
    if (!d) return
    e.preventDefault()
    const n = (i + d + releases.length) % releases.length
    setSel(n)
    rowRefs.current[n]?.focus()
  }

  return (
    <section id="music" className="relative scroll-mt-14 bg-night pb-12 text-moon md:pb-16">
      <div className="mx-auto max-w-[1440px] px-5 pt-32 md:px-10">
        <SectionHeading title="disc.h2" lead="disc.lead" />
        <div className="mt-16 grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          {/* The stage: the song on air as a CD, its disc spinning while it plays; the selected one when nothing is on. */}
          <div data-testid="setlist-stage" className="relative lg:sticky lg:top-24 lg:self-start" style={{ '--accent': r0.accent } as CSSProperties}>
            <div className="relative mx-auto aspect-square w-full max-w-[520px]">
              <CdStage
                id={r0.id}
                cover={r0.cover}
                alt={t('disc.cover', { title: r0.title })}
                spinning={onAirIndex !== null && status === 'playing'}
                className="absolute inset-[4%]"
              />
            </div>
          </div>

          <ol className="border-t border-wire">
            {releases.map((r, i) => {
              const open = i === sel
              const onAir = onAirIndex === i
              const playing = playingIndex === i && status === 'playing'
              return (
                <li key={r.id} className="border-b border-wire" style={{ '--accent': r.accent } as CSSProperties}>
                  <button
                    ref={(el) => {
                      rowRefs.current[i] = el
                    }}
                    type="button"
                    aria-expanded={open}
                    aria-controls={`setlist-${r.id}`}
                    onClick={() => setSel(i)}
                    onKeyDown={(e) => onKey(e, i)}
                    className={`group grid w-full grid-cols-[2.25rem_2.75rem_1fr_auto] items-center gap-x-3 sm:grid-cols-[3.5rem_2.75rem_1fr_auto] sm:gap-x-4 py-4 text-left transition hover:bg-night-2 ${open ? 'bg-night-2' : ''}`}
                  >
                    <span className={`tabular-nums text-sm ${onAir || open ? 'text-[var(--accent)]' : 'text-mono'}`}>
                      {code(i)}
                    </span>{' '}
                    <img src={r.cover} alt="" loading="lazy" className="size-11 object-cover grayscale transition group-hover:grayscale-0" style={open ? { filter: 'none' } : undefined} />
                    <span className="min-w-0">
                      <span lang="ja" className="block text-base font-bold leading-snug [overflow-wrap:anywhere] sm:text-lg md:text-xl">{r.titleJp}</span>
                      {r.title !== r.titleJp && <>{' '}<span className="mt-0.5 block tabular-nums text-sm text-mono">{r.title}</span></>}
                      {onAir && (
                        <span className="mt-2 inline-flex items-center gap-2 tabular-nums text-sm text-[var(--accent)]">
                          {/* Equaliser: bounces while playing, holds still when paused or motion is reduced. */}
                          <span data-testid="eq" aria-hidden="true" className="flex h-3.5 items-end gap-[3px]">
                            {[0, 0.25, 0.5].map((d) => (
                              <span
                                key={d}
                                className={`block h-full w-[3px] origin-bottom bg-[var(--accent)] ${playing ? 'eq-bar' : 'scale-y-50'}`}
                                style={{ animationDelay: `${-d}s` }}
                              />
                            ))}
                          </span>
                          {' '}{t('np.onAir')}
                        </span>
                      )}
                    </span>{' '}
                    <span className="pr-3 tabular-nums text-sm text-mono">{r.year}</span>
                  </button>
                  {/* Rows slide open and closed; the content fades in just behind the height. */}
                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div
                        key="panel"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ height: { duration: DUR.base, ease: EASE }, opacity: { duration: DUR.quick, ease: EASE } }}
                        className="overflow-hidden"
                      >
                        <div id={`setlist-${r.id}`} className="pb-6 pl-3 pr-3 sm:pl-[4.5rem]">
                          <p className="tabular-nums text-sm text-mono">{pick(r.kind, lang)}</p>
                          <p data-testid="release-blurb" className="mt-2 max-w-[52ch] leading-relaxed">{pick(r.blurb, lang)}</p>
                          <button
                            type="button"
                            aria-label={playing ? t('np.pause') : t('disc.playThis', { title: r.title })}
                            onClick={() =>
                              playingIndex === i && status !== 'error' ? usePlayer.getState().toggle() : usePlayer.getState().playAt(i)
                            }
                            style={{ color: onColor(r.accent) }}
                            className="mt-5 inline-flex min-h-11 items-center gap-3 bg-[var(--accent)] px-5 py-2.5 tabular-nums text-sm font-bold transition hover:brightness-110"
                          >
                            {playing ? <PauseIcon /> : <PlayIcon />}
                            {playing ? t('np.pause') : t('np.play')}
                          </button>
                          <p className="mt-3 max-w-[52ch] tabular-nums text-sm text-mono">{t('np.previewNote')}</p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              )
            })}
          </ol>
        </div>
      </div>
    </section>
  )
}
