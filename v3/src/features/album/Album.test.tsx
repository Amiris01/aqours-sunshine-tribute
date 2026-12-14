import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Album, FIRST, PAGE, SMALL_REST } from './Album'
import { cards, cardsOf } from '../../content/cards'
import { useLang } from '../../store/lang'
import { useAlbum } from '../../store/album'

beforeEach(() => {
  useLang.getState().setLang('en')
  useAlbum.setState({ member: null, set: null, unidolized: false, openCardId: null })
})

const grid = () => within(screen.getByRole('list')).getAllByRole('button')

it('opens on two rows of cards, then shows more a page at a time', async () => {
  const user = userEvent.setup()
  render(<Album />)
  expect(screen.getByText(`${cards.length} cards`)).toBeInTheDocument()
  expect(FIRST).toBe(8) // two rows on a wide screen
  expect(grid()).toHaveLength(Math.min(FIRST, cards.length))
  await user.click(screen.getByRole('button', { name: /^Show \d+ more$/ }))
  expect(grid()).toHaveLength(Math.min(FIRST + PAGE, cards.length))
})

it('filters to one member and starts again at one page', async () => {
  const user = userEvent.setup()
  render(<Album />)
  await user.click(screen.getByRole('button', { name: 'Ruby', pressed: false }))
  expect(screen.getByRole('button', { name: 'Ruby', pressed: true })).toHaveAttribute('aria-pressed', 'true')
  const ruby = cardsOf('ruby')
  expect(screen.getByText(`${ruby.length} cards`)).toBeInTheDocument()
  for (const b of grid()) expect(b.getAttribute('aria-label')).toMatch(/Ruby/)
})

it('swaps thumbnails to pre-idolized art where a card has it', async () => {
  const user = userEvent.setup()
  render(<Album />)
  const first = cards[0]!
  const img = () => grid()[0]!.querySelector('img')!
  expect(img().getAttribute('src')).toMatch(new RegExp(`/${first.id}-s\\.png$`))
  await user.click(screen.getByRole('button', { name: 'Before idolizing' }))
  expect(img().getAttribute('src')).toMatch(new RegExp(`/${first.id}${first.unidolized ? '_t' : ''}-s\\.png$`))
})

it('opens a card, steps through with the keyboard, and returns focus on close', async () => {
  const user = userEvent.setup()
  render(<Album />)
  await user.click(grid()[0]!)
  const dialog = await screen.findByRole('dialog')
  expect(dialog).toHaveTextContent(`UR #${cards[0]!.id}`)
  expect(within(dialog).getByText(cards[0]!.set!)).toBeInTheDocument()

  await user.keyboard('{ArrowRight}')
  expect(screen.getByRole('dialog')).toHaveTextContent(`UR #${cards[1]!.id}`)

  await user.keyboard('{Escape}')
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  await waitFor(() => expect(grid()[1]).toHaveFocus())
})

it('uses Japanese names and set names in Japanese', () => {
  useLang.getState().setLang('ja')
  render(<Album />)
  expect(screen.getByRole('button', { name: '黒澤ルビィ' })).toBeInTheDocument()
  expect(screen.getByText(`${cards.length}枚`)).toBeInTheDocument()
})

it('swipes between cards and down to close on touch screens', async () => {
  const { fireEvent } = await import('@testing-library/react')
  const user = userEvent.setup()
  render(<Album />)
  await user.click(grid()[0]!)
  const dialog = await screen.findByRole('dialog')
  const swipe = (dx: number, dy: number) => {
    fireEvent.pointerDown(dialog, { clientX: 200, clientY: 300, pointerType: 'touch' })
    fireEvent.pointerUp(dialog, { clientX: 200 + dx, clientY: 300 + dy, pointerType: 'touch' })
  }
  swipe(-140, 0)
  expect(screen.getByRole('dialog')).toHaveTextContent(`UR #${cards[1]!.id}`)
  swipe(0, 180)
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
})

it('narrows to one set, together with the member, and drops a set she is not in', async () => {
  const user = userEvent.setup()
  render(<Album />)
  const pick = screen.getByRole('combobox', { name: 'Set' })
  await user.selectOptions(pick, 'Awaken the power')
  // Nine: one more than two rows, so all of them at once.
  expect(grid()).toHaveLength(9)
  expect(screen.getByText('9 cards')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Ruby', pressed: false }))
  expect(grid()).toHaveLength(1)
  expect(screen.getByText('1 card')).toBeInTheDocument()
  // A set without Ruby in it: choosing her goes back to all of hers.
  await user.click(screen.getByRole('button', { name: 'Everyone' }))
  const without = cards.find((c) => c.set && !cards.some((d) => d.set === c.set && d.members.includes('ruby')))!
  await user.selectOptions(pick, without.set!)
  await user.click(screen.getByRole('button', { name: 'Ruby', pressed: false }))
  expect(pick).toHaveValue('')
  expect(screen.getByText(`${cardsOf('ruby').length} cards`)).toBeInTheDocument()
})

it('shows all of one member\'s cards at once, with no button for the last few', async () => {
  const user = userEvent.setup()
  render(<Album />)
  await user.click(screen.getByRole('button', { name: 'Ruby', pressed: false }))
  const ruby = cardsOf('ruby')
  expect(ruby.length).toBeGreaterThan(FIRST)
  expect(ruby.length - FIRST).toBeLessThanOrEqual(SMALL_REST)
  expect(grid()).toHaveLength(ruby.length)
  expect(screen.queryByRole('button', { name: /^Show \d+ more$/ })).not.toBeInTheDocument()
})

it('counts a single card as “1 card” (1枚 in Japanese)', async () => {
  const user = userEvent.setup()
  const { rerender } = render(<Album />)
  await user.selectOptions(screen.getByRole('combobox', { name: 'Set' }), 'Awaken the power')
  await user.click(screen.getByRole('button', { name: 'Ruby', pressed: false }))
  expect(screen.getByText('1 card')).toBeInTheDocument()
  expect(screen.queryByText('1 cards')).not.toBeInTheDocument()
  act(() => useLang.getState().setLang('ja'))
  rerender(<Album />)
  expect(screen.getByText('1枚')).toBeInTheDocument()
})
