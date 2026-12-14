import { useLang } from '../../store/lang'
import { useT } from '../../i18n'
import { prefersReducedMotion } from '@shared/lib/motionPref'
import type { Lang } from '@shared/content/types'

const OPTIONS: { lang: Lang; label: string }[] = [
  { lang: 'en', label: 'EN' },
  { lang: 'ja', label: '日本語' },
]

const FADE_MS = 140

/** Dip the page, swap the language while it's faint, then bring it back. */
function switchTo(lang: Lang) {
  const { lang: current, setLang } = useLang.getState()
  if (lang === current) return
  if (prefersReducedMotion()) return setLang(lang)
  const root = document.documentElement
  root.classList.add('lang-fade')
  window.setTimeout(() => {
    setLang(lang)
    requestAnimationFrame(() => root.classList.remove('lang-fade'))
  }, FADE_MS)
}

export function LangSwitch() {
  const t = useT()
  const lang = useLang((s) => s.lang)
  return (
    <div role="group" aria-label={t('lang.label')} className="flex shrink-0 border border-[var(--line)] p-0.5 text-sm">
      {OPTIONS.map((o) => (
        <button
          key={o.lang}
          type="button"
          aria-pressed={lang === o.lang}
          onClick={() => switchTo(o.lang)}
          className="min-h-11 min-w-11 whitespace-nowrap px-2.5 text-[var(--muted)] transition hover:text-[var(--fg)] aria-pressed:bg-[var(--fg)] aria-pressed:text-[var(--bg)]"
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
