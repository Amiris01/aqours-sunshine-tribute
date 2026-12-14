import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Penlights } from './Penlights'
import { useMemberView } from '../../store/memberView'
import { useLang } from '../../store/lang'

beforeEach(() => {
  useLang.getState().setLang('en')
  useMemberView.getState().close()
})

it('shows nine penlights in member order that open that member', async () => {
  render(<Penlights />)
  const lights = screen.getAllByRole('button')
  expect(lights).toHaveLength(9)
  expect(lights[0]).toHaveAccessibleName("Chika: open profile")
  await userEvent.click(screen.getByRole('button', { name: 'Riko: open profile' }))
  expect(useMemberView.getState().openNum).toBe('02')
  expect(useMemberView.getState().opener).toBe(screen.getByRole('button', { name: 'Riko: open profile' }))
})

it('sways with the crowd only while music is playing', async () => {
  const { usePlayer } = await import('../../store/player')
  const { act } = await import('@testing-library/react')
  usePlayer.getState().close()
  render(<Penlights />)
  const nav = screen.getByRole('navigation')
  expect(nav).toHaveAttribute('data-sway', 'false')
  act(() => {
    usePlayer.getState().playAt(0)
    usePlayer.getState().report({ position: 1, duration: 90, paused: false, buffering: false })
  })
  expect(nav).toHaveAttribute('data-sway', 'true')
  act(() => usePlayer.getState().close())
})

it('draws each penlight as a blade with a handle', () => {
  render(<Penlights />)
  expect(screen.getAllByTestId('blade')).toHaveLength(9)
  expect(screen.getAllByTestId('blade-handle')).toHaveLength(9)
})

it('on a touch screen, the first tap lights her colour and the second opens her profile', () => {
  const lit: (string | null)[] = []
  render(<Penlights onHover={(s) => lit.push(s)} />)
  const ruby = screen.getByRole('button', { name: 'Ruby: open profile' })
  const tap = () => ruby.dispatchEvent(new window.PointerEvent('click', { bubbles: true, pointerType: 'touch' }))
  tap()
  expect(lit.at(-1)).toBe('ruby')
  expect(useMemberView.getState().openNum).toBeNull()
  tap()
  expect(useMemberView.getState().openNum).not.toBeNull()
})

it('ignores the mouse events a touch screen fakes, so a tap is not taken for a hover', () => {
  const lit: (string | null)[] = []
  render(<Penlights onHover={(s) => lit.push(s)} />)
  const you = screen.getByRole('button', { name: 'You: open profile' })
  you.dispatchEvent(new window.PointerEvent('pointerover', { bubbles: true, pointerType: 'touch' }))
  expect(lit).toEqual([])
})
