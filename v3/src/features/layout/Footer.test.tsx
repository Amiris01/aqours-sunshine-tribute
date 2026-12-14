import { render, screen } from '@testing-library/react'
import { Footer } from './Footer'
import { useLang } from '../../store/lang'

it('closes with the credits alone: no marquee, no colour stripe', () => {
  useLang.getState().setLang('en')
  render(<Footer />)
  const foot = screen.getByRole('contentinfo')
  expect(screen.queryByRole('marquee')).toBeNull()
  expect(foot.querySelector('.marquee-track')).toBeNull()
  expect(foot).toHaveTextContent('fan-made site')
  expect(foot).toHaveTextContent('kachagain.com')
  expect(foot.querySelectorAll('[data-testid="house-light"]')).toHaveLength(0)
})
