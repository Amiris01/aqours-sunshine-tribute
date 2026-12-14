# Aqours Tribute V3 — "Day into Night" Design

**Date:** 2026-12-03
**Status:** Direction approved in chat (option 3, page flow approved); this doc awaits approval.

## Intent

The owner wants V3 redone from a blank page: everything V2 offers must still be
there, but presented far more creatively, taking animation and presentation cues from
landonorris.com (editorial collage, mixed serif/condensed type, signature reveal,
contour-line paper, parallax photo scatter, huge crops) and midnight-grand-orchestra.jp
(black, ASCII-rendered imagery, gradient marquee strips, monospace `:LABELS`, numbered
floating boxes). The new LLSIF card art (360 Aqours URs) is the visual material.

The story the page tells: **a day in Uchiura that turns into a night concert.** The
top half is a sunny editorial magazine about the nine; scrolling through a dusk
transition turns it into the live — setlist, timeline, penlight rainbow.

## Goals

- Every V2 feature survives (see "Feature parity").
- Two distinct art directions joined by one continuous, scroll-driven dusk.
- Card art used generously: hero line-up, member panels, unit cut-outs, collage, album.
- Still fast, accessible, bilingual, and accurate.

## Non-goals

- New factual content (no new member/discography/timeline facts). New copy is
  stylistic only (section labels, the dusk line), in EN and JA.
