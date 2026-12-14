import { useLang } from '../store/lang'

/**
 * Let the browser skip the style, layout and paint of page sections that are off screen
 * (CSS `content-visibility: auto`, see index.css). Without it every view transition (a
 * member's card growing into her page, the album re-sorting) restyles the whole page,
 * about 1,700 elements, in one frame; with it, only what is near the screen.
 *
 * Skipping is switched on only after one frame with every section laid out and painted,
 * so each section has recorded its real height (`contain-intrinsic-size: auto`) and
 * stands in at that height while skipped: the page keeps its true length and menu jumps
 * land where they should. When something that changes those heights happens to sections
 * that are being skipped (the language, the viewport width), skipping is switched off
 * for a frame so they are measured again.
 */
export const SKIP_CLASS = 'skip-offscreen'

export function startRenderSkip(root: HTMLElement = document.documentElement): () => void {
  if (typeof CSS === 'undefined' || !CSS.supports?.('content-visibility', 'auto')) return () => {}
  let stopped = false
  let token = 0
  // Off, then back on after a full frame has been rendered (where heights are recorded).
  const remeasure = () => {
    const mine = ++token
    root.classList.remove(SKIP_CLASS)
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!stopped && mine === token) root.classList.add(SKIP_CLASS)
    }))
  }

  // Webfonts change every height; wait for them (capped, so a slow font never blocks it).
  const fonts = (document as Document & { fonts?: { ready: Promise<unknown> } }).fonts?.ready ?? Promise.resolve()
  Promise.race([fonts, new Promise((r) => setTimeout(r, 3000))]).then(() => { if (!stopped) remeasure() })

  const unsubLang = useLang.subscribe((s, prev) => { if (s.lang !== prev.lang) remeasure() })
  let width = window.innerWidth
  let timer: ReturnType<typeof setTimeout> | undefined
  const onResize = () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      // Height-only changes (a phone's toolbar sliding away) don't reflow the text.
      if (window.innerWidth === width) return
      width = window.innerWidth
      remeasure()
    }, 200)
  }
  window.addEventListener('resize', onResize)

  return () => {
    stopped = true
    clearTimeout(timer)
    unsubLang()
    window.removeEventListener('resize', onResize)
    root.classList.remove(SKIP_CLASS)
  }
}
