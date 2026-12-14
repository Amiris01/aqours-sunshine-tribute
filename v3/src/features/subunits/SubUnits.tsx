import type { CSSProperties } from 'react'
import { subunits } from '../../content/subunits'
import { castCard, cardSrc } from '../../content/cards'
import { faceOf } from '../../content/faces'
import { placeByFace } from '../../lib/arrange'
import { asset } from '../../lib/asset'
import { SectionHeading } from '../../lib/SectionHeading'
import { useT } from '../../i18n'
import { useMemberView } from '../../store/memberView'
import { formatDate } from '../../lib/format'
import { useLang } from '../../store/lang'

// The trio's stage: faces level, a third of the way along each, the same size.
const ASPECT = 1.6
const CENTRES = [0.2, 0.5, 0.8]
const FACE = { cy: 0.19, fw: 0.095 }
/** Each girl's clickable column: her own third of the stage, so taps never land on a neighbour. */
const COL = 1 / 3

/**
 * Three units, three stages. The unit's name runs huge behind its trio, who slide
 * in from the edge in their 6th Anniversary cards (all standing, evenly posed); the debut single is printed like a setlist line.
 */
export function SubUnits() {
  const t = useT()
  const lang = useLang((s) => s.lang)
  return (
    <section
      id="units"
      style={{ '--u0': subunits[0]!.color } as CSSProperties}
      className="relative scroll-mt-14 overflow-hidden bg-[color-mix(in_oklab,var(--u0)_30%,white)] pt-24 text-ink md:pt-32"
    >
      {/* The heading sits on the first unit's colour, so it reads as the start of Units, not the end of Members. */}
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <SectionHeading title="subunits.h2" lead="subunits.lead" />
      </div>
      <div>
        {subunits.map((u, ui) => {
          const side = ui % 2 === 0 ? 'right' : 'left'
          return (
            <article
              key={u.name}
              data-side={side}
              style={{ '--u': u.color } as CSSProperties}
              className="relative isolate overflow-hidden bg-[color-mix(in_oklab,var(--u)_30%,white)]"
            >
              <div className={`relative z-10 mx-auto grid max-w-[1440px] items-end gap-6 px-5 pt-14 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:px-10 ${side === 'left' ? 'max-xl:md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:[&>*:first-child]:order-2' : ''}`}>
                <div className="pb-14">
                  <img src={asset(u.logo)} alt={u.name} className="h-auto max-h-20 w-auto max-w-[min(100%,16rem)] object-contain object-left md:max-h-28 md:max-w-[min(100%,24rem)]" />
                  <p className="mt-6 text-2xl font-bold md:text-3xl">{u.members.map((m) => (lang === 'ja' ? m.jp : m.name.split(' ')[0])).join(lang === 'ja' ? '・' : ', ')}</p>
                  <p className="mt-6 flex flex-wrap items-baseline gap-x-3 border-t border-ink/20 pt-4 tabular-nums text-sm">
                    <span className="text-ink-soft">{t('subunits.single', { n: String(u.firstSingle.no) })}</span>
                    <span className="text-sm font-bold tracking-normal">{u.firstSingle.title}</span>
                    <time dateTime={u.firstSingle.date.replaceAll('.', '-')} className="text-ink-soft">{formatDate(u.firstSingle.date, lang)}</time>
                  </p>
                </div>
                <ul className="relative w-full" style={{ aspectRatio: ASPECT }}>
                  {u.members.map((m, i) => {
                    const card = castCard(m.slug, 'units')
                    const cx = CENTRES[i]!
                    const colLeft = cx - COL / 2
                    const p = card ? placeByFace(faceOf(card.id), { cx, ...FACE }) : null
                    return (
                      <li
                        key={m.num}
                        className="absolute inset-y-0"
                        style={{ left: `${colLeft * 100}%`, width: `${COL * 100}%`, zIndex: i === 1 ? 2 : 1 }}
                      >
                        <button
                          type="button"
                          aria-label={t('members.open', { name: m.name })}
                          onClick={(e) => useMemberView.getState().open(m.num, e.currentTarget)}
                          className="group relative block h-full w-full"
                        >
                          {card && p && (
                            <img
                              src={cardSrc(card)}
                              alt=""
                              loading="lazy"
                              decoding="async"
                              width={1024}
                              height={1024}
                              className="pointer-events-none absolute max-w-none"
                              style={{
                                left: `${((p.left - colLeft) / COL) * 100}%`,
                                top: `${p.top * ASPECT * 100}%`,
                                width: `${(p.size / COL) * 100}%`,
                              }}
                            />
                          )}
                          {/* Keyboard focus marks her column (the names are in the line beside the logo, in this order). */}
                          <span aria-hidden="true" className="absolute inset-x-[12%] bottom-0 h-1 bg-ink opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
