# shared

What the three apps have in common, kept once. Nothing here is installed or
built on its own: each app reads it by path.

```
shared/
├── public/            assets served exactly like an app's own public/ folder
│   ├── assets/        logos, member banners, emblems, portraits, signatures
│   └── favicon…       favicons used by V1 and V2 (V3 has its own)
├── src/               framework-free TypeScript used by V2 and V3, with its tests
│   ├── content/types.ts
│   ├── lib/           color, motionPref, webgl
│   ├── motion/tokens.ts
│   └── music/         beat, spectrum (+ auto-gain)
├── vite/sharedPublic.js   Vite plugin that layers public/ under each app's public/
└── tsconfig.base.json     compiler options V2 and V3 extend
```

## Assets: `public/`

Every app adds `sharedPublic()` to its Vite config:

- **dev:** a request the app's own `public/` can't answer is served from here;
- **build:** every file here is copied into the app's `dist/`, at the same path.

URLs don't change: code still writes `asset('assets/logo/cyaron.webp')`. **The app
always wins**: a file in an app's own `public/` at the same path replaces the
shared one (that is how V3 keeps its own favicons). An app can leave shared files
out with `sharedPublic({ exclude: [...] })`; V1 and V3 do, for files they never show.

Put a file here when two or more apps use the identical file. A file only one app
uses, or that one app changes, stays in that app's `public/`.

## Code: `src/`

Imported as `@shared/...` (an alias in each app's `vite.config.ts` and `paths` in
its `tsconfig.json`):

```ts
import { EASE, DUR } from '@shared/motion/tokens'
```

Only code with **no imports from an app** belongs here: no stores, no i18n, no
React components (those resolve packages from each app's own `node_modules`).
Changing a file here changes V2 as well as V3, so keep V2's behaviour unchanged.

The tests next to these modules run once, from V3's suite (`npm test` in `v3/`).
`shared/` has no `node_modules`, so nothing here may import a package, tests
included: use Vitest's globals (`it`, `expect`, `vi`) instead of `import … from 'vitest'`.
