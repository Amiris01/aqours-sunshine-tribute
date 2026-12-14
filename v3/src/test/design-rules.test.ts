import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { en } from '../i18n/en'
import { ja } from '../i18n/ja'

// Guard rails from the 2026-12-04 design cleanup: patterns the research flags as
// generic "AI template" UI, removed on purpose. If one is needed again, change this list deliberately.
const FORBIDDEN: [RegExp, string][] = [
  [/bg-clip-text/, 'gradient text'],
  [/\bfont-mono\b/, 'monospace "tech" labels'],
  [/\bfont-serif\b|\bfont-mincho\b/, 'one-word italic serif accents'],
  [/\buppercase\b[^"'`]*\btracking-\[0\.\d+em\]|\btracking-\[0\.\d+em\][^"'`]*\buppercase\b/, 'tracked all-caps eyebrow labels'],
  [/animate-pulse/, 'pulsing "live" dots'],
  [/group-hover:scale-|hover:scale-/, 'uniform hover zoom'],
  [/shadow-\[0_0_\d+px/, 'glow shadows'],
  [/backdrop-blur|backdrop-filter/, 'glassmorphism (background blur)'],
  [/✦|✨|⭐/, 'sparkle glyph decoration'],
  // 2026-12-10 polish: captions bottom out at 14px; type has two weights (400, 700).
  [/\btext-xs\b|text-\[(1[01]|[0-9])px\]/, 'captions under 14px'],
  [/\bfont-(black|extrabold|semibold|medium|light|thin)\b/, 'weights other than 400 and 700'],
]

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    if (statSync(p).isDirectory()) return files(p)
    return /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f) ? [p] : []
  })
}

it.each(FORBIDDEN)('never uses %s (%s)', (pattern) => {
  const hits = files(resolve('src')).filter((f) => pattern.test(readFileSync(f, 'utf8')))
  expect(hits).toEqual([])
})

it('writes visible copy without em dashes (an AI-writing tell) or invented tagline triads', async () => {
  const { releases } = await import('../content/discography')
  const { timeline } = await import('../content/timeline')
  const { members } = await import('../content/members')
  const copy: [string, string][] = [
    ...Object.entries(en), ...Object.entries(ja),
    ...releases.flatMap((r) => [[`${r.id} en`, r.blurb.en], [`${r.id} ja`, r.blurb.ja]] as [string, string][]),
    ...timeline.flatMap((m) => [[m.date, m.text.en], [m.date, m.text.ja]] as [string, string][]),
    ...members.flatMap((m) => [[m.slug, m.trademark.en], [m.slug, m.trademark.ja]] as [string, string][]),
  ]
  for (const [k, v] of copy) expect(v, k).not.toMatch(/—|――/)
  expect(Object.keys(en).filter((k) => k.startsWith('subunit.tagline'))).toEqual([])
})

it('writes copy without *accent* markers', () => {
  for (const [k, v] of [...Object.entries(en), ...Object.entries(ja)]) expect(v, k).not.toMatch(/\*/)
})

it('loads the chosen pairing: M PLUS Rounded 1c (headings, after the logo) + M PLUS 2 (body)', () => {
  const html = readFileSync(resolve('index.html'), 'utf8')
  const families = [...html.matchAll(/family=([^:&"]+)/g)].map((m) => m[1])
  expect(families).toEqual(['M+PLUS+Rounded+1c', 'M+PLUS+2'])
  // Display at 700, body at 400 and 700: the page uses two weights, not four.
  expect(html).toContain('M+PLUS+Rounded+1c:wght@700&')
  expect(html).toContain('M+PLUS+2:wght@400;700&')
  const css = readFileSync(resolve('src/styles/index.css'), 'utf8')
  expect(css).toMatch(/\.font-display \{ font-weight: 700;/)
})

it('never lets a global wrapping rule override single-line truncation (text-wrap shorthand resets nowrap)', () => {
  const css = readFileSync(resolve('src/styles/index.css'), 'utf8')
  // Only the style longhand is allowed; the `text-wrap` shorthand would also set the wrap mode.
  expect(css).not.toMatch(/(^|[\s{;])text-wrap:\s*(balance|pretty)/)
})
