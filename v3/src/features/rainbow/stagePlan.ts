import { STAGE_NARROW, STAGE_WIDE, type GroupLayout } from '../day/FaceGroup'

export interface StagePlan {
  layout: GroupLayout
  /** The line-up's width, and half the width of the stage's front edge (shares of the hall's width). */
  width: number
  half: number
  /** Where each girl stands across the hall, left to right, and the room each has. */
  places: { slug: string; x: number }[]
  step: number
}

function plan(layout: GroupLayout, width: number, half: number): StagePlan {
  const places = layout.members.map((slug, i) => ({ slug, x: 0.5 + (layout.slots[i]!.cx - 0.5) * width })).sort((a, b) => a.x - b.x)
  return { layout, width, half, places, step: (places[8]!.x - places[0]!.x) / 8 }
}

const WIDE = plan(STAGE_WIDE, 0.54, 0.32)
const NARROW = plan(STAGE_NARROW, 0.7, 0.4)

/** Who stands where on the stage: the page, the edge lights and the 3D hall all place her by this. */
export const stagePlan = (narrow: boolean) => (narrow ? NARROW : WIDE)
