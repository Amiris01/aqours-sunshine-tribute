import { useEffect, type RefObject } from 'react'
import { create } from 'zustand'

export type Phase = 'day' | 'night'

// The page is a day in Uchiura that becomes a night concert. Night begins when
// the night section's top passes the middle of the screen, and stays night below it.
// Only the elements that travel between halves (top bar, player) follow the phase;
// sections set their own theme, so a flip never restyles the whole document.
const usePhaseStore = create<{ phase: Phase }>()(() => ({ phase: 'day' }))

export function setPhase(phase: Phase) {
  if (usePhaseStore.getState().phase !== phase) usePhaseStore.setState({ phase })
}

export const usePhase = () => usePhaseStore((s) => s.phase)

export function usePhaseObserver(night: RefObject<HTMLElement | null>) {
  useEffect(() => {
    setPhase('day')
    const el = night.current
    if (!el) return
    const io = new IntersectionObserver(
      ([e]) => e && setPhase(e.isIntersecting || e.boundingClientRect.top < 0 ? 'night' : 'day'),
      { rootMargin: '0px 0px -50% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [night])
}
