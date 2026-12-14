import { render } from '@testing-library/react'
import { renderRich } from './richText'

it('turns *marked* words into em accents and leaves no asterisks', () => {
  const { container } = render(<p>{renderRich('Nine girls, one *shining* sea, *here*.')}</p>)
  expect([...container.querySelectorAll('em.rich')].map((e) => e.textContent)).toEqual(['shining', 'here'])
  expect(container.textContent).toBe('Nine girls, one shining sea, here.')
})

it('works on Japanese text', () => {
  const { container } = render(<p>{renderRich('*輝き*たい、今ここで。')}</p>)
  expect(container.querySelector('em.rich')).toHaveTextContent('輝き')
  expect(container.textContent).toBe('輝きたい、今ここで。')
})

it('can hand each plain word to a wrapper for scroll-lit text', () => {
  const { container } = render(<p>{renderRich('a *b* c', (w, i) => <span key={i} data-w>{w}</span>)}</p>)
  expect(container.querySelectorAll('[data-w]').length).toBe(3)
})
