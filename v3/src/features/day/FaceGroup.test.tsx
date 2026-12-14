import { render } from '@testing-library/react'
import { FaceGroup, DAY_WIDE, DAY_NARROW, STAGE_CUT, STAGE_WIDE, STAGE_NARROW } from './FaceGroup'
import { castCard } from '../../content/cards'
import { faceOf } from '../../content/faces'
import { faceBoxesOverlap } from '../../lib/arrange'

const LAYOUTS = { DAY_WIDE, DAY_NARROW, STAGE_WIDE, STAGE_NARROW }

it('places each girl so her face lands on her slot, layered as arranged', () => {
  const { container } = render(<FaceGroup role="day" layout={DAY_WIDE} testId="g" />)
  const imgs = [...container.querySelectorAll('img')]
  expect(imgs).toHaveLength(9)
  DAY_WIDE.members.forEach((slug, i) => {
    const img = imgs[i]!.parentElement! // the span that places (and moves) her
    const face = faceOf(castCard(slug, 'day')!.id)
    const slot = DAY_WIDE.slots[i]!
    expect(parseFloat(img.style.left) / 100 + face.x * (parseFloat(img.style.width) / 100)).toBeCloseTo(slot.cx, 3)
    expect(img).toHaveAttribute('data-member', slug)
    expect(img.style.zIndex).toBe(String(slot.z))
  })
  expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
})

it('has all nine in every group, faces never on top of each other, and a full front-to-back order', () => {
  for (const [name, l] of Object.entries(LAYOUTS)) {
    expect(new Set(l.members).size, name).toBe(9)
    expect(faceBoxesOverlap(l.slots), name).toBe(false)
    expect(new Set(l.slots.map((s) => s.z)).size, name).toBe(9)
  }
})

it('keeps Chika in the centre and Kanan at the end (her raised arm points out of the row)', () => {
  expect(DAY_WIDE.members[4]).toBe('chika')
  expect(STAGE_WIDE.members[4]).toBe('chika')
  expect(DAY_WIDE.members.at(-1)).toBe('kanan')
  expect(STAGE_WIDE.members.at(-1)).toBe('kanan')
  // Phones: Kanan ends the back row, Chika is the middle of the front row.
  for (const l of [DAY_NARROW, STAGE_NARROW]) {
    expect(l.members[3]).toBe('kanan')
    expect(l.members[6]).toBe('chika')
  }
})

// Arrangements found by scripts/arrange-groups.py: no face hidden by anyone's arms
// (desktop 0–0.2%, phones ≤ 1.5% of a face). Re-run the script before changing these.
it('uses the checked arrangements', () => {
  expect(DAY_WIDE.members).toEqual(['riko', 'you', 'hanamaru', 'mari', 'chika', 'ruby', 'dia', 'yoshiko', 'kanan'])
  expect(DAY_WIDE.slots.map((s) => s.z)).toEqual([8, 2, 1, 4, 5, 6, 7, 3, 9])
  expect(STAGE_WIDE.members).toEqual(['riko', 'mari', 'ruby', 'dia', 'chika', 'yoshiko', 'hanamaru', 'you', 'kanan'])
  expect(STAGE_WIDE.slots.map((s) => s.z)).toEqual([6, 3, 9, 5, 8, 4, 7, 2, 1])
  expect(DAY_NARROW.members).toEqual(['hanamaru', 'ruby', 'mari', 'kanan', 'riko', 'you', 'chika', 'dia', 'yoshiko'])
  expect(DAY_NARROW.slots.map((s) => s.z)).toEqual([1, 2, 3, 4, 7, 6, 8, 9, 5])
  expect(STAGE_NARROW.members).toEqual(['dia', 'mari', 'hanamaru', 'kanan', 'riko', 'yoshiko', 'chika', 'you', 'ruby'])
  expect(STAGE_NARROW.slots.map((s) => s.z)).toEqual([1, 2, 4, 3, 6, 9, 8, 7, 5])
})

it('cuts the stage line-up where everyone’s art still reaches, so no legs end in mid-air', () => {
  for (const l of [STAGE_WIDE, STAGE_NARROW]) for (const slug of l.members) {
    const f = faceOf(castCard(slug, 'stage')!.id)
    expect((1 - f.y) / f.w, slug).toBeGreaterThan(STAGE_CUT)
  }
})
