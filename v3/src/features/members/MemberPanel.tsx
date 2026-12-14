import type { CSSProperties, Ref } from 'react'
import { memberAssets, type ShownMember } from '../../content/members'
import { cardSrc, featuredCard } from '../../content/cards'
import { faceOf } from '../../content/faces'
import { placeByFace } from '../../lib/arrange'
import { useT } from '../../i18n'
import { useLang } from '../../store/lang'
import { formatBirthday } from '../../lib/format'

// On phones the last of nine takes a full row: as tall as the others (two cards and the gap
// wide, so 1.66 to 1), her face the same size as theirs.
const WIDE = 1.66
const WIDER = 2.07

/**
 * A magazine page for one member: her colour as the floor, her card art standing
 * on it and breaking out over the top edge, her name in poster type and her birthday.
 * Hover/focus sweeps her signature on, like ink drying.
 */
export function MemberPanel({ member, onOpen, wide = false, ref }: { member: ShownMember; onOpen: () => void; wide?: boolean; ref?: Ref<HTMLButtonElement> }) {
  const t = useT()
  const lang = useLang((s) => s.lang)
  const card = featuredCard(member.slug)
  // Head-and-shoulders: her face lands 40% down the page's width, a quarter of it wide.
  const p = card ? placeByFace(faceOf(card.id), { cx: 0.5, cy: 0.4, fw: 0.25 }) : null
  const w = card && wide ? placeByFace(faceOf(card.id), { cx: 0.5, cy: 0.4 / WIDER, fw: 0.25 / WIDER }) : null
  // In Japanese her name is written in Japanese, with the romanisation beneath.
  const [first, ...rest] = lang === 'ja' ? [member.jp, member.name] : member.name.split(' ')
  // Accessible name = the visible name inside the localised "Open …" phrase.
  const [before, after] = t('members.open', { name: '@@name@@' }).split('@@name@@')
  return (
    <button
      ref={ref}
      type="button"
      onClick={onOpen}
      style={{ '--c': member.color } as CSSProperties}
      className="group block w-full text-left text-ink"
    >
      <span className={`relative block aspect-[4/5] w-full overflow-hidden ${wide ? 'max-sm:aspect-[1.66]' : ''}`}>
      {/* Paper page with her colour as the floor. */}
      <span aria-hidden="true" className="absolute inset-0 bg-paper-2" />
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[46%] bg-[var(--c)]" />
      {card && p && (
        <img
          src={cardSrc(card)}
          alt=""
          loading="lazy"
          decoding="async"
          width={1024}
          height={1024}
          className={`absolute left-[var(--x)] top-[var(--y)] w-[var(--w)] max-w-none origin-[50%_30%] transition duration-700 ${w ? 'max-sm:left-[var(--wx)] max-sm:top-[var(--wy)] max-sm:w-[var(--ww)]' : ''}`}
          style={{
            '--x': `${p.left * 100}%`, '--y': `${p.top * 0.8 * 100}%`, '--w': `${p.size * 100}%`,
            ...(w && { '--wx': `${w.left * 100}%`, '--wy': `${w.top * WIDE * 100}%`, '--ww': `${w.size * 100}%` }),
          } as CSSProperties}
        />
      )}
      {/* A hairline frame that darkens on hover and keyboard focus. */}
      <span aria-hidden="true" className="absolute inset-0 border border-ink/15 transition-colors group-hover:border-ink group-focus-visible:border-ink" />
      {/* Her signature sweeps on from the left. */}
      <img
        src={memberAssets(member).sign}
        alt=""
        loading="lazy"
        decoding="async"
        aria-hidden="true"
        className="pointer-events-none absolute right-2 top-2 h-8 w-auto sm:right-3 sm:top-3 sm:h-12 [clip-path:inset(0_100%_0_0)] transition-[clip-path] duration-700 ease-out group-hover:[clip-path:inset(0_0_0_0)] group-focus-visible:[clip-path:inset(0_0_0_0)]"
      />
      </span>
      {/* Her name under the picture, in ink on the page: no shade laid over the art. */}
      <span className="mt-3 flex items-baseline justify-between gap-3">
        <span className="min-w-0">
          {before && <><span className="sr-only">{before.trim()}</span>{' '}</>}
          {/* On phones the surname takes its own line, so long names (Hanamaru Kunikida) don't wrap one card taller than the rest. */}
          <span className="font-display text-2xl leading-none max-sm:block sm:text-3xl">{first}</span>{' '}
          <span className="text-sm text-ink-soft max-sm:mt-1 max-sm:block sm:text-base">{rest.join(' ')}</span>
          {after && <span className="sr-only">{after}</span>}
        </span>
        {/* Birthday: on wider pages only (it is in her profile too; her unit has its own section). */}
        <span aria-hidden="true" className="hidden shrink-0 text-sm text-ink-soft lg:block">{formatBirthday(member.birth, lang)}</span>
      </span>
    </button>
  )
}
