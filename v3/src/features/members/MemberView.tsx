import { useEffect, useRef, useState, type CSSProperties } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { AnimatePresence, m as motion } from 'motion/react'
import { members, memberAssets } from '../../content/members'
import { cardsOf, cardSrc, featuredCard, setName, soloCardsOf, type Card } from '../../content/cards'
import { pick } from '../../content/types'
import { formatBirthday } from '../../lib/format'
import { ArrowIcon, CloseIcon } from '../../lib/icons'
import { useT, type Key } from '../../i18n'
import { useLang } from '../../store/lang'
import { useAlbum } from '../../store/album'
import { DUR, EASE } from '../../motion/tokens'
import { goToAlbum } from '../album/goToAlbum'
import { useSwipe } from '../../lib/useSwipe'
import { isMorphing } from '../../lib/morph'

interface Props {
  num: string | null
  onNavigate(num: string): void
  onClose(): void
  returnFocus(num: string): void
}

const navBtn = 'grid size-11 place-items-center border border-ink/30 bg-paper text-ink transition hover:border-ink'
const STRIP = 6

/** A member's spread in the magazine: her card art large on the left, her profile on the right. */
export function MemberView({ num, onNavigate, onClose, returnFocus }: Props) {
  const t = useT()
  const lang = useLang((s) => s.lang)
  const idx = num ? members.findIndex((m) => m.num === num) : -1
  const m = idx >= 0 ? members[idx] : undefined
  const lastNum = useRef<string | null>(null)
  if (num) lastNum.current = num
  // Set when she leaves through "See her cards": focus then goes to the album, not her page.
  const toAlbum = useRef(false)

  // Which way the visitor is moving through the nine: 1 = next, -1 = previous, 0 = just opened.
  const [dir, setDir] = useState(0)
  if (!num && dir !== 0) setDir(0)
  // The card shown large; resets to her signature card when the member changes.
  const [chosen, setChosen] = useState<{ num: string | null; card: Card | null }>({ num: null, card: null })
  const strip = m ? soloCardsOf(m.slug).slice(-STRIP) : []
  const shown = m ? (chosen.num === m.num && chosen.card) || featuredCard(m.slug) : undefined

  const go = (d: number) => {
    if (idx < 0) return
    setDir(d)
    onNavigate(members[(idx + d + members.length) % members.length]!.num)
  }
  // Phones scroll the page: a new member starts at the top, and swipe-down only closes from there.
  const page = useRef<HTMLDivElement>(null)
  useEffect(() => {
    page.current?.scrollTo?.({ top: 0 })
  }, [num])
  // Touch: swipe left/right through the nine, swipe down to close.
  const swipe = useSwipe({ onNext: () => go(1), onPrev: () => go(-1), onDown: () => (page.current?.scrollTop ?? 0) <= 0 && onClose() })

  return (
    <Dialog.Root open={Boolean(m)} onOpenChange={(open) => !open && onClose()}>
      <AnimatePresence>
        {m && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div className="fixed inset-0 z-50 bg-paper" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            </Dialog.Overlay>
            <Dialog.Content
              ref={page}
              forceMount
              aria-describedby={undefined}
              data-lenis-prevent
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') { e.preventDefault(); go(1) }
                if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1) }
              }}
              onCloseAutoFocus={(e) => {
                e.preventDefault()
                if (toAlbum.current) {
                  toAlbum.current = false
                  goToAlbum()
                } else if (lastNum.current) returnFocus(lastNum.current)
              }}
              {...swipe}
              style={{ '--c': m.color, touchAction: 'pan-y' } as CSSProperties}
              className="fixed inset-0 z-50 overflow-y-auto overscroll-contain text-ink outline-none md:overflow-hidden"
            >
              <Dialog.Close className={`${navBtn} fixed right-4 top-3 z-10 md:absolute`} aria-label={t('members.close')}>
                <CloseIcon />
              </Dialog.Close>
              {/* One page, no scrolling, from tablets up; phones scroll (a fixed-height picture, then her profile). Only clicks on this empty backdrop (not its children) close. */}
              <motion.div
                data-testid="member-backdrop"
                onClick={(e) => {
                  if (e.target === e.currentTarget) onClose()
                }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: 12 }}
                transition={{ duration: DUR.base, ease: EASE }}
                className="relative mx-auto grid min-h-dvh max-w-[1360px] content-start gap-6 p-4 pb-12 pt-16 md:h-dvh md:content-normal tall:grid-rows-[minmax(0,1fr)_auto] wide:grid-cols-[1.1fr_1fr] wide:grid-rows-1 wide:items-center md:gap-10 md:px-10 md:pb-8 wide:pt-8"
              >
                <div data-testid="member-stage" className="relative h-[min(52svh,440px)] min-h-0 md:h-auto wide:h-[min(84dvh,760px)]">
                  {/* The same page as her card, grown: paper, with her colour as the floor. */}
                  <span aria-hidden="true" className="absolute inset-0 bg-paper-2" />
                  <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[46%] bg-[var(--c)]" />
                  <motion.div
                    key={`${m.num}-${shown?.id}`}
                    data-testid="member-art"
                    data-direction={dir}
                    initial={isMorphing() ? false : dir === 0 ? { opacity: 0, scale: 0.96 } : { opacity: 0, x: dir * 56 }}
                    animate={{ opacity: 1, scale: 1, x: 0 }}
                    transition={{ duration: DUR.slow, ease: EASE }}
                    className="relative h-full"
                  >
                    {shown && (
                      <img src={cardSrc(shown)} alt="" decoding="async" width={1024} height={1024} className="mx-auto h-full w-auto max-w-full object-contain" />
                    )}
                  </motion.div>
                  {/* Outside the keyed art so they keep focus while you step through the nine. */}
                  <div className="absolute bottom-3 left-3 flex gap-2">
                    <button type="button" className={navBtn} onClick={() => go(-1)} aria-label={t('members.prev')}><ArrowIcon dir="left" /></button>
                    <button type="button" className={navBtn} onClick={() => go(1)} aria-label={t('members.next')}><ArrowIcon /></button>
                  </div>
                </div>
                <motion.div
                  key={`info-${m.num}`}
                  initial={dir === 0 ? { opacity: 0 } : { opacity: 0, x: dir * 28 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: DUR.base, ease: EASE, delay: dir === 0 ? 0.08 : 0.04 }}
                  className="relative flex min-h-0 flex-col justify-start md:justify-center tall:mx-auto tall:w-full tall:max-w-2xl tall:justify-start"
                >
                  <Dialog.Title className="font-display text-[clamp(2.25rem,min(4.17vw,7dvh),3.75rem)] leading-[1.05]">{m.name}</Dialog.Title>
                  <p lang="ja" className="mt-1 text-lg md:text-2xl">{m.jp}</p>
                  <p className="mt-4 max-w-[46ch] text-lg leading-snug md:mt-5 md:text-2xl">{t(`blurb.${m.num}` as Key)}</p>
                  <dl className="mt-6 grid grid-cols-3 gap-x-4 gap-y-4 border-t border-ink/15 pt-4 md:pt-5">
                    {([
                      ['profile.cv', lang === 'ja' ? m.cvJp : m.cv],
                      ['profile.birthday', formatBirthday(m.birth, lang)],
                      ['profile.zodiac', pick(m.zodiac, lang)],
                      ['profile.grade', t(`grade.${m.grade}` as Key)],
                      ['profile.height', `${m.height} cm`],
                      ['profile.blood', m.blood],
                      ['profile.unit', m.unit],
                      ['profile.color', pick(m.colorName, lang)],
                      ['profile.trademark', pick(m.trademark, lang)],
                    ] as [Key, string][]).map(([k, v]) => (
                      <div key={k} className="min-w-0">
                        <dt className="tabular-nums text-sm text-ink-soft">{t(k)}</dt>
                        <dd className="mt-0.5 text-sm font-bold leading-tight [overflow-wrap:anywhere] md:text-base">{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <div role="group" aria-label={t('members.herCards')} className="mt-6 flex gap-2">
                    {strip.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        aria-pressed={shown?.id === c.id}
                        aria-label={t('members.showCard', { card: setName(c, lang) ?? `UR #${c.id}` })}
                        onClick={() => setChosen({ num: m.num, card: c })}
                        className="size-12 shrink-0 overflow-hidden border border-ink/20 bg-paper-2 transition hover:border-ink aria-pressed:border-ink aria-pressed:bg-[var(--c)] md:size-16"
                      >
                        <img src={cardSrc(c, { thumb: true })} alt="" loading="lazy" width={64} height={64} className="h-full w-full scale-150 object-cover object-top" />
                      </button>
                    ))}
                  </div>
                  <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => {
                        useAlbum.getState().setSet(null) // all of hers, whatever set was chosen before
                        useAlbum.getState().setMember(m.slug)
                        toAlbum.current = true
                        onClose()
                      }}
                      className="bg-ink px-4 py-2.5 tabular-nums text-sm text-paper transition hover:bg-[var(--c)] hover:text-ink"
                    >
                      {t('members.cards', { n: String(cardsOf(m.slug).length) })}
                    </button>
                    {/* The signature sweeps on; on short tablet/desktop screens it is the first thing to give way (phones scroll). */}
                    <motion.img
                      key={`sign-${m.num}`}
                      src={memberAssets(m).sign}
                      alt={t('members.signature', { name: m.name })}
                      initial={{ clipPath: 'inset(0 100% 0 0)' }}
                      animate={{ clipPath: 'inset(0 0% 0 0)' }}
                      transition={{ duration: 1.1, ease: EASE, delay: 0.3 }}
                      className="h-12 w-auto md:h-16 md:[@media(max-height:760px)]:hidden"
                    />
                  </div>
                </motion.div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  )
}
