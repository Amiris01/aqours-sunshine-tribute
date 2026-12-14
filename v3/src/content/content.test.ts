import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { members, memberAssetPath } from './members'
import { subunits } from './subunits'
import { releases, spotifyUri, spotifyOpenUrl } from './discography'
import { timeline } from './timeline'
import { cards, cardPath, featuredCard, castCard, CAST, cardsOf } from './cards'
import { faceOf, FACES } from './faces'
import { publicFileExists } from '../../../shared/vite/sharedPublic.js'

// An asset counts as shipped when it is in this app's public/ or in shared/public.
const hasPublicFile = (rel: string) => publicFileExists(process.cwd(), rel)

const HEX = /^#[0-9A-Fa-f]{6}$/

describe('members', () => {
  it('lists the nine in the chosen order, numbered No.01–No.09 by position', () => {
    expect(members.map((m) => m.slug)).toEqual(['chika', 'you', 'riko', 'hanamaru', 'ruby', 'yoshiko', 'dia', 'kanan', 'mari'])
    expect(members.map((m) => m.no)).toEqual(['01', '02', '03', '04', '05', '06', '07', '08', '09'])
  })
  it('uses verified profile data', () => {
    const by = Object.fromEntries(members.map((m) => [m.slug, m]))
    expect(by.chika!.blood).toBe('B')
    expect(by.you!).toMatchObject({ height: 157, blood: 'AB', color: '#66C0FF' })
    expect(by.kanan!.height).toBe(162)
    expect(by.yoshiko!).toMatchObject({ height: 156, color: '#C1CAD4' })
    expect(by.hanamaru!).toMatchObject({ height: 152, blood: 'O' })
    expect(by.mari!.height).toBe(163)
    expect(by.ruby!).toMatchObject({ height: 154, blood: 'A' })
  })
  it('has valid colors and existing asset files', () => {
    for (const m of members) {
      expect(m.color).toMatch(HEX)
      for (const kind of ['portrait', 'emblem', 'banner', 'sign'] as const) {
        expect(hasPublicFile(memberAssetPath(m, kind)), `${m.slug} ${kind}`).toBe(true)
      }
    }
  })
})

describe('subunits', () => {
  it('has three units of three with AZALEA in pink', () => {
    expect(subunits.map((u) => u.name)).toEqual(['CYaRon!', 'AZALEA', 'Guilty Kiss'])
    for (const u of subunits) {
      expect(u.members).toHaveLength(3)
      expect(hasPublicFile(u.logo)).toBe(true)
    }
    const azalea = subunits.find((u) => u.name === 'AZALEA')!
    expect(azalea.members.map((m) => m.slug).sort()).toEqual(['dia', 'hanamaru', 'kanan'])
    expect(azalea.color).toBe('#FF6F9F')
  })
})

describe('releases', () => {
  it('is chronological with valid data', () => {
    const years = releases.map((r) => r.year)
    expect([...years].sort((a, b) => a - b)).toEqual(years)
    for (const r of releases) {
      expect(r.title).not.toBe('')
      expect(r.accent).toMatch(HEX)
      expect(spotifyUri(r.spotify)).toMatch(/^spotify:(track|album):[A-Za-z0-9]+$/)
    }
    expect(new Set(releases.map((r) => r.id)).size).toBe(releases.length)
  })
  it('dates KU-RU-KU-RU Cruller! to 2021', () => {
    expect(releases.find((r) => r.id === 'kurukuru-cruller')).toMatchObject({ year: 2021, date: '2021-09-22' })
  })
  it('builds open.spotify.com links', () => {
    expect(spotifyOpenUrl('https://open.spotify.com/embed/track/abc123')).toBe('https://open.spotify.com/track/abc123')
    expect(spotifyUri('https://example.com/nope')).toBeNull()
  })
})

describe('timeline', () => {
  it('runs 2015 → Finale 2025, starting from the February 2015 announcement', () => {
    // Announced 2015-02-26 (電撃G's magazine); "April 2015" was only the magazine's cover date.
    expect(timeline[0]!.date).toBe('2015.02')
    // The name Aqours was chosen by fan vote, published 2015-06-30: the group's founding day.
    expect(timeline.find((m) => m.date === '2015.06')?.text.en).toMatch(/fan vote/)
    expect(timeline.at(-1)!.text.en).toContain('Belluna Dome')
  })
})

describe('performance assets', () => {
  it('ships the hero logo as webp, in a phone and a full-size width, and uses them', () => {
    for (const f of ['aqours-logo.webp', 'aqours-logo-2038.webp']) expect(hasPublicFile(`assets/logo/${f}`), f).toBe(true)
    const hero = readFileSync(resolve('src/features/day/Hero.tsx'), 'utf8')
    expect(hero).toContain('aqours-logo.webp')
    expect(hero).toContain('aqours-logo-2038.webp')
    expect(hero).not.toContain('aqours-logo.png')
  })
})

describe('release blurbs', () => {
  it('every release has an EN and JA blurb', () => {
    for (const r of releases) {
      expect(r.blurb.en.trim(), r.id).not.toBe('')
      expect(r.blurb.ja.trim(), r.id).not.toBe('')
    }
  })
})

