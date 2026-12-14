import { fmtTime, formatBirthday, formatDate } from './format'

it('formats seconds as m:ss', () => {
  expect(fmtTime(0)).toBe('0:00')
  expect(fmtTime(65.9)).toBe('1:05')
  expect(fmtTime(Number.NaN)).toBe('0:00')
  expect(fmtTime(-3)).toBe('0:00')
})

it('formats birthdays per language', () => {
  expect(formatBirthday({ month: 8, day: 1 }, 'en')).toBe('August 1')
  expect(formatBirthday({ month: 8, day: 1 }, 'ja')).toBe('8月1日')
})

describe('formatDate', () => {
  it('writes a full date one way per language', () => {
    expect(formatDate('2016.05.11', 'en')).toBe('May 11, 2016')
    expect(formatDate('2016.05.11', 'ja')).toBe('2016年5月11日')
  })
  it('writes a month without its year for the timeline', () => {
    expect(formatDate('2015.02', 'en', { withYear: false })).toBe('February')
    expect(formatDate('2015.02', 'ja', { withYear: false })).toBe('2月')
  })
  it('writes nothing for a year-only date when the year is left out', () => {
    expect(formatDate('2019', 'en', { withYear: false })).toBe('')
  })
})
