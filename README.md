<div align="center">

<a href="https://amiris01.github.io/aqours-sunshine-tribute/v3/"><img src="docs/readme/v3-hero.webp" alt="V3 hero: the Aqours logo over Uchiura bay, the nine members in summer dresses below a setting sun" width="100%"></a>

# Aqours — a fan tribute

The nine school idols of Uranohoshi Girls' High School, from *Love Live! Sunshine!!*,<br>
told three times over: one site, three versions, all still online.

[**Open V3**](https://amiris01.github.io/aqours-sunshine-tribute/v3/) · [V2](https://amiris01.github.io/aqours-sunshine-tribute/v2/) · [V1](https://amiris01.github.io/aqours-sunshine-tribute/)

[![Deploy](https://github.com/Amiris01/aqours-sunshine-tribute/actions/workflows/deploy.yml/badge.svg)](https://github.com/Amiris01/aqours-sunshine-tribute/actions/workflows/deploy.yml)
[![CI](https://github.com/Amiris01/aqours-sunshine-tribute/actions/workflows/ci.yml/badge.svg)](https://github.com/Amiris01/aqours-sunshine-tribute/actions/workflows/ci.yml)
![Node 22](https://img.shields.io/badge/node-22-3c873a)
![React](https://img.shields.io/badge/React-TypeScript-2f74c0)
![EN / JA](https://img.shields.io/badge/languages-EN%20%2F%20%E6%97%A5%E6%9C%AC%E8%AA%9E-0b1b2b)

</div>

## The nine

<img src="docs/readme/nine-colours.svg" alt="The nine members in roll-call order, each in her image colour: 1 Chika, Mikan Orange; 2 You, Light Blue; 3 Riko, Sakura Pink; 4 Hanamaru, Yellow; 5 Ruby, Pink; 6 Yoshiko, White; 7 Dia, Red; 8 Kanan, Emerald Green; 9 Mari, Violet" width="100%">

The order is Aqours's roll call (点呼), the one the crowd counts along to at a live,
ending with the fans shouting "10!" after Mari. V3 uses it everywhere: the member
grid, the penlights and the encore. Each colour is that member's official image
colour, and it is the only place the site uses it.

| Unit | Members | Debut single |
|---|---|---|
| **CYaRon!** | Chika · You · Ruby | *Genki Zenkai DAY! DAY! DAY!* (May 2016) |
| **AZALEA** | Hanamaru · Dia · Kanan | *Torikoriko PLEASE!!* (May 2016) |
| **Guilty Kiss** | Riko · Yoshiko · Mari | *Strawberry Trapper* (June 2016) |

## Three versions

| | V1 · June 2026 | V2 · September 2026 | V3 · December 2026 |
|---|---|---|---|
| | <a href="https://amiris01.github.io/aqours-sunshine-tribute/"><img src="docs/readme/v1-hero.webp" alt="V1 hero" width="100%"></a> | <a href="https://amiris01.github.io/aqours-sunshine-tribute/v2/"><img src="docs/readme/v2-hero.webp" alt="V2 hero" width="100%"></a> | <a href="https://amiris01.github.io/aqours-sunshine-tribute/v3/"><img src="docs/readme/v3-hero.webp" alt="V3 hero" width="100%"></a> |
| **Idea** | A dive from a sunny sky into the sea | A night concert by the sea, music first | Day to night: the bay at noon, the live at night |
| **Stack** | Vite, React, GSAP | + TypeScript, Tailwind, three.js | + WebGL arena, card art |
| **Status** | Preserved as the original | Kept as it is | Current |
| **Code** | [`v1/`](v1/) | [`v2/`](v2/) | [`v3/`](v3/) |

## Inside V3

<table>
<tr>
<td width="50%"><img src="docs/readme/v3-album.webp" alt="The card album: filters for each member and a grid of UR card art"></td>
<td width="50%"><img src="docs/readme/v3-rainbow.webp" alt="The Aqours Rainbow live: members on stage, stage screens and an arena of penlights in member colours"></td>
</tr>
<tr>
<td><b>The card album.</b> 90 UR cards from Love Live! School idol festival, ten per member: the four she wears on the page plus six from her first card to her latest. Filter by member or set, see each card before and after idolizing, and share a link to any card.</td>
<td><b>The Aqours Rainbow.</b> The page ends at a live: an arena of penlights drawn in WebGL, the stands in member colours, the nine stepping onto the stage, the chant and the encore.</td>
</tr>
</table>

- **The setlist.** Ten songs from 2015 to 2024, playable through a docked Spotify player, with a visualizer that pulses on each song's measured tempo (seven of the ten have one on record).
- **Two languages.** Every string in English and Japanese, with line breaking set for Japanese.
- **Shareable.** Member pages and cards have their own links (`#member/ruby`, `#card/1294`).

## How it is made

- **Facts have sources.** Dates, birthdays, units, songs and the roll call are checked
  against Japanese sources first and logged in [`v3/docs/FACT-CHECK.md`](v3/docs/FACT-CHECK.md).
  A detail that can't be verified is left out.
- **No generated-looking design.** Guard tests fail the build on the usual tells
  (eyebrow labels, cards that lift on hover, hype adjectives, marquees, decoration
  that stands for nothing); the reasoning is in
  [`v3/docs/DESIGN-AUDIT.md`](v3/docs/DESIGN-AUDIT.md).
- **Smooth on modest hardware.** The 3D scenes skip frames nobody sees, pause off
  screen and scale with the device; motion respects reduced-motion settings.
- **Tested.** About 400 tests across V2 and V3 run before every deploy.

## How it ships

```mermaid
flowchart LR
  push["push to main"] --> build
  subgraph build["deploy.yml"]
    direction TB
    a["v1: build"] --> b["v2: test + build"] --> c["v3: test + build"]
  end
  shared[("shared/<br>assets · code · config")] -.-> build
  build --> pages["GitHub Pages<br>/ · /v2/ · /v3/"]
```

Pull requests and other branches run the same checks in [`ci.yml`](.github/workflows/ci.yml)
without publishing.

## Repository

```
v1/  v2/  v3/      one app each: own package.json, public/, src/ and README
shared/            what two or more apps use: assets, framework-free code, tsconfig
docs/              specs and plans for each redesign, V1's design briefs
.github/workflows  ci.yml (checks) and deploy.yml (publish from main)
```

Each app is standalone and never imports from another; what they have in common
lives once in [`shared/`](shared/README.md).

```bash
cd v3            # or v1, v2  (Node 22, see .nvmrc)
npm install
npm run dev
```

More: [contributing](CONTRIBUTING.md) · [changelog](CHANGELOG.md) · [docs index](docs/README.md)

## Credits

A **non-commercial, fan-made tribute** with no affiliation to, or endorsement by,
the rights holders. *Love Live! Sunshine!!*, Aqours, its characters, names, logos
and music are © / ™ their respective owners (Project Lovelive! Sunshine!!, Bandai
Namco, Lantis, Sunrise and associated parties). Card art in V3 is from Love Live!
School idol festival (KLab / Bushiroad), with transparent extracts via Kach Again
(kachagain.com). No copyright or trademark infringement is intended; if you are a
rights holder and want something removed, please open an issue.
