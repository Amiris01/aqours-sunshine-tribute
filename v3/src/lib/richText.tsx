import type { ReactNode } from 'react'

/**
 * Copy can mark accent words with *asterisks*; they render in the serif
 * (mincho in Japanese). `wrap` receives every word (plain or accented) so a
 * caller can light words one by one; whitespace is kept between them.
 */
export function renderRich(s: string, wrap?: (word: ReactNode, i: number) => ReactNode): ReactNode[] {
  const out: ReactNode[] = []
  let i = 0
  s.split('*').forEach((seg, k) => {
    for (const part of seg.split(/(\s+)/)) {
      if (!part) continue
      if (/^\s+$/.test(part)) {
        out.push(part)
        continue
      }
      const node = k % 2 === 1 ? <em key={`e${i}`} className="rich">{part}</em> : part
      out.push(wrap ? wrap(node, i) : node)
      i++
    }
  })
  return out
}
