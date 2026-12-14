import { render, screen } from '@testing-library/react'
import { SectionHeading } from './SectionHeading'
import { useLang } from '../store/lang'

it('shows the title once, in the chosen language, with no translated subtitle', () => {
  useLang.getState().setLang('en')
  const { container, rerender } = render(<SectionHeading title="members.h2" />)
  expect(screen.getByRole('heading', { level: 2, name: 'The nine of Uranohoshi' })).toBeInTheDocument()
  expect(screen.queryByText('浦の星の9人')).toBeNull()
  expect(container.querySelectorAll('p')).toHaveLength(0)
  rerender(<SectionHeading title="members.h2" lead="subunits.lead" />)
  expect(container.querySelectorAll('p')).toHaveLength(1)
})
