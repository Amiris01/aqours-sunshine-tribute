import { render, screen } from '@testing-library/react'
import { Dusk } from './Dusk'
import { MOON, SUN } from './evening'
import { useLang } from '../../store/lang'

const realMatchMedia = window.matchMedia
afterEach(() => { window.matchMedia = realMatchMedia })

it('says the live is coming, in both languages, as a real heading', () => {
  useLang.getState().setLang('en')
  const { rerender, container } = render(<Dusk />)
  expect(screen.getByRole('heading', { level: 2, name: 'Evening in Uchiura' })).toBeInTheDocument()
  expect(container.querySelector('h2 em')).toBeNull()
  useLang.getState().setLang('ja')
  rerender(<Dusk />)
  expect(screen.getByRole('heading', { level: 2, name: '内浦の夕暮れ' })).toBeInTheDocument()
  useLang.getState().setLang('en')
})

it('scrubs a sticky sunset normally', () => {
  render(<Dusk />)
  expect(screen.getByTestId('dusk')).toHaveAttribute('data-static', 'false')
})

it('becomes a short static band when motion is reduced', () => {
  window.matchMedia = ((q: string) => ({ ...realMatchMedia(q), matches: q.includes('reduce') })) as typeof window.matchMedia
  render(<Dusk />)
  const dusk = screen.getByTestId('dusk')
  expect(dusk).toHaveAttribute('data-static', 'true')
  expect(dusk.querySelector('.sticky')).toBeNull()
})

it('offers a way past the sunset, and is shorter to scroll on phones', () => {
  render(<Dusk />)
  expect(screen.getByRole('link', { name: 'Skip to the live' })).toHaveAttribute('href', '#music')
  const dusk = screen.getByTestId('dusk')
  expect(dusk.className).toMatch(/\bh-\[200svh\]/)
  expect(dusk.className).toMatch(/\bmd:h-\[250svh\]/)
})

it('brings the moon up only after the sun is gone, with her light on the water', () => {
  expect(MOON.rise).toBeGreaterThan(SUN.down)
  render(<Dusk />)
  expect(screen.getByTestId('dusk-sun')).toBeInTheDocument()
  expect(screen.getByTestId('dusk-moon')).toBeInTheDocument()
  expect(screen.getByTestId('dusk-moonlight').querySelectorAll('path').length).toBeGreaterThanOrEqual(6)
})
