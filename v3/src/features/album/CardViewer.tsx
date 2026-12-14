import { useRef, type CSSProperties } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { AnimatePresence, m as motion } from 'motion/react'
import { cardSrc, setName, type Card } from '../../content/cards'
import { members } from '../../content/members'
import { ArrowIcon, CloseIcon } from '../../lib/icons'
import { useT } from '../../i18n'
import { useLang } from '../../store/lang'
import { useAlbum } from '../../store/album'
import { DUR, EASE } from '@shared/motion/tokens'
import { cardNames, cardTint } from './cardInfo'
import { useSwipe } from '../../lib/useSwipe'

interface Props {
  list: Card[]
  index: number | null
  onIndex(i: number): void
  onClose(): void
  returnFocus(i: number): void
}

const navBtn = 'grid size-11 place-items-center border border-ink/30 bg-paper text-ink transition hover:border-ink'

/** One card, full size: the render, who is on it, and the set it came from. */
export function CardViewer({ list, index, onIndex, onClose, returnFocus }: Props) {
  const t = useT()
  const lang = useLang((s) => s.lang)
  const unidolized = useAlbum((s) => s.unidolized)
  const c = index !== null ? list[index] : undefined
  const last = useRef<number | null>(null)
  if (index !== null) last.current = index

  const go = (d: number) => {
    if (index === null) return
    onIndex((index + d + list.length) % list.length)
  }
  const showUnidol = unidolized && c?.unidolized
  // Touch: swipe left/right through the cards, swipe down to close.
  const swipe = useSwipe({ onNext: () => go(1), onPrev: () => go(-1), onDown: onClose })

  return (
    <Dialog.Root open={Boolean(c)} onOpenChange={(o) => !o && onClose()}>
      <AnimatePresence>
        {c && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div className="fixed inset-0 z-50 bg-paper" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            </Dialog.Overlay>
            <Dialog.Content
              forceMount
              aria-describedby={undefined}
              data-lenis-prevent
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') { e.preventDefault(); go(1) }
                if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1) }
              }}
              onCloseAutoFocus={(e) => {
                e.preventDefault()
                if (last.current !== null) returnFocus(last.current)
              }}
              {...swipe}
              style={{ touchAction: 'pan-y' }}
              className="fixed inset-0 z-50 overflow-y-auto text-ink outline-none"
            >
              <Dialog.Close className={`${navBtn} absolute right-4 top-3 z-10`} aria-label={t('album.close')}>
                <CloseIcon />
              </Dialog.Close>
              <div
                data-testid="card-backdrop"
                onClick={(e) => e.target === e.currentTarget && onClose()}
                className="mx-auto grid min-h-dvh max-w-[1360px] content-center items-center gap-6 p-4 pt-16 wide:grid-cols-[1.1fr_1fr] md:gap-10 md:px-10 md:pb-8 wide:pt-8"
              >
                {/* Same frame as the member page: art top-left, arrows on it (outside the keyed art so they keep focus). */}
                <div className="relative mx-auto aspect-square w-full max-w-[min(760px,84dvh)] tall:max-w-[min(680px,56dvh)] wide:mx-0">
                  <motion.div
                    key={`${c.id}-${showUnidol ? 't' : 'i'}`}
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: DUR.base, ease: EASE }}
                    style={{ '--tint': cardTint(c) } as CSSProperties}
                    className="h-full w-full [background:var(--tint)]"
                  >
                    <img src={cardSrc(c, { unidolized })} alt="" decoding="async" width={1024} height={1024} className="h-full w-full object-contain" />
                  </motion.div>
                  <div className="absolute bottom-3 left-3 flex gap-2">
                    <button type="button" className={navBtn} onClick={() => go(-1)} aria-label={t('album.prev')}><ArrowIcon dir="left" /></button>
                    <button type="button" className={navBtn} onClick={() => go(1)} aria-label={t('album.next')}><ArrowIcon /></button>
                  </div>
                </div>
                <div className="tall:mx-auto tall:w-full tall:max-w-[min(680px,56dvh)]">
                  <Dialog.Title className="font-display text-title leading-[1.05]">{cardNames(c, lang)}</Dialog.Title>
                  {setName(c, lang) && <p className="mt-3 text-lg">{setName(c, lang)}</p>}
                  <p className="mt-1 tabular-nums text-ink-soft">UR #{c.id} · {index! + 1} / {list.length}</p>
                  {/* Who is on it: only for the few cards with more than one girl (otherwise it repeats the title). */}
                  {c.members.length > 1 && <ul className="mt-5 flex flex-wrap gap-2" aria-label={t('album.onCard')}>
                    {c.members.map((s) => {
                      const m = members.find((x) => x.slug === s)
                      return m ? (
                        <li key={s} className="flex items-center gap-2 border border-ink/15 px-3 py-1 text-sm">
                          <span aria-hidden="true" className="size-2.5 rounded-full" style={{ background: m.color }} />
                          {lang === "ja" ? m.jp : m.name}
                        </li>
                      ) : null
                    })}
                  </ul>}
                  {c.unidolized ? (
                    <button
                      type="button"
                      aria-pressed={unidolized}
                      onClick={() => useAlbum.getState().setUnidolized(!unidolized)}
                      className="mt-6 min-h-11 border border-ink/15 px-4 py-2 text-sm transition hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper"
                    >
                      {t('album.unidolized')}
                    </button>
                  ) : (
                    <p className="mt-6 text-sm text-ink-soft">{t('album.idolizedOnly')}</p>
                  )}

                </div>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  )
}
