# Changelog

Notable changes to the site, newest first. Each version is a separate app
(`v1/`, `v2/`, `v3/`); all three stay online.

## Unreleased

### Changed
- Repository reorganized: V1 moved from the repo root into `v1/`, so the three
  versions sit side by side. Live addresses are unchanged.
- V1 now builds on Node 22 in CI (Node 20 reached end of life in April 2026).
- V1's design archive renamed `docs/design/` → `docs/v1-design/`; V3's audit and
  fact-check logs moved to `v3/docs/`.

### Design (unslop pass, all three versions)
- V1: no gradient text, glowing controls, uppercase tracked labels, floating or bouncing
  motion, hover zoom or emblem watermarks; one SVG icon set replaces the media glyphs;
  copy rewritten as plain facts ("Shine!!" footer and "shine" headings are gone).
- V2: factual sub-unit lines (members and debut single), no decorative glow pill or
  stacked hover motion, consistent radii, Japanese line-breaking rules.
- V3: album says "1 card" and shows a member's ten cards at once; one heading gap
  everywhere; quieter player; controls at least 44 px; fewer repaints in the live section.
- V1, V2: Ruby's blurb corrected; she is Dia's younger sister, not the youngest member.

### Changed (structure)
- Shared assets centralized in `shared/public/` (46 files that were copied into two or
  three apps); a Vite plugin layers them under each app's `public/`, so URLs and the
  built sites are unchanged.
- Framework-free code shared by V2 and V3 (`beat`, `spectrum`, `color`, `motionPref`,
  `webgl`, motion tokens, content types) moved to `shared/src`, imported as `@shared/...`;
  its tests run once instead of in both apps. V2/V3 `tsconfig` extend `shared/tsconfig.base.json`.
- Removed the V1 prototype snapshot from `docs/v1-design/` (it only ran in its authoring tool).

### Added
- `ci.yml`: tests and builds every version on pull requests and non-`main` pushes.
- `.gitattributes`, `.editorconfig`, `.nvmrc`, `engines` in each `package.json`.
- `CONTRIBUTING.md`, this changelog, `docs/README.md`, `shared/README.md`; every app
  README rewritten with its live link, status, layout and what it takes from `shared/`.

## V3 — 2026-12-14

Live at [/v3/](https://amiris01.github.io/aqours-sunshine-tribute/v3/).

### Added
- New app built on V2's stack: a day-to-night page with the nine in their card art
  on the hero, a dusk scene, and the Aqours Rainbow live at night (WebGL arena,
  penlights, chant, encore).
- Card album of Aqours UR cards from Love Live! School idol festival: 10 per member
  (90 in all), filters by member and set, full-size viewer, before/after idolizing.
- Member pages with signatures, profile and her cards; sub-units; setlist; timeline.
- Shareable links for member pages and cards (`#member/<slug>`, `#card/<id>`).
- Design-rule and slop-rule tests that keep AI-design tells out of the page.

### Changed
- Members follow Aqours's roll call (1 Chika … 9 Mari), sourced in
  `v3/docs/FACT-CHECK.md`.
- Hero logo served as WebP at two widths.

### Removed
- Unused V1/V2 assets (`_sources/`, `banner/_orig/`, stale asset READMEs) and dead code.

## V2 — 2026-09-23

Live at [/v2/](https://amiris01.github.io/aqours-sunshine-tribute/v2/).

### Added
- Standalone TypeScript app ("Oceanic night", music-first): verified content
  modules, EN/JA, docked Spotify player, hero with a three.js night sea.
- Member roster and full-screen member view, sub-unit stages with debut singles,
  discography shelf with year scrubber, verified journey timeline.
- "Live night" concert design: Love Live! Blade penlights, Aqours Rainbow finale,
  beat-synced visualizer from each song's real tempo, optional live spectrum.
- CI builds and deploys V2 beside V1.

## V1 — 2026-06-26

Live at [the site root](https://amiris01.github.io/aqours-sunshine-tribute/).

### Added
- Single-page tribute (Vite + React): hero, members, sub-units, discography with
  Spotify embeds, scroll presentation and flat editorial design.
