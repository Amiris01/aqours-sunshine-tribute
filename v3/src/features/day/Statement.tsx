import { useT } from '../../i18n'
import { renderRich } from '../../lib/richText'

/**
 * Who Aqours are, set in the deep water the hero's sea runs into (Suruga Bay blue).
 */
export function Statement() {
  const t = useT()
  return (
    <section id="about" className="relative bg-[var(--color-deep)] px-5 py-24 text-paper md:px-10 md:py-32">
      <div className="mx-auto max-w-6xl">
        <h2 className="font-display text-display leading-[1.05] [&:lang(ja)]:leading-[1.1]">
          {renderRich(t('about.h2'))}
        </h2>
        <p className="mt-14 max-w-[38ch] text-lead leading-[1.3] text-[var(--color-moon)]">{renderRich(t('about.lead'))}</p>
      </div>
    </section>
  )
}
