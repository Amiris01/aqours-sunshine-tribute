import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Hero } from './Hero'
import { useLang } from '../../store/lang'
import { usePlayer } from '../../store/player'

beforeEach(() => {
  useLang.getState().setLang('en')
  usePlayer.getState().close()
})

it('titles the page Aqours and sets the tagline plainly', () => {
  const { container } = render(<Hero />)
  expect(screen.getByRole('heading', { level: 1, name: 'Aqours' })).toBeInTheDocument()
  expect(screen.getByText('“I want to shine!!”')).toBeInTheDocument()
  expect(container.querySelector('em')).toBeNull()
  expect(container.textContent).not.toContain('*')
})

it('stands the nine on the page as decoration', () => {
  render(<Hero />)
  const lineup = screen.getByTestId('lineup')
  expect(lineup).toHaveAttribute('aria-hidden', 'true')
  expect(lineup.querySelectorAll('img')).toHaveLength(9)
})

it('starts the setlist from the corner card, which then shows what is playing', async () => {
  render(<Hero />)
  await userEvent.click(screen.getByRole('button', { name: 'Play from M01' }))
  expect(usePlayer.getState().index).toBe(0)
  const card = screen.getByTestId('np-card')
  expect(card).toHaveTextContent('Kimi no Kokoro wa Kagayaiteru kai?')
  act(() => usePlayer.getState().close())
})
