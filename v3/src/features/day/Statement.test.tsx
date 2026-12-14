import { render, screen } from '@testing-library/react'
import { Statement } from './Statement'
import { useLang } from '../../store/lang'

it('says who Aqours are, plainly, in English and Japanese', () => {
  useLang.getState().setLang('en')
  const { container, rerender } = render(<Statement />)
  expect(screen.getByRole('heading', { level: 2, name: 'A school idol group from a town by the sea' })).toBeInTheDocument()
  expect(container.querySelector('h2 em')).toBeNull()
  expect(container.textContent).not.toContain('*')
  // Readable at once: no words dimmed until scrolled past.
  for (const el of container.querySelectorAll('p *')) expect((el as HTMLElement).style.opacity).toBe('')

  useLang.getState().setLang('ja')
  rerender(<Statement />)
  expect(screen.getByRole('heading', { level: 2, name: '海辺の町のスクールアイドル。' })).toBeInTheDocument()
  useLang.getState().setLang('en')
})
