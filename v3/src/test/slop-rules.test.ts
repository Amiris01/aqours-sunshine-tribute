import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { en } from '../i18n/en'
import { ja } from '../i18n/ja'

// Second cleanup pass (2026-12-04), from Anthropic's frontend-design guidance and the
// 2026 "AI slop" catalogues (925studios, Sailop, Pangram, ux-skill ban list): template
// chrome that turns up whatever the subject. Each rule names the tell it guards against.

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    if (statSync(p).isDirectory()) return files(p)
    return /\.tsx$/.test(f) && !/\.test\.tsx$/.test(f) ? [p] : []
  })
}
// Comments are notes for developers, not page text: strip them before matching.
const uncomment = (s: string) => s.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
const sources = files(resolve('src')).map((f) => [f.replace(/.*src[\\/]/, ''), uncomment(readFileSync(f, 'utf8'))] as const)
const hits = (re: RegExp) => sources.filter(([, s]) => re.test(s)).map(([f]) => f)

it("never appends an arrow ('→', '↓', '↗') to link or button text", () => {
  expect(hits(/<span[^>]*>[→↓↗←↑]<\/span>|[A-Za-z)}]\s*[→↓↗←↑]\s*</)).toEqual([])
  for (const [k, v] of [...Object.entries(en), ...Object.entries(ja)]) expect(v, k).not.toMatch(/[→↓↗←↑]/)
})

it("never joins meta strings with middle dots ('A · B')", () => {
  expect(hits(/\{' · '\}|`[^`]*\} · [^`]*`|>[^<{]* · [^<]*</)).toEqual([])
  for (const [k, v] of Object.entries(en)) expect(v, k).not.toMatch(/ · /)
})

it("never builds labels as 'WORD — fragment'", () => {
  expect(hits(/ — \$\{|\} — \{|>[^<]* — [^<]*</)).toEqual([])
})

it('has no eyebrow kicker labels above headings', () => {
  expect(Object.keys(en).filter((k) => /kicker|eyebrow/.test(k))).toEqual([])
})

it('does not fade or slide sections in as they scroll into view (one orchestrated moment instead)', () => {
  expect(hits(/whileInView/)).toEqual([])
})

it('does not lift cards on hover (a raised penlight or a member stepping forward is not a card lift)', () => {
  expect(hits(/hover:-translate-y-(0\.5|1)\b/)).toEqual([])
})

it('does not number things that are not a sequence (nav links)', () => {
  const nav = sources.find(([f]) => /TopBar\.tsx$/.test(f))![1]
  expect(nav).not.toMatch(/no: '\d\d'/)
})

it('writes plain copy: no hype adjectives or stat-line summaries', () => {
  const HYPE = /\b(legendary|sun-soaked|radiant|unlock|empower|seamless|elevate|cutting-edge|next-level|immersive|vibrant|unforgettable)\b/i
  for (const [k, v] of Object.entries(en)) expect(v, k).not.toMatch(HYPE)
  expect(Object.keys(en)).not.toContain('about.foot')
})

it("uses one possessive for the group: Aqours', not Aqours's", () => {
  for (const [k, v] of Object.entries(en)) expect(v, k).not.toMatch(/Aqours's/)
})

it('has no scrolling text marquee', () => {
  expect(hits(/\bMarquee\b|marquee-track/)).toEqual([])
})

// Third pass (2026-12-04), from 20+ sources and two published detectors (design-slop-cop, impeccable):
// what turned into a tell once everyone had stopped using purple gradients. See docs/DESIGN-AUDIT.md.
const css = readFileSync(resolve('src/styles/index.css'), 'utf8')
const html = readFileSync(resolve('index.html'), 'utf8')

it('sets no text in a font the AI-design detectors list', () => {
  const LISTED = /Inter\b|Roboto|Geist|Space[+ ]Grotesk|Instrument[+ ](Serif|Sans)|Fraunces|Bricolage|\bSora\b|Syne|Newsreader|Playfair|Plus[+ ]Jakarta|DM[+ ]Sans|Manrope|Outfit|Poppins|Young[+ ]Serif/
  expect(css).not.toMatch(LISTED)
  expect(html).not.toMatch(LISTED)
})

it('has no cream or beige page colour (the second-generation default)', () => {
  for (const [, name, hex] of css.matchAll(/--color-([\w-]+):\s*(#[0-9a-f]{6})/gi)) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex!.slice(i, i + 2), 16)) as [number, number, number]
    const cream = Math.min(r, g, b) > 195 && r > b + 6 && r >= g && g > b
    expect(cream, `--color-${name} ${hex} is cream`).toBe(false)
  }
})

it('has no decoration that stands for nothing: noise grain, generated line fields, stripes, lines that follow the scroll', () => {
  expect(css).not.toMatch(/feTurbulence|repeating-(linear|radial)-gradient|journey-fill/)
  expect(hits(/ContourField|repeating-(linear|radial)-gradient|scrollYProgress, background|scroll-progress|journey-line/)).toEqual([])
})

it('puts no soft drop shadow under the cut-out art, and no text below 12px', () => {
  expect(hits(/drop-shadow-\[0_/)).toEqual([])
  expect(hits(/text-\[(9|10|11)px\]/)).toEqual([])
})

it('introduces each member with facts, not flattery, and the link preview in the same voice', () => {
  const PROMO = /\b(boundless\w*|irresistible|flair|blossom\w*|whole new world|shines?|found her|lifelong|heart|radiant|gifted|dignified|free-spirited|celebrat\w+|with love|showcas\w+|vibrant|journey|testament|pivotal)\b/i
  for (const [k, v] of Object.entries(en)) if (/^(blurb|foot|about|album|members|meta)\./.test(k)) expect(v, k).not.toMatch(PROMO)
  for (const [, v] of html.matchAll(/(?:content="|<title>)([^"<]{12,})/g)) {
    if (v!.includes('default-src')) continue
    expect(v).not.toMatch(/—/)
    expect(v).not.toMatch(/nine \w+, nine \w+|their \w+, their \w+/i)
  }
})

// Fourth pass (2026-12-04), found by eye on the rendered page.
it('divides sections with a plain edge, not a wave', () => {
  expect(hits(/preserveAspectRatio="none"/).filter((f) => !/(Sea|Dusk)\.tsx$/.test(f))).toEqual([]) // those two are pictures of the sea
})

it('says a thing once: no strip of meta data under the CD, no title repeated as its own romanization', () => {
  const disc = sources.find(([f]) => /Discography\.tsx$/.test(f))![1]
  expect(disc).not.toMatch(/justify-between/)
  expect(disc).toMatch(/r\.title !== r\.titleJp/)
})

it('gives no random colour to what has none (dots in the timeline), and no neon cyan on black', () => {
  expect(sources.find(([f]) => /Journey\.tsx$/.test(f))![1]).not.toMatch(/rounded-full|color/)
  expect(readFileSync(resolve('src/content/discography.ts'), 'utf8')).not.toMatch(/#(3FD6FF|00FFFF|22D3EE|06B6D4)/i)
})

it('spells the American way throughout', () => {
  for (const [k, v] of Object.entries(en)) expect(v, k).not.toMatch(/colour|favourite|centre/i)
})
