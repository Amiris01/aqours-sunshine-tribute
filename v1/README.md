# Aqours Tribute — V1

The original Aqours fan tribute: one long page that descends from a sunny sky into
the sea, with the nine members, the three sub-units and the discography with
Spotify players. Vite + React (JavaScript).

- **Live:** https://amiris01.github.io/aqours-sunshine-tribute/
- **Status:** preserved as the original. Don't change it without a clear reason
  (see `../CONTRIBUTING.md`).
- **Built from:** the briefs in `../docs/v1-design/`.

## Run

Node 22 (`../.nvmrc`).

```bash
cd v1
npm install
npm run dev        # http://localhost:5173/aqours-sunshine-tribute/
npm run build      # build to v1/dist
npm run preview    # serve the build
```

On Windows you can also double-click **`start.bat`**.

V1 has no automated tests; CI checks that it builds.

## Layout

```
src/
├── App.jsx            page sections, in order
├── components/        hero water, member showcase, sub-units, disc cards, player bar, icons
├── data.js            members, units, releases (facts and asset paths)
├── i18n/              EN/JA strings and the language switch
├── anim/              GSAP scroll reveals
└── index.css          all styles
public/assets/         V1-only images (PNG member portraits)
```

Logos, banners, emblems, signatures and favicons come from `../shared/public/`
(see `../shared/README.md`); `vite.config.js` adds them with `sharedPublic()`.
