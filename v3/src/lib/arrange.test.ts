import { placeByFace, rowSlots, faceBoxesOverlap } from './arrange'

it('puts the face exactly on its slot at the asked face width', () => {
  const face = { x: 0.5, y: 0.34, w: 0.14 }
  const p = placeByFace(face, { cx: 0.3, cy: 0.2, fw: 0.07 })
  expect(p.size).toBeCloseTo(0.5)
  expect(p.left + face.x * p.size).toBeCloseTo(0.3)
  expect(p.top + face.y * p.size).toBeCloseTo(0.2)
})

it('spaces a row so no two faces touch', () => {
  const slots = rowSlots({ n: 9, from: 0.08, to: 0.92, cy: 0.16, fw: 0.062 })
  expect(slots).toHaveLength(9)
  expect(slots[0]!.cx).toBeCloseTo(0.08)
  expect(slots[8]!.cx).toBeCloseTo(0.92)
  expect(faceBoxesOverlap(slots)).toBe(false)
})

it('notices faces that would overlap', () => {
  expect(faceBoxesOverlap([{ cx: 0.5, cy: 0.2, fw: 0.1 }, { cx: 0.55, cy: 0.22, fw: 0.1 }])).toBe(true)
})
