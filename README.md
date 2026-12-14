# Aqours — Love Live! Sunshine!! Fan Tribute

[![Deploy](https://github.com/Amiris01/aqours-sunshine-tribute/actions/workflows/deploy.yml/badge.svg)](https://github.com/Amiris01/aqours-sunshine-tribute/actions/workflows/deploy.yml)
[![CI](https://github.com/Amiris01/aqours-sunshine-tribute/actions/workflows/ci.yml/badge.svg)](https://github.com/Amiris01/aqours-sunshine-tribute/actions/workflows/ci.yml)

A fan tribute to **Aqours**, the nine-member school idol group from
*Love Live! Sunshine!!*. Three versions of the site live side by side, each a
standalone app, published together on one GitHub Pages site.

| Version | Folder | Live | Stack | Status |
|---|---|---|---|---|
| V3 | [`v3/`](v3/) | [/v3/](https://amiris01.github.io/aqours-sunshine-tribute/v3/) | Vite, React, TypeScript, Tailwind, WebGL | Current |
| V2 | [`v2/`](v2/) | [/v2/](https://amiris01.github.io/aqours-sunshine-tribute/v2/) | Vite, React, TypeScript, Tailwind | Kept as is |
| V1 | [`v1/`](v1/) | [/](https://amiris01.github.io/aqours-sunshine-tribute/) | Vite, React | Original, preserved |

## Repository layout

```
.
├── v1/                   V1 app
├── v2/                   V2 app
├── v3/                   V3 app (current)
│   ├── src/              app code, content and tests
│   ├── public/assets/    images served as-is (card art is generated)
│   ├── scripts/          asset generators (card art, group layouts)
│   └── docs/             design audit and fact-check log
├── docs/                 specs, plans and V1's design archive (see docs/README.md)
├── .github/workflows/    ci.yml (checks) and deploy.yml (publish from main)
├── CHANGELOG.md
└── CONTRIBUTING.md
```

Each app has its own `package.json`, lockfile and README; none imports from another.

## Quick start

Requires Node 22 (see `.nvmrc`).

```bash
cd v3              # or v1, v2
npm install
npm run dev        # dev server
npm test           # v2, v3
npm run build
```

Each folder's README has the details.

## Deploy

Pushing to `main` runs `deploy.yml`: it builds V1, tests and builds V2 and V3, and
publishes V1 at the site root with V2 and V3 at `/v2/` and `/v3/`. Other branches
and pull requests are checked by `ci.yml`. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Credits and disclaimer

This is a **non-commercial, fan-made tribute** with no affiliation to, or
endorsement by, the rights holders.

*Love Live! Sunshine!!*, Aqours, its characters, names, logos, and music are
© / ™ their respective owners (Project Lovelive! Sunshine!!, Bandai Namco,
Lantis, Sunrise, and associated parties). Card art in V3 is from Love Live!
School idol festival (KLab / Bushiroad), with transparent extracts via
Kach Again (kachagain.com). All rights to those works belong to them. No
copyright or trademark infringement is intended.

If you are a rights holder and want something removed, please open an issue.
