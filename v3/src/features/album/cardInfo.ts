import type { Card } from '../../content/cards'
import { members } from '../../content/members'
import type { Lang } from '@shared/content/types'

const bySlug = new Map(members.map((m) => [m.slug, m]))

/** Her given name in English; her full name in Japanese, where given names alone read oddly. */
export function shortName(slug: string, lang: Lang): string {
  const m = bySlug.get(slug)
  if (!m) return slug
  return lang === 'ja' ? m.jp : m.name.split(' ')[0]!
}
export const cardNames = (c: Card, lang: Lang) => c.members.map((s) => shortName(s, lang)).join(lang === 'ja' ? '・' : ' & ')

/** The card's backdrop: her colour, flat; on a pair card, half and half. */
export function cardTint(c: Card): string {
  const tints = c.members.map((s) => `color-mix(in oklab, ${bySlug.get(s)?.color ?? '#3d9be9'} 34%, white)`)
  const [a, b] = tints
  return b ? `linear-gradient(90deg, ${a} 50%, ${b} 50%)` : a!
}
