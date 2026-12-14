import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TopBar } from './TopBar'
import { usePlayer } from '../../store/player'
import { useLang } from '../../store/lang'

beforeEach(() => {
  useLang.getState().setLang('en')
  usePlayer.getState().close()
})

it('links to every section', () => {
  render(<TopBar />)
  for (const [name, href] of [['Members', '#members'], ['Units', '#units'], ['Cards', '#album'], ['Setlist', '#music'], ['Timeline', '#journey'], ['Rainbow', '#rainbow']]) {
    expect(screen.getByRole('link', { name })).toHaveAttribute('href', href)
  }
})

it('switches to night colours once the live begins', async () => {
  const { act } = await import('@testing-library/react')
  const { setPhase } = await import('../../lib/phase')
  render(<TopBar />)
  expect(screen.getByRole('banner')).toHaveAttribute('data-phase', 'day')
  act(() => setPhase('night'))
  expect(screen.getByRole('banner')).toHaveAttribute('data-phase', 'night')
  // Same plain labels at night — no console-style ':' prefixes.
  expect(screen.getByRole('link', { name: 'Setlist' }).textContent).toBe('Setlist')
  act(() => setPhase('day'))
})

it('shows a now-playing pill that restores a minimized player', async () => {
  render(<TopBar />)
  expect(screen.queryByRole('button', { name: /Show player/ })).not.toBeInTheDocument()
  usePlayer.getState().playAt(0)
  usePlayer.getState().setMinimized(true)
  await userEvent.click(await screen.findByRole('button', { name: /Show player/ }))
  expect(usePlayer.getState().minimized).toBe(false)
})

it('shows a tiny equaliser in the pill while music plays', async () => {
  const { act } = await import('@testing-library/react')
  render(<TopBar />)
  act(() => {
    usePlayer.getState().playAt(0)
    usePlayer.getState().setMinimized(true)
    usePlayer.getState().report({ position: 2, duration: 90, paused: false, buffering: false })
  })
  const pill = screen.getByRole('button', { name: /Show player/ })
  expect(pill.querySelector('[data-testid="pill-eq"]')).not.toBeNull()
  act(() => usePlayer.getState().report({ position: 2, duration: 90, paused: true, buffering: false }))
  expect(pill.querySelector('[data-testid="pill-eq"]')?.getAttribute('data-playing')).toBe('false')
})

it('opens a section menu on small screens, and closes it on choosing a section or Escape', async () => {
  const user = userEvent.setup()
  render(<TopBar />)
  const button = screen.getByRole('button', { name: 'Menu' })
  expect(button).toHaveAttribute('aria-expanded', 'false')
  await user.click(button)
  expect(screen.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true')
  const menu = screen.getByRole('navigation', { name: 'Menu' })
  const links = (await import('@testing-library/react')).within(menu).getAllByRole('link')
  expect(links.map((l) => l.getAttribute('href'))).toEqual(['#members', '#units', '#album', '#music', '#journey', '#rainbow'])
  await user.click(links[3]!)
  expect(screen.queryByRole('navigation', { name: 'Menu' })).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Menu' }))
  await user.keyboard('{Escape}')
  expect(screen.queryByRole('navigation', { name: 'Menu' })).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Menu' })).toHaveFocus()
})

it('marks the section being read in the bar', async () => {
  const { act } = await import('@testing-library/react')
  const section = document.createElement('section')
  section.id = 'music'
  document.body.appendChild(section)
  let fire: (e: { target: Element; isIntersecting: boolean }[]) => void = () => {}
  const Original = globalThis.IntersectionObserver
  globalThis.IntersectionObserver = class {
    constructor(cb: typeof fire) { fire = cb }
    observe() {}
    disconnect() {}
  } as unknown as typeof IntersectionObserver
  try {
    render(<TopBar />)
    expect(screen.getByRole('link', { name: 'Setlist' })).not.toHaveAttribute('aria-current')
    act(() => fire([{ target: section, isIntersecting: true }]))
    expect(screen.getByRole('link', { name: 'Setlist' })).toHaveAttribute('aria-current', 'location')
    expect(screen.getByRole('link', { name: 'Members' })).not.toHaveAttribute('aria-current')
  } finally {
    globalThis.IntersectionObserver = Original
    section.remove()
  }
})
