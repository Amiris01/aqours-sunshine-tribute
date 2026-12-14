import { vi } from 'vitest'
import { profileGlyphs, warmGlyphs } from './fontWarm'
import { members } from '../content/members'
import { dict } from '../i18n'

it('collects every character a member profile can show, once each', () => {
  const en = profileGlyphs('en')
  for (const m of members) for (const ch of m.jp) expect(en).toContain(ch) // her name in Japanese
  for (const ch of dict.en['blurb.01']) expect(en).toContain(ch)
  expect(new Set(en).size).toBe([...en].length)
  const ja = profileGlyphs('ja')
  for (const ch of dict.ja['blurb.05']) expect(ja).toContain(ch)
  for (const ch of members[0]!.trademark.ja) expect(ja).toContain(ch)
})

it('asks the font loader for those glyphs at each weight the profile uses', async () => {
  const load = vi.fn(() => Promise.resolve([]))
  vi.stubGlobal('document', Object.assign(Object.create(document), { fonts: { load } }))
  await warmGlyphs('高海', [400, 700])
  expect(load).toHaveBeenCalledWith('400 16px "M PLUS 2"', '高海')
  expect(load).toHaveBeenCalledWith('700 16px "M PLUS 2"', '高海')
  vi.unstubAllGlobals()
})

it('never throws where the Font Loading API is missing or a load fails', async () => {
  vi.stubGlobal('document', Object.assign(Object.create(document), { fonts: { load: () => Promise.reject(new Error('offline')) } }))
  await expect(warmGlyphs('x', [400])).resolves.toBeUndefined()
  vi.stubGlobal('document', Object.assign(Object.create(document), { fonts: undefined }))
  await expect(warmGlyphs('x', [400])).resolves.toBeUndefined()
  vi.unstubAllGlobals()
})
