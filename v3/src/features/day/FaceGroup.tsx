import { memo, type CSSProperties } from 'react'
import { castCard, cardSrc, type Role } from '../../content/cards'
import { faceOf } from '../../content/faces'
import { placeByFace, rowSlots, type Slot } from '../../lib/arrange'

export interface GroupLayout {
  /** Member slugs, one per slot. */
  members: string[]
  slots: Slot[]
  /** Container width / height. Slot units are fractions of the container width. */
  aspect: number
}

// Every group is arranged so nobody's face is hidden behind someone else's arms.
// scripts/arrange-groups.py rebuilds each layout with the real card art, measures how
// much of every girl's face and upper body is covered, and searches every placement
// and front-to-back order (Chika fixed in the centre, Kanan at the end — her raised arm
// points out of the row). Results: desktop rows hide 0–0.2% of any face, phones ≤ 1.5%.
// The day and night outfits have different poses, so each has its own arrangement.

const withZ = (slots: Slot[], z: number[]): Slot[] => slots.map((s, i) => ({ ...s, z: z[i] }))
const ROW = rowSlots({ n: 9, from: 0.07, to: 0.93, cy: 0.155, fw: 0.06 })

export const DAY_WIDE: GroupLayout = {
  members: ['riko', 'you', 'hanamaru', 'mari', 'chika', 'ruby', 'dia', 'yoshiko', 'kanan'],
  slots: withZ(ROW, [8, 2, 1, 4, 5, 6, 7, 3, 9]),
  aspect: 2.3,
}

// On stage: smaller, with room between them, so the nine stand inside the big screen behind
// them instead of filling it.
const STAGE_ROW = rowSlots({ n: 9, from: 0.07, to: 0.93, cy: 0.075, fw: 0.0467 })

/**
 * The stage art ends at the thighs, at least this many face widths below each face (4.77 for
 * the shortest). The stage's front edge cuts the line-up there, so everyone reaches it.
 */
export const STAGE_CUT = 4.7

export const STAGE_WIDE: GroupLayout = {
  members: ['riko', 'mari', 'ruby', 'dia', 'chika', 'yoshiko', 'hanamaru', 'you', 'kanan'],
  slots: withZ(STAGE_ROW, [6, 3, 9, 5, 8, 4, 7, 2, 1]),
  aspect: 2.3,
}

// Phones: a group photo in two rows — four behind, standing in the gaps a head higher,
// five in front with Chika in the middle; Kanan ends the back row.
const twoRows = (backCy: number, frontCy: number, fw: number): Slot[] => [
  ...[0.2, 0.4, 0.6, 0.8].map((cx) => ({ cx, cy: backCy, fw })),
  ...[0.1, 0.3, 0.5, 0.7, 0.9].map((cx) => ({ cx, cy: frontCy, fw })),
]

export const DAY_NARROW: GroupLayout = {
  members: ['hanamaru', 'ruby', 'mari', 'kanan', 'riko', 'you', 'chika', 'dia', 'yoshiko'],
  slots: withZ(twoRows(0.14, 0.34, 0.135), [1, 2, 3, 4, 7, 6, 8, 9, 5]),
  aspect: 1.04,
}

// Smaller on stage too, the rows closer: the back row's art ends behind the front row's skirts.
export const STAGE_NARROW: GroupLayout = {
  members: ['dia', 'mari', 'hanamaru', 'kanan', 'riko', 'yoshiko', 'chika', 'you', 'ruby'],
  slots: withZ(twoRows(0.15, 0.295, 0.095), [1, 2, 4, 3, 6, 9, 8, 7, 5]),
  aspect: 0.97,
}

/**
 * A group of card renders placed by their faces: every face lands on its slot at the
 * same width, so heads come out the same size and nobody's face is covered.
 * Decorative — the page names the members elsewhere.
 */
export const FaceGroup = memo(function FaceGroup({
  role,
  layout,
  className = '',
  testId = 'lineup',
  priority = false,
  style,
  up,
  eager = priority,
}: {
  role: Role
  layout: GroupLayout
  className?: string
  testId?: string
  priority?: boolean
  style?: CSSProperties
  /** On stage: who has come up so far. The others wait under its floor, below STAGE_CUT. */
  up?: string[]
  /** Load the pictures now. Waiting under the stage they are out of sight, where `lazy` would never load them. */
  eager?: boolean
}) {
  const floor = layout.slots.at(-1)!.cy + layout.slots.at(-1)!.fw * STAGE_CUT
  return (
    <div
      data-testid={testId}
      aria-hidden="true"
      className={`pointer-events-none relative w-full ${className}`}
      style={{ aspectRatio: layout.aspect, ...style } as CSSProperties}
    >
      {layout.members.map((slug, i) => {
        const card = castCard(slug, role)
        const slot = layout.slots[i]
        if (!card || !slot) return null
        const p = placeByFace(faceOf(card.id), slot)
        const fromCentre = Math.abs(slot.cx - 0.5)
        return (
          <span
            key={slug}
            data-member={slug}
            data-up={up ? (up.includes(slug) ? 'true' : 'false') : undefined}
            className={`absolute ${up ? 'stage-lift' : 'rise-in'}`}
            style={{
              '--delay': `${0.3 + fromCentre * 0.9}s`,
              '--down': `${((floor - p.top) / p.size) * 100}%`,
              left: `${p.left * 100}%`,
              top: `${p.top * layout.aspect * 100}%`,
              width: `${p.size * 100}%`,
              zIndex: slot.z ?? 1,
            } as CSSProperties}
          >
            <img
              src={cardSrc(card)}
              alt=""
              width={1024}
              height={1024}
              decoding="async"
              // Only the hero's line-up is needed at once; the night stage is at the far end of the page.
              loading={eager ? undefined : 'lazy'}
              fetchPriority={priority && fromCentre < 0.2 ? 'high' : undefined}
              className="block h-auto w-full max-w-none"
            />
          </span>
        )
      })}
    </div>
  )
})
