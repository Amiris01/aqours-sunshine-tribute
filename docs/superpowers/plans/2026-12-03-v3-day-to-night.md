# V3 "Day into Night" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild every visible part of `v3/` as a day-to-night scroll story while keeping V2's features and the V3 card data.

**Architecture:** Logic layer (content, stores, i18n machinery, Spotify bridge, beat/spectrum, album behaviour, card data) is kept. New pure helpers (contours, ascii, richText) plus small shared UI primitives (Marquee, phase hook) feed rebuilt section components. A `data-phase` attribute on `<html>` switches day/night tokens.

**Tech Stack:** React 19, TypeScript, Vite 8, Tailwind v4, Motion, Lenis, Radix Dialog/Slider, Zustand, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-03-v3-day-to-night-design.md`

## Global Constraints

- All work inside `v3/`; V1 (root) and `v2/` untouched. No push/deploy.
- Card art stays original PNG (`cardSrc`), never WebP. Only Aqours cards.
- `prefers-reduced-motion`: no marquee motion, no parallax, no scrubbed dusk, ASCII shows resolved image.
- 375px wide: no horizontal scroll. EN/JA key parity (existing i18n test).
- Fonts: Anton, Instrument Serif, Shippori Mincho, IBM Plex Mono, Zen Kaku Gothic New (Google Fonts).
- Day tokens: paper `#F4EFE4`, ink `#0B1A2E`, blue `#3D9BE9`, mikan `#FF9547`. Night: `#050608`, `#E8ECF2`, mono grey `#7A8494`.
- New copy: dusk line EN "When the sun sets, the live begins." / JA 「日が暮れたら、ライブの時間。」; no new facts.

## Review Focus

1. Language switch mid-page (JA strings longer/shorter, richText markers in JA) — layout must not break; test richText on JA string.
2. Reduced motion — dusk must not trap scrolling and must show readable copy; test Dusk renders static stages when reduced.
3. Player started from the day hero then scrolled into night — pill/bar follow phase colours; test TopBar reads phase.
4. Album filter state set from the profile spread while dialog closes — focus lands on album filter (existing goToAlbum test kept).
5. Cover image fails CORS/network — AsciiImage falls back to the `<img>`; test fallback when canvas read throws.

---

### Task 1: Foundations — tokens, fonts, phase, remove 3D

**Files:** Modify `v3/index.html`, `v3/src/styles/index.css`, `v3/package.json`; Create `v3/src/lib/phase.ts`, `v3/src/lib/phase.test.ts`; Delete `v3/src/features/hero/*` (SeaScene, HeroFallback, Hero, CardLineup, tests) and `@react-three/fiber`, `three`, `@types/three`.

**Interfaces:** Produces `usePhaseObserver(nightRef: RefObject<HTMLElement>): void` (sets `document.documentElement.dataset.phase` to `'day'|'night'`) and `usePhase(): 'day'|'night'`. CSS vars `--bg --fg --muted --line --accent` per phase; Tailwind colours `paper ink sea mikan night moon mono`; fonts `font-display` (Anton), `font-serif` (Instrument Serif / Shippori Mincho), `font-mono` (IBM Plex Mono), `font-sans`.

- [ ] Test: `usePhase` returns `'night'` after the observer callback reports the night section intersecting with `boundingClientRect.top <= 0`-style entry, `'day'` otherwise.
- [ ] Implement; uninstall three deps; `npx tsc --noEmit` clean.

### Task 2: Pure helpers — contours, ascii, richText

**Files:** Create `v3/src/lib/contours.ts`, `ascii.ts`, `richText.tsx` + tests.

**Interfaces:**
- `contourPaths(opts: { seed: number; cols: number; rows: number; levels: number[]; width: number; height: number }): string[]` — seeded value noise + marching squares, one SVG `d` per level.
- `asciiRows(lum: Float32Array | number[], cols: number, rows: number, charset?: string): string[]` — charset default `' .:-=+*#%@'`, lum 0..1 (dark→space).
- `renderRich(s: string): ReactNode[]` — `*word*` → `<em className="rich">`.

- [ ] Tests: contours deterministic for same seed, every `d` starts with `M`, different seed differs; asciiRows maps 0→' ' and 1→'@', length rows×cols; renderRich on EN and JA strings returns `em` for marked words and no stray `*`.
- [ ] Implement; tests pass.

### Task 3: Shared UI — Marquee, Contours background, AsciiImage

**Files:** Create `v3/src/lib/Marquee.tsx`, `v3/src/features/day/ContourField.tsx`, `v3/src/lib/AsciiImage.tsx` + tests.

**Interfaces:** `<Marquee items={ReactNode[]} speed?={number} className? />` (first copy readable, duplicates `aria-hidden`); `<ContourField seed variant?: 'day'|'dusk' />` decorative SVG; `<AsciiImage src alt crossOrigin? cols? />` renders `<img alt>` always, canvas overlay resolves then fades; on canvas read error sets `data-fallback="true"`.

- [ ] Tests: Marquee exposes items once to a11y tree; AsciiImage keeps `img` with alt and sets fallback when `getImageData` throws.

### Task 4: Shell — App, TopBar, Footer/Finale

**Files:** Rewrite `v3/src/App.tsx`, `features/layout/TopBar.tsx`, `Footer.tsx`; i18n keys.

- [ ] TopBar: day = ink on paper, night = `:MEMBERS` mono style; keeps anchors (members, cards, units, music, journey), LangSwitch, now-playing pill. Update `TopBar.test.tsx`, `App.test.tsx`.

### Task 5: Day hero + Statement

**Files:** Create `features/day/Hero.tsx`, `Lineup.tsx`, `NowPlayingCard.tsx`, `Statement.tsx` + tests. Reuse `featuredCard`, `usePlayer`.

- [ ] Tests: hero has h1 "Aqours"; corner card button plays index 0 and then shows current title; statement renders marked words as `em` in EN and JA.

### Task 6: The Nine + profile spread

**Files:** Rewrite `features/members/Members.tsx`, `MemberPanel.tsx` (replaces MemberCard), `MemberView.tsx`; keep `store/memberView`.

- [ ] Keep existing Members tests' behaviours (order, open, arrows, focus return, see-her-cards) adapted to new markup; add: spread shows 6 thumbs of her cards.

### Task 7: Units

**Files:** Rewrite `features/subunits/SubUnits.tsx` (+test kept: three units, members, first single).

### Task 8: Scrapbook + album restyle

**Files:** Create `features/album/Scrapbook.tsx`; restyle `Album.tsx`, `CardViewer.tsx` for paper (behaviour/tests unchanged).

- [ ] Test: scrapbook shows 14 decorative thumbs, all `aria-hidden`, and a link to `#album`.

### Task 9: Dusk

**Files:** Create `features/dusk/Dusk.tsx` + test.

- [ ] Tests: heading with dusk line in EN/JA; with reduced motion, no sticky stage (`data-static="true"`).

### Task 10: Night — Setlist, Timeline, Rainbow+Penlights, player styling

**Files:** Rewrite `features/music/Discography.tsx` → Setlist UI (keep test intents), restyle `Player.tsx`; rewrite `features/journey/Journey.tsx`; move `Penlights` to `features/rainbow/`; restyle Rainbow.

- [ ] Tests: setlist lists all releases `:M01…`, play button calls `playAt(i)`, active release drives AsciiImage src; timeline renders all milestones; penlights open profiles.

### Task 11: Verify

- [ ] `npm test`, `npm run build`, headless Chrome at 1440/390, EN/JA, reduced motion, dusk at 0/50/100%, open dialogs, play button, no console errors; fix what's found.
