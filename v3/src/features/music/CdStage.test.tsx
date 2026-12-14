import { render, screen } from '@testing-library/react'
import { CdStage } from './CdStage'

it('shows the jacket with its alt text and a decorative disc behind it', () => {
  const { container } = render(<CdStage id="m01" cover="/c.jpg" alt="M01 cover art" spinning={false} />)
  expect(screen.getByRole('img', { name: 'M01 cover art' })).toHaveAttribute('src', '/c.jpg')
  const disc = container.querySelector('.cd-out')!
  expect(disc).toHaveAttribute('aria-hidden', 'true')
  expect(disc.querySelector('img')).toHaveAttribute('alt', '')
})

it('spins the disc only while the song plays, and stops it where it is otherwise', () => {
  const { container, rerender } = render(<CdStage id="m01" cover="/c.jpg" alt="x" spinning={false} />)
  expect(container.querySelector('.cd-spin')!.className).toMatch(/animation-play-state:paused/)
  rerender(<CdStage id="m01" cover="/c.jpg" alt="x" spinning />)
  expect(screen.getByTestId('cd-stage')).toHaveAttribute('data-spinning', 'true')
  expect(container.querySelector('.cd-spin')!.className).not.toMatch(/paused/)
})