- Changes to V1 or V2. Deployment (awaits the owner's go-ahead).

## Anti-goals (would be a failure even if it "works")

- A pastiche that reads as a copy of either reference site (their logos, wording,
  exact layouts). We borrow techniques, not identity.
- Motion that makes content hard to read or blocks scrolling; jank on mid-range laptops.
- Any non-Aqours character appearing; any WebP conversion of the card art.

## Constraints

- Lives in `v3/`, base `/aqours-sunshine-tribute/v3/`, on branch `v3`. V1 and V2 untouched.
- No push/deploy without explicit instruction.
- Card art ships as the original 1024px PNGs (owner's choice) + the 320px PNG thumbs.
- `prefers-reduced-motion`: no marquees moving, no parallax, no scrubbed dusk, ASCII
  shows the resolved image, everything still readable.
- Works at 375px with no horizontal scroll. EN/JA key parity enforced by tests.
- CSP stays limited to self, Google Fonts and Spotify.

## Approaches considered

1. **Redesign the presentation on the existing V3 stack, keeping the logic layer (chosen).**
   Content, stores, i18n machinery, Spotify bridge, beat/spectrum analysis, card data
   and scripts are verified and tested; only every visible component is rebuilt.
2. Rewrite everything including player/data — rejected: re-risks verified behaviour for no visual gain.
3. New framework (e.g. Astro like the MGO site) — rejected: the app is interactive
   throughout (player, dialogs, filters); React already fits and is set up.

## Feature parity (V2 → V3)

| V2 feature | V3 home |
|---|---|
| Top bar, anchors, EN/JA switch, now-playing pill | Top bar, restyled per phase (day/night) |
| Hero + "Play from M01" | Day hero + "Now playing" corner card |
| 3D night sea (R3F) | Removed; the dusk section and night styling replace it (drops three.js) |
| Penlights opening profiles | Night: Rainbow/finale section |
| About | Day: Statement |
| Nine member tickets + profile dialog (prev/next, keys, focus return, signature) | Day: The Nine panels + magazine-spread profile |
| Sub-units (logo, members, tagline, first single) | Day: Units |
| Card album (from this V3 round) | Day: Scrapbook collage → album |
| Discography + global Spotify player, visualizer, live spectrum, announcer | Night: Setlist (+ player restyled) |
| Journey timeline | Night: Timeline |
| Aqours Rainbow crowd | Night: Rainbow |
| Footer, disclaimer, card-art credit | Night: Finale |

## Art direction

**Day ("Uchiura morning")** — paper `#F4EFE4`, ink navy `#0B1A2E`, Aqours blue
`#3D9BE9`, mikan `#FF9547` accent, contour lines in ink at ~8%. Type: condensed caps
display (**Anton**), italic serif accents (**Instrument Serif**; JA accents in
**Shippori Mincho**), body **Zen Kaku Gothic New**. Small mono captions
(`CHIKA — SUMMER BEACH`). Background: procedurally generated contour lines (seeded
noise → marching squares → SVG paths), drifting very slowly like the sea.

**Night ("the live")** — black `#050608`, ink `#E8ECF2`, mono grey `#7A8494`;
**IBM Plex Mono** for labels in `:LABEL` style; gradient marquee strips built from
member colours; numbered thin-outline boxes; ASCII renderings that resolve into images.

**Phase:** an `IntersectionObserver` sets `data-phase="day|night"` on `<html>` when the
night section starts; top bar, player and focus colours read CSS variables from it.

## Page flow

1. **Hero (day).** Giant `AQOURS` in Anton across the width, `Sunshine!!` in italic
   serif overlapping it, series logo small. The nine 8th-anniversary cut-outs (existing
   `featuredCard`) rise in as the two-row group shot. Bottom-left corner card
   (Lando's "next race" card): `:NOW PLAYING` / M01 title / ▶ — starts the queue, then
   mirrors the current track. Contours behind.
2. **Statement (day).** The About text very large and centred; marked key words render
   in italic serif and member colours; words brighten from 20% to 100% as they scroll
   past (scrubbed). Markers live in the i18n strings (`*word*`), both languages.
3. **The Nine (day).** An infinite marquee of the nine names (serif/condensed
   alternating). Below, nine tall panels (3×3 desktop, 1-col mobile): card art crop,
   number, name, unit, birthday; on hover/focus her signature wipes on (clip-path sweep —
   the signatures are raster images, so a sweep stands in for stroke-drawing). Click →
   **profile spread**: Radix Dialog on paper; left large featured card art with
   prev/next; right name in Anton, JA name, blurb, the 9 profile fields, signature
   wipe, a strip of her latest 6 card thumbs and "See her N cards" (existing goToAlbum).
   Keeps: arrow keys, Esc, focus return, opener tracking (store/memberView).
4. **Units (day).** Three full-width blocks; unit name huge in Anton tinted unit colour,
   logo, tagline, first single (title + date); the three members' featured cut-outs
   slide in from alternating edges when the block enters view.
5. **Scrapbook → Album (day).** ~14 card thumbs scattered at deterministic positions
   with 3 parallax speeds and mono captions; a line "360 cards" leads into the existing
   album (filters, before-idolizing toggle, paging, viewer) restyled for paper.
6. **Dusk (transition).** ~220svh section with a sticky full-screen stage. Scroll progress
   0→1 drives: sky gradient paper → mikan → navy → black; a sun disc sinks below a
   horizon line; the contour lines are progressively replaced by an ASCII rendering of
   the same field; one line of copy ("When the sun sets, the live begins." /
   「日が暮れたら、ライブの時間。」). Reduced motion: four static bands, no stickiness.
7. **Setlist (night).** A gradient marquee strip on top (`AQOURS ✦ LIVE ✦ …`). Left: the
   active release's cover drawn in ASCII on a canvas, resolving (characters scramble
   then settle, then crossfade to the image) whenever the active release changes. Right:
   mono list `:M01 Title ─ 2015` with play buttons; active = hovered/focused/playing.
   Player bar and visualizer keep their logic; restyled black/mono at night, paper by day.
   Covers are loaded with `crossOrigin="anonymous"` (Spotify's image CDN sends
   `Access-Control-Allow-Origin: *`, checked 2026-12-03). If a cover's pixels still
   can't be read, the ASCII step is skipped and the image shows with a scanline mask.
8. **Timeline (night).** Milestones as numbered outline boxes `:2015.04` scattered across
   a wide stage joined by thin SVG lines; live milestones glow in penlight colours.
   Mobile: vertical list with the same boxes.
9. **Rainbow (night).** Existing penlight crowd and caption; the nine penlights
   (existing component) sit here and open profiles.
10. **Finale (night).** Giant `SHINE!!` / `輝こう` marquee, disclaimer, card-art credit.

## Building blocks (new)

- `lib/contours.ts` — seeded value noise + marching squares → SVG path strings (pure, tested).
- `lib/ascii.ts` — luminance grid → character rows (pure, tested); `AsciiImage` canvas
  component with scramble/resolve and CORS fallback.
- `lib/Marquee.tsx` — CSS-animated duplicated track, `aria-hidden` copies, pauses on
  reduced motion.
- `lib/richText.ts` — `*marked*` words → spans (tested).
- `store/phase` or a `usePhase` hook — day/night attribute.
- Fonts via Google Fonts link (already allowed by CSP).

## Reuse vs remove

- **Keep unchanged:** `content/*`, `store/*`, `i18n/index.ts`, `lib/asset|color|format|segment|motionPref|ErrorBoundary|icons`,
  `motion/*`, `features/music/{spotifyBridge,beat,spectrum,autoGain,Visualizer}`, album
  filter/viewer behaviour, `scripts/*`, card assets.
- **Rebuild:** all section components, top bar, footer, player styling, member dialog styling, `styles/index.css`.
- **Remove:** `features/hero/SeaScene`, `Blade` if unused, `@react-three/fiber` and `three`
  dependencies; obsolete tests replaced by new ones.

## Performance

- Hero cut-outs are 9 × ~250 KB PNGs (owner wants originals): load with
  `fetchpriority="high"` on the front row only, others lazy; collage/panels use thumbs.
- Initial JS target ≤ ~120 KB gzip (three.js removed helps). Lighthouse desktop target:
  Performance ≥ 80 (images are heavy by choice), Accessibility ≥ 95.
- One rAF loop per active canvas; canvases pause off-screen.

## Accessibility

Real headings for every section; marquees and decorative duplicates `aria-hidden`;
dialogs keep focus trap/return; contrast ≥ 4.5:1 in both phases; keyboard paths
unchanged; ASCII canvases are decorative with the image's alt on the real `<img>`.

## Testing

- Keep existing logic tests (content, stores, i18n parity, music, album behaviour).
- New unit tests: contours (closed/valid paths, deterministic), ascii mapping, richText,
  phase switching, marquee a11y, member spread (open/nav/focus/See her cards), setlist
  active-release + play, timeline renders all milestones.
- Browser checks (headless Chrome): 1440 and 390 widths, both languages, reduced motion,
  dusk at 0/50/100%, no console errors; production build under `/v3/`.

## Left to the builder

Exact noise/contour parameters, collage positions, marquee speeds, ASCII charset and
cell size, scramble timing, responsive breakpoints — tuned visually within this direction.
