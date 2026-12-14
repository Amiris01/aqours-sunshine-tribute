import { lazy, Suspense, useMemo, useRef, useState, type CSSProperties } from 'react'
import { cardSrc, setName } from '../../content/cards'
import { members } from '../../content/members'
import { SectionHeading } from '../../lib/SectionHeading'
import { ErrorBoundary } from '../../lib/ErrorBoundary'
import { useT } from '../../i18n'
import { useLang } from '../../store/lang'
import { albumCards, albumSets, NEWEST, useAlbum } from '../../store/album'
import { cardNames, cardTint, shortName } from './cardInfo'
import { transition } from '../../lib/morph'
import { whenIdle } from '../../lib/whenIdle'

/** Cards shown at first (two rows on a wide screen), then a page more per request. */
export const FIRST = 8
export const PAGE = 48
/** A remainder this small (one row or less) is shown at once rather than behind a button. */
export const SMALL_REST = 4
const ALBUM_ITEMS = '#album li[data-vt]'

const chip =
  'press flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap border px-3.5 py-1.5 text-sm transition aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper border-ink/15 hover:border-ink'

// The viewer (Radix Dialog) only loads once a card is first opened.
const loadCardViewer = () => import('./CardViewer')
const CardViewer = lazy(() => loadCardViewer().then((mod) => ({ default: mod.CardViewer })))
whenIdle(() => void loadCardViewer())

/** Every Aqours UR from School idol festival, filterable by member. */
export function Album() {
  const t = useT()
  const lang = useLang((s) => s.lang)
  const member = useAlbum((s) => s.member)
  const unidolized = useAlbum((s) => s.unidolized)
  const set = useAlbum((s) => s.set)
  const list = useMemo(() => albumCards(member, set), [member, set])
  const sets = useMemo(() => albumSets(member), [member])
  const filter = `${member}/${set}`

  // How many are shown; starts over at two rows (or all, if only a row more) whenever the filter changes.
  const [limit, setLimit] = useState({ filter, n: FIRST })
  // The open card lives in the store so a link (#card/<id>) can open it too.
  const openCardId = useAlbum((s) => s.openCardId)
  const found = openCardId === null ? -1 : list.findIndex((c) => c.id === openCardId)
  const open = found >= 0 ? found : null
  // Keep the open card on the page (so focus can return to it on close).
  const first = list.length - FIRST <= SMALL_REST ? list.length : FIRST
  const base = limit.filter === filter ? limit.n : first
  const needed = open === null ? 0 : open + 1
  const n = base >= needed ? base : FIRST + Math.ceil((needed - FIRST) / PAGE) * PAGE
  const everOpened = useRef(false)
  if (open !== null) everOpened.current = true
  const thumbs = useRef(new Map<number, HTMLButtonElement>())

  return (
    <section id="album" className="relative scroll-mt-14 bg-[var(--color-afternoon)] px-5 pb-16 pt-24 text-ink md:pb-16 md:pt-32 md:px-10 [&>*]:mx-auto [&>*]:max-w-[1440px]">
      <SectionHeading title="album.h2" lead="album.lead" />

      <div className="mt-12 flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] md:flex-wrap md:overflow-visible md:pb-0" role="group" aria-label={t('album.filter')}>
        <button type="button" className={chip} aria-pressed={member === null} onClick={() => transition(() => useAlbum.getState().setMember(null), ALBUM_ITEMS, 'album-card')}>
          {t('album.all')}
        </button>
        {members.map((m) => (
          <button
            key={m.slug}
            type="button"
            className={chip}
            aria-pressed={member === m.slug}
            onClick={() => transition(() => useAlbum.getState().setMember(m.slug), ALBUM_ITEMS, 'album-card')}
          >
            <span aria-hidden="true" className="size-2.5 rounded-full" style={{ background: m.color }} />
            {shortName(m.slug, lang)}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-b border-ink/15 pb-4">
        <p aria-live="polite" className="tabular-nums text-ink-soft">{list.length === 1 ? t('album.countOne') : t('album.count', { n: String(list.length) })}</p>
        <div className="flex w-full min-w-0 items-center gap-2 sm:w-auto">
          {/* A native select: 27 sets and the newest cards scroll well in every phone's own picker. */}
          <select
            aria-label={t('album.set')}
            value={set ?? ''}
            onChange={(e) => {
              const v = e.target.value || null
              transition(() => useAlbum.getState().setSet(v), ALBUM_ITEMS, 'album-card')
            }}
            className="min-h-11 min-w-0 flex-1 sm:w-60 sm:flex-none cursor-pointer border border-ink/15 bg-transparent px-3 text-sm transition-colors hover:border-ink"
          >
            <option value="">{t('album.allSets')}</option>
            {sets.map((s) => (
              <option key={s.key} value={s.key}>
                {t('album.setOption', { set: s.key === NEWEST ? t('album.newest') : setName(s.card, lang) ?? s.key, n: String(s.n) })}
              </option>
            ))}
          </select>
          <button
            type="button"
            className={`${chip} shrink-0`}
            aria-pressed={unidolized}
            onClick={() => transition(() => useAlbum.getState().setUnidolized(!unidolized), ALBUM_ITEMS, 'album-card')}
          >
            {t('album.unidolized')}
          </button>
        </div>
      </div>

      <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {list.slice(0, n).map((c, i) => (
          // data-vt names it during a filter change, so the cards that stay slide to their new places.
          <li key={c.id} data-vt={`album-${c.id}`}>
            <button
              type="button"
              ref={(el) => {
                if (el) thumbs.current.set(i, el)
                else thumbs.current.delete(i)
              }}
              onClick={() => useAlbum.getState().openCard(c.id)}
              aria-label={setName(c, lang) ? t('album.open', { names: cardNames(c, lang), set: setName(c, lang)! }) : cardNames(c, lang)}
              style={{ '--tint': cardTint(c) } as CSSProperties}
              className="group block w-full text-left outline-offset-2 hover:outline-2 hover:outline-ink"
            >
              <img
                src={cardSrc(c, { unidolized, thumb: true })}
                alt=""
                loading="lazy"
                decoding="async"
                width={320}
                height={320}
                className="aspect-square h-auto w-full object-contain [background:var(--tint)]"
              />
              <span className="block bg-white px-3 py-2">
                <span className="block text-sm font-bold leading-tight">{cardNames(c, lang)}</span>
                {setName(c, lang) && <span className="block truncate text-sm text-ink-soft">{setName(c, lang)}</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>

      {n < list.length && (
        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={() => setLimit({ filter, n: n + PAGE })}
            className="press border border-ink/15 px-5 py-3 font-bold transition hover:border-ink"
          >
            {t('album.more', { n: String(Math.min(PAGE, list.length - n)) })}
          </button>
        </div>
      )}

      {everOpened.current && (
        <ErrorBoundary fallback={null}>
          <Suspense fallback={null}>
            <CardViewer
              list={list}
              index={open}
              onIndex={(i) => useAlbum.getState().openCard(list[i]!.id)}
              onClose={() => useAlbum.getState().closeCard()}
              returnFocus={(i) => thumbs.current.get(i)?.focus()}
            />
          </Suspense>
        </ErrorBoundary>
      )}
    </section>
  )
}
