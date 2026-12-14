import { timeline, type Milestone } from '../../content/timeline'
import { pick } from '@shared/content/types'
import { SectionHeading } from '../../lib/SectionHeading'
import { formatDate } from '../../lib/format'
import { useLang } from '../../store/lang'

function byYear(items: Milestone[]) {
  const groups = new Map<string, Milestone[]>()
  for (const m of items) {
    const y = m.date.slice(0, 4)
    groups.set(y, [...(groups.get(y) ?? []), m])
  }
  return [...groups]
}

/**
 * Ten years as a plain running list: the year large on the left, what happened on
 * the right, a rule between years.
 */
export function Journey() {
  const lang = useLang((s) => s.lang)
  return (
    <section id="journey" className="relative scroll-mt-14 bg-night pt-12 text-moon md:pt-16">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <SectionHeading title="journey.h2" />
        <div className="mt-12 border-b border-wire">
          {byYear(timeline).map(([year, items]) => (
            <div
              key={year}
              className="grid gap-3 border-t border-wire py-7 md:grid-cols-[10rem_1fr] md:gap-10"
            >
              <h3 className="font-display text-4xl leading-none tabular-nums md:text-5xl">{year}</h3>
              <ol className="space-y-3 md:pt-2">
                {items.map((m) => {
                  return (
                    <li
                      key={m.date + m.text.en}
                      data-live={m.live ? 'true' : 'false'}
                      className="grid grid-cols-[5.5rem_1fr] items-baseline gap-4 text-lg"
                    >
                      <span className="text-sm text-mono">{formatDate(m.date, lang, { withYear: false })}</span>
                      <span>
                        {pick(m.text, lang)}
                      </span>
                    </li>
                  )
                })}
              </ol>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
