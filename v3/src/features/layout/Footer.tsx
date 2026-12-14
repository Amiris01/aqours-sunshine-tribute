import { useT } from '../../i18n'

/** The credits, under a plain rule. */
export function Footer() {
  const t = useT()
  return (
    <footer className="theme-night relative overflow-hidden bg-night pb-24 pt-24 text-moon">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <div className="grid border-t border-wire pt-10 gap-8 tabular-nums text-sm leading-relaxed text-mono md:grid-cols-2">
          <p className="max-w-[60ch]">{t('foot.note')}</p>
          <p className="max-w-[60ch]">{t('foot.cards')}</p>
        </div>
      </div>
    </footer>
  )
}