describe('added releases', () => {
  it('includes Thank you, FRIENDS!! and Brightest Melody in release order', () => {
    const ids = releases.map((r) => r.id)
    expect(releases).toHaveLength(10)
    expect(releases.find((r) => r.id === 'thank-you-friends')).toMatchObject({
      year: 2018, date: '2018-08-01', spotify: 'https://open.spotify.com/embed/track/7pWdvkEHlPs8psbYQl7oyI',
    })
    expect(releases.find((r) => r.id === 'brightest-melody')).toMatchObject({
      year: 2019, date: '2019-02-06', spotify: 'https://open.spotify.com/embed/track/5BBzwer9yZKtH89QRwxhXS',
    })
    expect(ids.indexOf('my-mai-tonight')).toBeLessThan(ids.indexOf('thank-you-friends'))
    expect(ids.indexOf('thank-you-friends')).toBeLessThan(ids.indexOf('brightest-melody'))
    expect(ids.indexOf('brightest-melody')).toBeLessThan(ids.indexOf('kurukuru-cruller'))
  })
})

describe('tempos', () => {
  it('carries the sourced BPM for songs that have one', () => {
    const bpm = Object.fromEntries(releases.map((r) => [r.id, r.bpm]))
    expect(bpm).toMatchObject({
      'kimi-no-kokoro': 182, 'aozora-jumping-heart': 200, 'yume-kataru': 159, 'omoi-yo-hitotsu-ni-nare': 168,
      'my-mai-tonight': 179, 'thank-you-friends': 98, 'brightest-melody': 185,
    })
    for (const r of releases) if (r.bpm !== undefined) expect(r.bpm).toBeGreaterThan(60)
  })
})

describe('cards', () => {
  const AQOURS = new Set(members.map((m) => m.slug))
  it('holds only Aqours cards, each with its art on disk', () => {
    expect(cards.length).toBeGreaterThan(0)
    for (const c of cards) {
      expect(c.members.length, `#${c.id}`).toBeGreaterThan(0)
      for (const s of c.members) expect(AQOURS.has(s), `#${c.id} ${s}`).toBe(true)
      const files = [cardPath(c), cardPath(c, { thumb: true })]
      if (c.unidolized) files.push(cardPath(c, { unidolized: true }), cardPath(c, { unidolized: true, thumb: true }))
      for (const f of files) expect(hasPublicFile(f), f).toBe(true)
    }
  })
  it('keeps ten solo UR cards per member, her cast cards among them', () => {
    expect(cards).toHaveLength(members.length * 10)
    for (const m of members) {
      expect(cardsOf(m.slug).filter((c) => c.members.length === 1), m.slug).toHaveLength(10)
      for (const role of Object.keys(CAST) as (keyof typeof CAST)[]) expect(castCard(m.slug, role), `${m.slug} ${role}`).toBeDefined()
    }
  })
  it('gives every member a solo signature card: her school-uniform card', () => {
    for (const m of members) {
      const c = featuredCard(m.slug)
      expect(c?.members, m.slug).toEqual([m.slug])
      expect(c?.set, m.slug).toBe('Awaken the power')
    }
  })
  it('casts a full set of nine, each with a measured face, for every placement', () => {
    for (const role of Object.keys(CAST) as (keyof typeof CAST)[]) {
      for (const m of members) {
        const c = castCard(m.slug, role)
        expect(c?.members, `${role} ${m.slug}`).toEqual([m.slug])
        expect(c?.set).toBe(CAST[role])
        expect(FACES[c!.id], `${role} ${m.slug} face`).toBeDefined()
      }
    }
  })
  it('measures faces inside the frame and of a sensible size', () => {
    for (const [id, f] of Object.entries(FACES)) {
      expect(f.x, id).toBeGreaterThan(0.3); expect(f.x, id).toBeLessThan(0.7)
      expect(f.y, id).toBeGreaterThan(0.2); expect(f.y, id).toBeLessThan(0.5)
      expect(f.w, id).toBeGreaterThan(0.08); expect(f.w, id).toBeLessThan(0.2)
    }
    expect(faceOf(999999)).toEqual({ x: 0.5, y: 0.34, w: 0.13 })
  })
})

describe('fact-check corrections (2026-12-04)', () => {
  it("describes Ruby as Dia's younger sister, not the youngest member (Hanamaru is, by school year)", async () => {
    const { en, ja } = await import('../i18n')
      .then(async () => ({ en: (await import('../i18n/en')).en, ja: (await import('../i18n/ja')).ja }))
    expect(en['blurb.09']).not.toMatch(/youngest/i)
    expect(en['blurb.09']).toMatch(/Dia/)
    expect(ja['blurb.09']).not.toMatch(/末っ子/)
  })
  it('gives Riko her listed hobby (painting) next to piano', () => {
    const riko = members.find((m) => m.slug === 'riko')!
    expect(riko.trademark).toEqual({ en: 'Piano & painting', ja: 'ピアノと絵画' })
  })
  it("places Brightest Melody after the third-years graduated: the nine's last song in the film", () => {
    const bm = releases.find((r) => r.id === 'brightest-melody')!
    expect(bm.blurb.en).not.toMatch(/before the third-years graduated/)
    expect(bm.blurb.en).toMatch(/last song/)
  })
  it('describes the Finale rainbow as reported: mikan arena, eight colours in the stands', async () => {
    const { en } = await import('../i18n/en')
    const { ja } = await import('../i18n/ja')
    expect(en['rainbow.caption']).not.toMatch(/both days/)
    expect(en['rainbow.caption']).toMatch(/mikan/)
    expect(en['rainbow.caption']).toMatch(/eight/)
    expect(ja['rainbow.caption']).toMatch(/みかん色/)
  })
})

describe('card set names', () => {
  it('keeps Japanese set names intact (no "?" left by a lossy encoding)', () => {
    const broken = cards.filter((c) => c.setJa && /\?{2,}|�/.test(c.setJa))
    expect(broken.map((c) => `${c.id}: ${c.setJa}`)).toEqual([])
  })
})
