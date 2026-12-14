# Contributing

How changes are made to this repo. It is a personal fan project, so these are
the house rules more than a process.

## Setup

- Node 22 (`.nvmrc`); each app declares its range under `engines`.
- Each version is its own app. Work inside one folder at a time:

  ```bash
  cd v3
  npm install
  npm run dev
  ```

## Which version to change

- **V3** (`v3/`) is the current site. New work goes here.
- **V2** (`v2/`) is kept online as it is. Fix bugs only.
- **V1** (`v1/`) is preserved as the original. Don't change it without a clear reason.

The apps never import from each other. What two or more of them use unchanged
lives once in `shared/` (see `shared/README.md`): put an asset there only when the
apps use the identical file, and code only when it imports nothing from an app.
Anything one version needs to change stays in that version's folder.

## Before you push

```bash
npm run typecheck   # v2, v3
npm test            # v2, v3
npm run build       # all
```

A change in `shared/` reaches every app that uses it: run the checks in `v2/` and
`v3/` (and build `v1/` for asset changes).

CI (`.github/workflows/ci.yml`) runs the same on every pull request and on every
push to a branch other than `main`.

## Branches, commits and deploys

- Branch from `main`; one branch per change.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/)
  with the version as scope: `feat(v3): …`, `fix(v2): …`, `ci: …`, `docs: …`.
- Merging or pushing to `main` deploys all three versions
  (`.github/workflows/deploy.yml`). Deploy is gated on the V2 and V3 tests.
- Add a line to `CHANGELOG.md` under **Unreleased** for anything a visitor would notice.

## Content rules

- **Facts are sourced.** Member details, dates, songs and tempos must come from a
  source logged in `v3/docs/FACT-CHECK.md`. If a detail can't be verified, leave it out.
- **Rights.** Official art, logos and music belong to their owners. Credit the
  source (see the site footer) and don't add material you can't attribute.
- **Generated files.** `v3/public/assets/cards/` and `v3/src/content/cards.json`
  come from `v3/scripts/build-cards.py`; don't edit them by hand.
- **No AI-design tells.** V3's `src/test/slop-rules.test.ts` and
  `design-rules.test.ts` fail the build on them; the reasoning is in
  `v3/docs/DESIGN-AUDIT.md`.

## Not in the repo

`Voice Line/` (source voice clips) and every `node_modules/`, `dist/` and cache
folder are git-ignored. Keep large source media out of git.
