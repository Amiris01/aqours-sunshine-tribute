import { useEffect, useRef, useState } from 'react'
import { useHideOnScroll } from '../../lib/useHideOnScroll'
import { useActiveSection } from '../../lib/useActiveSection'
import { useShallow } from 'zustand/react/shallow'
import { useT, type Key } from '../../i18n'
import { usePlayer } from '../../store/player'
import { usePhase } from '../../lib/phase'
import { LangSwitch } from './LangSwitch'

const LINKS: { href: string; key: Key }[] = [
  { href: '#members', key: 'nav.members' },
  { href: '#units', key: 'nav.units' },
  { href: '#album', key: 'nav.album' },
  { href: '#music', key: 'nav.music' },
  { href: '#journey', key: 'nav.journey' },
  { href: '#rainbow', key: 'nav.rainbow' },
]
const SECTION_IDS = LINKS.map((l) => l.href.slice(1))

/**
 * By day ink on sea-washed white; at night the same bar on black. The pill brings back a minimized player. On small
 * screens the sections fold into a menu.
 */
export function TopBar() {
  const t = useT()
  const phase = usePhase()
  const night = phase === 'night'
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  const header = useRef<HTMLElement>(null)
  // Out of the way while reading down the page; back on any scroll up (never while in use).
  const [focusIn, setFocusIn] = useState(false)
  const hidden = useHideOnScroll(menuOpen || focusIn)
  // The section being read, marked in the bar so a long page keeps its bearings.
  const active = useActiveSection(SECTION_IDS)

  // Escape closes the menu (focus back on its button); so does a tap outside the bar.
  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setMenuOpen(false)
      menuButton.current?.focus()
    }
    const onDown = (e: PointerEvent) => {
      if (!header.current?.contains(e.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [menuOpen])
  const { track, minimized, playing, accent } = usePlayer(
    useShallow((s) => {
      const track = s.index >= 0 ? s.queue[s.index] : undefined
      return { track, minimized: s.minimized, playing: s.status === 'playing', accent: track?.accent }
    }),
  )
  return (
    <>
    {/* While the phone menu is open, the page dims beneath it; a tap there closes it. */}
    {menuOpen && <div aria-hidden="true" className="fixed inset-0 z-30 bg-black/40 md:hidden" />}
    <header
      ref={header}
      data-phase={phase}
      data-hidden={hidden ? 'true' : 'false'}
      onFocus={() => setFocusIn(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setFocusIn(false) }}
      className={`fixed inset-x-0 top-0 z-40 border-b transition-[transform,background-color,border-color,color] duration-300 ${hidden ? '-translate-y-full' : ''} ${
        night ? `border-wire text-moon ${menuOpen ? 'bg-night' : 'bg-night/95'}` : `border-ink/10 text-ink ${menuOpen ? 'bg-paper' : 'bg-paper/95'}`
      }`}
    >
      <nav className="mx-auto flex h-14 max-w-[1440px] items-center gap-3 px-5 md:px-10">
        <a href="#top" aria-label={t('nav.home')} className={`flex min-h-11 items-center ${night ? 'tabular-nums text-sm' : 'font-display text-xl'}`}>
          Aqours
        </a>
        <ul className={`ml-4 hidden gap-5 md:flex lg:ml-8 lg:gap-7 ${night ? 'tabular-nums text-sm text-mono' : 'text-sm text-ink-soft'}`}>
          {LINKS.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                aria-current={active === l.href.slice(1) ? 'location' : undefined}
                className={`sweep flex min-h-11 after:!bottom-2 items-center whitespace-nowrap transition ${night ? 'hover:text-moon aria-[current]:text-moon' : 'hover:text-ink aria-[current]:text-ink'}`}
              >
                {t(l.key)}
              </a>
            </li>
          ))}
        </ul>
        <div className="ml-auto flex min-w-0 items-center gap-2 sm:gap-3">
          {track && minimized && (
            <button
              type="button"
              data-np-pill
              onClick={() => usePlayer.getState().setMinimized(false)}
              aria-label={`${t('np.expand')}: ${track.title}`}
              className={`flex min-h-11 min-w-0 max-w-40 items-center gap-2 border px-3 py-1.5 text-sm sm:max-w-60 ${night ? 'border-wire tabular-nums text-sm hover:border-moon' : 'border-ink/30 hover:border-ink'}`}
            >
              {/* Tiny three-bar equaliser: moves while playing, rests when paused. */}
              <span data-testid="pill-eq" data-playing={playing ? 'true' : 'false'} aria-hidden="true" className="flex h-3 shrink-0 items-end gap-[2px]">
                {[0, 0.2, 0.4].map((d) => (
                  <span
                    key={d}
                    className={`block h-full w-[3px] origin-bottom ${playing ? 'eq-bar' : 'scale-y-40 opacity-60'}`}
                    style={{ background: accent, animationDelay: `${-d}s` }}
                  />
                ))}
              </span>
              <span className="truncate">{track.title}</span>
            </button>
          )}
          <LangSwitch />
          <button
            ref={menuButton}
            type="button"
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            aria-label={menuOpen ? t('nav.closeMenu') : t('nav.menu')}
            onClick={() => setMenuOpen((o) => !o)}
            className={`grid size-11 shrink-0 place-items-center border md:hidden ${night ? 'border-wire' : 'border-ink/20'}`}
          >
            <span aria-hidden="true" className="relative block h-3 w-4">
              <span className={`absolute left-0 top-0 h-0.5 w-4 bg-current transition ${menuOpen ? 'translate-y-[5px] rotate-45' : ''}`} />
              <span className={`absolute bottom-0 left-0 h-0.5 w-4 bg-current transition ${menuOpen ? '-translate-y-[5px] -rotate-45' : ''}`} />
            </span>
          </button>
        </div>
      </nav>
      {menuOpen && (
        <nav
          id="site-menu"
          aria-label={t('nav.menu')}
          className={`border-t px-5 pb-6 pt-2 md:hidden ${night ? 'border-wire' : 'border-ink/10'}`}
        >
          <ul>
            {LINKS.map((l) => (
              <li key={l.href} className={`border-b ${night ? 'border-wire' : 'border-ink/10'}`}>
                <a
                  href={l.href}
                  aria-current={active === l.href.slice(1) ? 'location' : undefined}
                  onClick={() => setMenuOpen(false)}
                  className={`flex min-h-11 items-center gap-4 py-3 ${night ? 'tabular-nums text-sm' : 'font-display text-3xl'}`}
                >
                  {t(l.key)}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
    </>
  )
}
