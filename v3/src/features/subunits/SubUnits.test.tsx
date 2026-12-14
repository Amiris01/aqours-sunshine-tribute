import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SubUnits } from './SubUnits'
import { useLang } from '../../store/lang'
import { useMemberView } from '../../store/memberView'

beforeEach(() => {
  useLang.getState().setLang('en')
  useMemberView.getState().close()
})

const unit = (name: string) => screen.getByRole('img', { name }).closest('article')!

it('puts each unit trio on its own stage, named, with its members', () => {
  render(<SubUnits />)
  expect(screen.getAllByRole('article')).toHaveLength(3)
  const azalea = unit('AZALEA')
  expect(azalea).toHaveTextContent('Hanamaru, Dia, Kanan') // roll-call order: 4, 7, 8
  const trio = within(azalea).getAllByRole('button')
  expect(trio.map((b) => b.getAttribute('aria-label'))).toEqual(
    expect.arrayContaining([expect.stringContaining('Kanan'), expect.stringContaining('Dia'), expect.stringContaining('Hanamaru')]),
  )
  expect(trio).toHaveLength(3)
})

it('lists each unit\'s verified first single, setlist-style', () => {
  render(<SubUnits />)
  expect(unit('CYaRon!')).toHaveTextContent('Unit single 1')
  expect(unit('CYaRon!')).toHaveTextContent('Genki Zenkai DAY! DAY! DAY!')
  expect(unit('CYaRon!')).toHaveTextContent('May 11, 2016')
  expect(unit('AZALEA')).toHaveTextContent('Torikoriko PLEASE!!')
  expect(unit('AZALEA')).toHaveTextContent('May 25, 2016')
  expect(unit('Guilty Kiss')).toHaveTextContent('Strawberry Trapper')
  expect(unit('Guilty Kiss')).toHaveTextContent('June 8, 2016')
})

it('opens a member profile from the stage and remembers where to return focus', async () => {
  render(<SubUnits />)
  const riko = within(unit('Guilty Kiss')).getByRole('button', { name: /Riko Sakurauchi/ })
  await userEvent.click(riko)
  expect(useMemberView.getState().openNum).toBe('02')
  expect(useMemberView.getState().opener).toBe(riko)
})

it('alternates the stage side from unit to unit', () => {
  render(<SubUnits />)
  expect(screen.getAllByRole('article').map((a) => a.dataset.side)).toEqual(['right', 'left', 'right'])
})

it('dresses each trio in the units cast (evenly posed, all standing)', async () => {
  const { cards, CAST } = await import('../../content/cards')
  const battle = new Set(cards.filter((c) => c.set === CAST.units).map((c) => c.id))
  expect(battle.size).toBe(9)
  render(<SubUnits />)
  for (const art of screen.getAllByRole('article')) {
    for (const b of within(art).getAllByRole('button')) {
      const id = Number(b.querySelector('img')!.getAttribute('src')!.match(/\/(\d+)\.png$/)![1])
      expect(battle.has(id)).toBe(true)
    }
  }
})

it('labels the trio in Japanese when the page is in Japanese', () => {
  useLang.getState().setLang('ja')
  render(<SubUnits />)
  expect(unit('AZALEA')).toHaveTextContent('松浦果南')
  useLang.getState().setLang('en')
})
