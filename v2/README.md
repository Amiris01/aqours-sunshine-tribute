# Aqours Tribute — V2

The "Oceanic night" redesign, music-first: a moonlit sea hero with the nine
penlights, ticket-stub member cards, sub-unit stages, a setlist with a docked
Spotify player and a beat-synced visualizer, and a verified timeline. Vite + React
+ TypeScript + Tailwind.

- **Live:** https://amiris01.github.io/aqours-sunshine-tribute/v2/
- **Status:** kept online as it is; fix bugs only (see `../CONTRIBUTING.md`).
- **Spec and plan:** `../docs/superpowers/specs/2026-09-23-v2-revamp-design.md`,
  `../docs/superpowers/plans/2026-09-23-v2-revamp.md`.

## Run

Node 22 (`../.nvmrc`).

```bash
cd v2
npm install
npm run dev        # http://localhost:5173/aqours-sunshine-tribute/v2/
npm run typecheck
npm test           # vitest
npm run build      # type-check + build to v2/dist
npm run preview    # serve the build at /aqours-sunshine-tribute/v2/
```

## Layout

```
src/
├── App.tsx            page sections, in order
├── features/          hero, about, members, subunits, music, journey, rainbow, layout
├── content/           verified data: members, sub-units, discography (with tempos), timeline
├── i18n/              EN/JA strings
├── store/             zustand stores: language, player, member view, live spectrum
├── motion/            Lenis smooth scroll, motion features
├── lib/               asset paths, date formatting, icons, section heading, error boundary
├── styles/            Tailwind theme and global CSS
└── test/              jsdom setup
```

Shared with other versions (see `../shared/README.md`):

- **Assets:** logos, banners, emblems, portraits, signatures and favicons come from
  `../shared/public/` through `sharedPublic()` in `vite.config.ts`.
- **Code:** `@shared/...` — beat and spectrum maths, colour helpers, WebGL check,
  reduced-motion check, motion tokens, content types. Their tests run in V3's suite.
- **Config:** `tsconfig.json` extends `../shared/tsconfig.base.json`.

Fan-made, non-commercial tribute. Love Live! Sunshine!!, Aqours, its characters,
logos and music belong to their respective rights holders.
