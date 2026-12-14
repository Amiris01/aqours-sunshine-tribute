import type { Lang } from '@shared/content/types'

export function fmtTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00'
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

export function formatBirthday(birth: { month: number; day: number }, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === 'ja' ? 'ja-JP' : 'en-US', {
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(2000, birth.month - 1, birth.day)))
}

/**
 * Dates in the content are written "YYYY", "YYYY.MM" or "YYYY.MM.DD". Every date on the
 * page goes through here, so it reads one way per language: "May 11, 2016" / "2016年5月11日".
 * `withYear: false` leaves the year out (the timeline shows it as the row heading).
 */
export function formatDate(date: string, lang: Lang, { withYear = true } = {}): string {
  const [y, m, d] = date.split('.').map(Number)
  if (!m) return withYear ? String(y) : ''
  return new Intl.DateTimeFormat(lang === 'ja' ? 'ja-JP' : 'en-US', {
    ...(withYear ? { year: 'numeric' } : {}),
    month: 'long',
    ...(d ? { day: 'numeric' } : {}),
    timeZone: 'UTC',
  } as Intl.DateTimeFormatOptions).format(new Date(Date.UTC(y!, m - 1, d ?? 1)))
}
