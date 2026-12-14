import { useRef, type PointerEvent } from 'react'

const MIN_X = 60 // px a horizontal swipe must travel
const MIN_DOWN = 90 // px a downward swipe must travel
const DOMINANCE = 1.4 // the main direction must clearly win over the other

/**
 * Touch/pen swipes for the full-screen overlays: left = next, right = previous,
 * down = close. The mouse is ignored, so drag-to-select and clicks behave as usual.
 */
export function useSwipe({ onNext, onPrev, onDown }: { onNext(): void; onPrev(): void; onDown(): void }) {
  const start = useRef<{ x: number; y: number } | null>(null)
  return {
    onPointerDown(e: PointerEvent) {
      start.current = e.pointerType === 'mouse' ? null : { x: e.clientX, y: e.clientY }
    },
    onPointerUp(e: PointerEvent) {
      const s = start.current
      start.current = null
      if (!s || e.pointerType === 'mouse') return
      const dx = e.clientX - s.x
      const dy = e.clientY - s.y
      if (Math.abs(dx) >= MIN_X && Math.abs(dx) > Math.abs(dy) * DOMINANCE) (dx < 0 ? onNext : onPrev)()
      else if (dy >= MIN_DOWN && dy > Math.abs(dx) * DOMINANCE) onDown()
    },
    onPointerCancel() {
      start.current = null
    },
  }
}
