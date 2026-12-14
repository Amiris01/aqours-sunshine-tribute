import { flushSync } from 'react-dom'
import { prefersReducedMotion } from '@shared/lib/motionPref'

// One element turning into another across a state change, with the browser's View
// Transitions API: motion that answers the visitor's own action (opening a member's
// page grows her card into the profile; closing shrinks it back). Where the API is
// missing or motion is reduced, the change simply happens.

let morphing = false
/** True while a morph is running: entrance animations should hold still for it. */
export const isMorphing = () => morphing

type VT = { finished: Promise<void> }
type StartVT = (update: () => Promise<void> | void) => VT

// Not requestAnimationFrame: rendering (and with it rAF) is paused while a view
// transition waits for its DOM update, so poll with a timer instead.
const nextFrame = () => new Promise<void>((r) => setTimeout(r, 16))

/** Wait (a few frames, up to `ms`) for an element that the update renders, e.g. a lazy dialog. */
async function waitFor(find: () => HTMLElement | null, ms: number): Promise<HTMLElement | null> {
  const end = performance.now() + ms
  for (;;) {
    const el = find()
    if (el || performance.now() > end) return el
    await nextFrame()
  }
}

/**
 * Run `update` as one view transition. Elements matching `selector` that are on (or near)
 * the screen are named after their `data-vt` value for the length of it only, so the ones
 * present before and after slide to their new places while the rest fade.
 */
export function transition(update: () => void, selector?: string, cls?: string): void {
  if (!canMorph()) {
    update()
    return
  }
  const named = new Set<HTMLElement>()
  const tag = () => {
    if (!selector) return
    for (const el of document.querySelectorAll<HTMLElement>(selector)) {
      const r = el.getBoundingClientRect()
      if (r.bottom < -200 || r.top > innerHeight + 200 || !el.dataset.vt) continue
      el.style.viewTransitionName = el.dataset.vt
      if (cls) el.style.setProperty('view-transition-class', cls)
      named.add(el)
    }
  }
  const clear = () => named.forEach((el) => {
    el.style.viewTransitionName = ''
    el.style.removeProperty('view-transition-class')
  })
  try {
    tag()
    const vt = (document as unknown as { startViewTransition: StartVT }).startViewTransition(() => {
      clear()
      flushSync(update)
      tag()
    })
    vt.finished.finally(clear)
  } catch {
    clear()
    update()
  }
}

export function canMorph(): boolean {
  return typeof document !== 'undefined' && 'startViewTransition' in document && !prefersReducedMotion()
}

/**
 * Run `update`, morphing `from` (in the old view) into whatever `to()` finds in the new one.
 * `name` labels the pair for CSS (::view-transition-group(name)).
 */
export function morph(name: string, from: HTMLElement | null, update: () => void, to: () => HTMLElement | null): void {
  if (!from || !canMorph()) {
    update()
    return
  }
  const start = (document as unknown as { startViewTransition: StartVT }).startViewTransition.bind(document)
  from.style.viewTransitionName = name
  morphing = true
  let target: HTMLElement | null = null
  try {
    const vt = start(async () => {
      from.style.viewTransitionName = ''
      flushSync(update)
      target = await waitFor(to, 800)
      if (target) target.style.viewTransitionName = name
    })
    vt.finished.finally(() => {
      if (target) target.style.viewTransitionName = ''
      from.style.viewTransitionName = ''
      morphing = false
    })
  } catch {
    from.style.viewTransitionName = ''
    morphing = false
    update()
  }
}
