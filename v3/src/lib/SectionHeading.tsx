import { useT, type Key } from '../i18n'

/** Section title in display type, with an optional lead. Colours follow the phase. */
export function SectionHeading({
  title,
  lead,
  className = '',
}: {
  title: Key
  lead?: Key
  className?: string
}) {
  const t = useT()
  return (
    <header className={`max-w-4xl ${className}`}>
      <h2 className="font-display text-title leading-[1.05]">{t(title)}</h2>
      {lead && <p className="mt-6 max-w-[56ch] text-lg leading-relaxed">{t(lead)}</p>}
    </header>
  )
}
