import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Every text colour the day sections use, against every day background it sits on,
// meets WCAG AA (4.5:1 body text). The hero's "Aqours" is the logotype and exempt.
const css = readFileSync(resolve('src/styles/index.css'), 'utf8')
const token = (name: string) => {
  const m = css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6})`, 'i'))
  if (!m) throw new Error(`no --color-${name}`)
  return m[1]!
}
const lum = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!
}
const contrast = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p) as [number, number]
  return (x + 0.05) / (y + 0.05)
}

it.each([
  ['ink', 'haze'], ['ink', 'sky'], ['ink', 'noon'], ['ink-soft', 'noon'], ['ink', 'bay'], ['ink-soft', 'bay'],
  ['ink', 'afternoon'], ['ink-soft', 'afternoon'], ['link', 'bay'], ['link', 'noon'], ['link', 'afternoon'],
  ['paper', 'deep'], ['moon', 'deep'],
])('%s text on %s meets 4.5:1', (fg, bg) => {
  expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5)
})
