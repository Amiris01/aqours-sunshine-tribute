import { members } from '../content/members'
import { pick, type Lang } from '@shared/content/types'
import { dict } from '../i18n'
import { formatBirthday } from './format'

// M PLUS 2 comes from Google Fonts in many small unicode-range slices, each fetched the
// first time a character on screen needs it. A member's page shows kanji the rest of the
// page may not (her name, her profile), so opening it pulled a slice in mid-morph and the
// font swap re-laid-out the whole page during the animation. Asking for those glyphs while
// the page is idle has them ready before anyone opens a profile.

/** Every character a member's page can show in `lang`, each once. */
export function profileGlyphs(lang: Lang): string {
  const d = dict[lang] as Record<string, string>
  const parts: string[] = []
  for (const m of members) {
    parts.push(m.jp, m.cv, m.cvJp, m.unit, m.blood, formatBirthday(m.birth, lang), pick(m.zodiac, lang), pick(m.colorName, lang), pick(m.trademark, lang))
  }
  for (const [k, v] of Object.entries(d)) if (/^(profile|grade|blurb|members)\./.test(k)) parts.push(v)
  return [...new Set(parts.join(''))].join('')
}

/** Load the glyphs of `text` at each weight (no-op where the Font Loading API is missing). */
export async function warmGlyphs(text: string, weights: number[], family = 'M PLUS 2'): Promise<void> {
  const fonts = (document as Document & { fonts?: FontFaceSet }).fonts
  if (!fonts?.load) return
  await Promise.all(weights.map((w) => fonts.load(`${w} 16px "${family}"`, text).catch(() => [])))
}
