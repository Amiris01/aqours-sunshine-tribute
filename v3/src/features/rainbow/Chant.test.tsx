import { render, screen } from '@testing-library/react'
import { Chant } from './Chant'
import { ENCORE } from './encore'

it('shows nothing while the hall is dark', () => {
  render(<Chant startedAt={null} />)
  expect(screen.getByTestId('chant')).toBeEmptyDOMElement()
  expect(screen.getByTestId('chant')).toHaveAttribute('aria-hidden', 'true')
})

it('shouts the call that is due', async () => {
  render(<Chant startedAt={performance.now() - ENCORE.calls[0] - 100} />)
  expect(await screen.findByText('Aqours!')).toHaveClass('chant-pop')
})

it("shows each count in its member's colour", async () => {
  // "2" is You's count: light blue.
  render(<Chant startedAt={performance.now() - ENCORE.stands - 60} />)
  expect(await screen.findByText('2')).toHaveStyle({ color: '#66C0FF' })
})
