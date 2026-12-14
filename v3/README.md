# Aqours Tribute — V3

The current site. The page runs from day to night: the nine on the bay in their card
art under the morning sun, the members and sub-units, a card album of Aqours UR cards,
the setlist with a docked Spotify player, a dusk over the sea, and the Aqours Rainbow
live at night (a WebGL arena of penlights in the members' colours, chant and encore).
English and Japanese. Vite + React + TypeScript + Tailwind + three.js.

- **Live:** https://amiris01.github.io/aqours-sunshine-tribute/v3/
- **Status:** in active development; new work goes here (see `../CONTRIBUTING.md`).

## Run

Node 22 (`../.nvmrc`).

```bash
cd v3
npm install
npm run dev        # http://localhost:5173/aqours-sunshine-tribute/v3/
npm run typecheck
npm test           # vitest, including the shared modules' tests
npm run build      # type-check + build to v3/dist
npm run preview    # serve the build at /aqours-sunshine-tribute/v3/
```

## Layout

```
src/
├── App.tsx            page sections, in order
├── features/
│   ├── day/           hero: the nine on the bay, statement, now-playing card
│   ├── members/       member grid and full-screen member page
│   ├── subunits/      the three units, each with its trio and first single
│   ├── album/         card album and card viewer
│   ├── music/         setlist, CD stage, player, visualizer, Spotify bridge
│   ├── journey/       timeline
│   ├── dusk/          evening scene over the sea
│   ├── rainbow/       the live: arena, penlights, stage screens, chant, encore
│   ├── sea/           three.js sea and hall renderer
│   └── layout/        top bar, language switch, footer, smooth scroll
├── content/           verified data: members (roll-call order), units, songs, timeline,
│                      cards.json (generated) and measured faces
├── i18n/              EN/JA strings
├── store/             zustand stores: language, player, member view, album, live spectrum
├── lib/               asset paths, deep links, morph, formatting, render skipping …
├── styles/            Tailwind theme and global CSS
└── test/              jsdom setup, plus design-rules and slop-rules guard tests
scripts/               card-art and group-layout generators (Python)
docs/                  fact-check log and design audit
public/assets/         V3-only images: card art, ink signatures, full-size logo WebP
```

Shared with other versions (see `../shared/README.md`):

- **Assets:** logos, banners, emblems and portraits come from `../shared/public/`
  through `sharedPublic()` in `vite.config.ts`. V3 keeps its own favicons and
  signatures and excludes the glowing shared ones.
- **Code:** `@shared/...` — beat and spectrum maths, colour helpers, WebGL check,
  reduced-motion check, motion tokens, content types. Their tests run here.
- **Config:** `tsconfig.json` extends `../shared/tsconfig.base.json`.

## Docs

- [`docs/FACT-CHECK.md`](docs/FACT-CHECK.md): sources for every fact on the page.
- [`docs/DESIGN-AUDIT.md`](docs/DESIGN-AUDIT.md): design audits and the rules the
  `src/test/*-rules.test.ts` files enforce.
- Spec and plan: [`../docs/superpowers/specs/2026-12-03-v3-day-to-night-design.md`](../docs/superpowers/specs/2026-12-03-v3-day-to-night-design.md)
  and its [plan](../docs/superpowers/plans/2026-12-03-v3-day-to-night.md).
- Facts on the page must have a source in `FACT-CHECK.md`; the guard tests fail the
  build on the design tells listed in `DESIGN-AUDIT.md`.

## Card art

`public/assets/cards/` and `src/content/cards.json` are generated; don't edit them by hand.

```bash
# 1. Download the raw transparent extracts from kachagain.com (outside the repo).
python -I scripts/fetch-llsif-extracts.py ../../llsif-assets --group aqours --ids ../../llsif-assets/ur-ids.json
#    plus https://kachagain.com/llsif/app/gcards.json saved as ../../llsif-assets/gcards.json
# 2. Copy the Aqours URs in and write the card index.
python -I scripts/build-cards.py ../../llsif-assets
```

- Full-size art is the original 1024px PNG, untouched; thumbnails are 320px PNGs.
- Only Aqours cards are kept. Party Card URs are left out, because they pair an
  Aqours girl with someone from another group and the source tags only one of them.
  Cards whose extract still has its background are left out too.
- The newest cards (#2989 and up) aren't in the source's set list. They were
  checked by eye and are listed in `REVIEWED_UNLISTED` in `build-cards.py`; their set
  name is unknown and left empty.
- The album keeps 10 solo cards per member (`PER_MEMBER` in `build-cards.py`): her
  four cards the page is dressed in (`CAST` in `src/content/cards.ts`), plus six
  spread from her first card to her latest. `python -I scripts/build-cards.py --trim`
  re-applies this without the raw extracts.

## Group layouts

`python -I scripts/arrange-groups.py` (needs Pillow and numpy) places the nine in the
hero and stage rows so no girl's face is hidden behind another's arms, using the
measured faces in `src/content/faces.ts`. Copy the printed order into `FaceGroup.tsx`.

Fan-made, non-commercial tribute. Love Live! Sunshine!!, Aqours, its characters,
logos and music belong to their respective rights holders. Card art is from
Love Live! School idol festival (KLab / Bushiroad); transparent extracts via
Kach Again (kachagain.com).
