/**
 * Run `fn` once the browser is idle after load (or after a short delay where
 * requestIdleCallback is missing): for warming up code a click will need, so the
 * first click is as quick as the rest.
 */
export function whenIdle(fn: () => void, timeout = 4000): void {
  if (typeof window === 'undefined') return
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }
  if (w.requestIdleCallback) w.requestIdleCallback(fn, { timeout })
  else window.setTimeout(fn, 1500)
}
