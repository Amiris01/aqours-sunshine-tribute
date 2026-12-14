// Placing card art by the face. Every card is a square render; FACES (content/faces)
// gives where her face sits in it. A slot says where a face should land and how wide
// it should be, in units of the container's width; placeByFace returns where the
// square image goes so that happens. Same face width for everyone = same head size.

export interface Face { x: number; y: number; w: number }
export interface Slot { cx: number; cy: number; fw: number; z?: number }
export interface Placement { left: number; top: number; size: number }

export function placeByFace(face: Face, slot: Slot): Placement {
  const size = slot.fw / face.w
  return { left: slot.cx - face.x * size, top: slot.cy - face.y * size, size }
}

/** n faces evenly across one line; the middle of the row sits a touch in front. */
export function rowSlots({ n, from, to, cy, fw }: { n: number; from: number; to: number; cy: number; fw: number }): Slot[] {
  const mid = (n - 1) / 2
  return Array.from({ length: n }, (_, i) => ({
    cx: n === 1 ? (from + to) / 2 : from + ((to - from) * i) / (n - 1),
    cy,
    fw,
    z: 10 - Math.round(Math.abs(i - mid)),
  }))
}

/** True if any two face boxes (with a little breathing room) intersect. */
export function faceBoxesOverlap(slots: Slot[], room = 1.15): boolean {
  for (let i = 0; i < slots.length; i++)
    for (let j = i + 1; j < slots.length; j++) {
      const a = slots[i]!, b = slots[j]!
      const half = ((a.fw + b.fw) / 2) * room
      if (Math.abs(a.cx - b.cx) < half && Math.abs(a.cy - b.cy) < half * 1.2) return true
    }
  return false
}
