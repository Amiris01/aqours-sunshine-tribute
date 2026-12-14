import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Members } from './Members'
import { useLang } from '../../store/lang'
import { useMemberView } from '../../store/memberView'

beforeEach(() => {
  useLang.getState().setLang('en')
  useMemberView.getState().close()
  useMemberView.setState({ opener: null })
})

it('renders nine member tickets in the chosen order', () => {
  render(<Members />)
  const cards = screen.getAllByRole('button', { name: /^Open / })
  expect(cards).toHaveLength(9)
  expect(cards[0]).toHaveAccessibleName('Open Chika Takami')
  expect(cards[1]).toHaveAccessibleName('Open You Watanabe')
  expect(cards[1]).not.toHaveTextContent('No.02') // her place in the order is not a label
  expect(cards[8]).toHaveAccessibleName('Open Mari Ohara')
})

it('opens a member, shows verified profile, navigates, and returns focus on close', async () => {
  const user = userEvent.setup()
  render(<Members />)
  await user.click(screen.getByRole('button', { name: 'Open Chika Takami' }))
  const dialog = await screen.findByRole('dialog')
  expect(within(dialog).getByRole('heading', { name: 'Chika Takami' })).toBeInTheDocument()
  expect(dialog).toHaveTextContent('August 1')
  expect(dialog).toHaveTextContent('157 cm')

  await user.keyboard('{ArrowRight}')
  expect(within(screen.getByRole('dialog')).getByRole('heading', { name: 'You Watanabe' })).toBeInTheDocument()
  expect(screen.getByRole('dialog')).toHaveTextContent('CYaRon!')
  expect(screen.getByRole('dialog')).toHaveTextContent('AB')

  await user.keyboard('{Escape}')
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  await waitFor(() => expect(screen.getByRole('button', { name: 'Open You Watanabe' })).toHaveFocus())
})

it('switches language while open without closing', async () => {
  render(<Members />)
  await userEvent.click(screen.getByRole('button', { name: 'Open Chika Takami' }))
  const dialog = await screen.findByRole('dialog')
  expect(dialog).toHaveTextContent('Birthday')
  act(() => useLang.getState().setLang('ja'))
  expect(screen.getByRole('dialog')).toHaveTextContent('誕生日')
  expect(screen.getByRole('dialog')).toHaveTextContent('8月1日')
  expect(within(screen.getByRole('dialog')).getByRole('heading', { name: 'Chika Takami' })).toBeInTheDocument()
})

it('lets the member view scroll itself instead of the page behind (Lenis)', async () => {
  render(<Members />)
  await userEvent.click(screen.getByRole('button', { name: 'Open Chika Takami' }))
  expect(await screen.findByRole('dialog')).toHaveAttribute('data-lenis-prevent')
})

it('closes when clicking the backdrop outside the content', async () => {
  render(<Members />)
  await userEvent.click(screen.getByRole('button', { name: 'Open Chika Takami' }))
  await screen.findByRole('dialog')
  await userEvent.click(screen.getByTestId('member-backdrop'))
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
})

it('prints her birthday in words on her card, and leaves her unit to the Units section', () => {
  render(<Members />)
  const chika = screen.getByRole('button', { name: 'Open Chika Takami' })
  expect(chika).toHaveTextContent('August 1')
  expect(chika).not.toHaveTextContent('08.01')
  expect(chika).not.toHaveTextContent('CYaRon!')
})

it('slides the next member in from the direction you move', async () => {
  const user = userEvent.setup()
  render(<Members />)
  await user.click(screen.getByRole('button', { name: 'Open Chika Takami' }))
  await screen.findByRole('dialog')
  await user.keyboard('{ArrowRight}')
  expect(screen.getByTestId('member-art')).toHaveAttribute('data-direction', '1')
  await user.keyboard('{ArrowLeft}')
  expect(screen.getByTestId('member-art')).toHaveAttribute('data-direction', '-1')
})

it('lays the profile out as one fixed page from tablets up, and lets it scroll on phones', async () => {
  render(<Members />)
  await userEvent.click(screen.getByRole('button', { name: 'Open Chika Takami' }))
  const dialog = await screen.findByRole('dialog')
  expect(dialog.className).toMatch(/(^|\s)overflow-y-auto(\s|$)/)
  expect(dialog.className).toMatch(/(^|\s)md:overflow-hidden(\s|$)/)
  expect(screen.getByTestId('member-backdrop').className).toMatch(/(^|\s)md:h-dvh(\s|$)/)
})


it('lets you flip through her latest cards in the spread', async () => {
  const { cardsOf } = await import('../../content/cards')
  const user = userEvent.setup()
  render(<Members />)
  await user.click(screen.getByRole('button', { name: 'Open Chika Takami' }))
  const dialog = await screen.findByRole('dialog')
  const strip = within(dialog).getByRole('group', { name: 'Her cards' })
  const thumbs = within(strip).getAllByRole('button')
  expect(thumbs).toHaveLength(6)
  const latest = cardsOf('chika').slice(-1)[0]!
  await user.click(thumbs[5]!)
  expect(thumbs[5]).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByTestId('member-art').querySelector('img')!.getAttribute('src')).toMatch(new RegExp(`/${latest.id}\.png$`))
  expect(within(dialog).getByRole('button', { name: /^See her \d+ cards$/ })).toBeInTheDocument()
})

it('swipes between members and down to close on touch screens', async () => {
  const { fireEvent } = await import('@testing-library/react')
  render(<Members />)
  await userEvent.click(screen.getByRole('button', { name: 'Open Chika Takami' }))
  const dialog = await screen.findByRole('dialog')
  const swipe = (dx: number, dy: number) => {
    fireEvent.pointerDown(dialog, { clientX: 200, clientY: 300, pointerType: 'touch' })
    fireEvent.pointerUp(dialog, { clientX: 200 + dx, clientY: 300 + dy, pointerType: 'touch' })
  }
  swipe(-140, 0)
  expect(within(screen.getByRole('dialog')).getByRole('heading', { name: 'You Watanabe' })).toBeInTheDocument()
  swipe(140, 0)
  expect(within(screen.getByRole('dialog')).getByRole('heading', { name: 'Chika Takami' })).toBeInTheDocument()
  swipe(0, 180)
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
})

it('shows each member’s name in Japanese when the page is in Japanese', () => {
  useLang.getState().setLang('ja')
  render(<Members />)
  const chika = screen.getAllByRole('button')[0]!
  expect(chika).toHaveTextContent('高海千歌')
  useLang.getState().setLang('en')
})
