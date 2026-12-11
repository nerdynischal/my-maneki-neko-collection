# Maneki Neko Catalog

A personal catalog of Donkey Products Maneki Neko figures. Browse images and descriptions, track owned figures and next purchases.

The catalog currently contains **45 figures from 97 source products**, refreshed on **11 December 2026**. Accessories and duplicate size variants are excluded; the normal figure is preferred when available. A blind-box figure is included as one catalog entry, rather than guessing which individual character a box contains.

## Run locally

Use Node **24.14 or later within Node 24**. `.nvmrc`, `package.json`, and CI use Node 24.

```sh
nvm use
npm ci
npm run dev
```

Vite serves the app under `/my-maneki-neko-collection/`. To build and preview production output:

```sh
npm run build
npm run preview
```

## Collection tracking

- Toggle **Owned** or **Buy next** on a figure; these statuses are mutually exclusive.
- Owned figures appear first, followed by figures marked as next to buy.
- Open **Read more** for descriptions.
- Switch product images using the frosted-glass carousel controls, with visible keyboard focus and reduced-motion support.

Collection choices are personal to the current browser and origin. They are not synced to a backend. Open tabs on the same origin receive storage updates. When browser storage fails, the app keeps edits in the current tab and offers a retry control. Corrupt saved data is preserved instead of being overwritten by an empty fallback.

Both statuses are stored together under `maneki-neko-collection`. Existing `maneki-neko-owned-products` and `maneki-neko-next-to-buy-products` values are read when the new key is absent. The legacy keys are retained for recovery. A successful edit saves the combined format. Replaced product IDs are mapped to the current figure; other historical IDs remain saved but do not inflate catalog totals.

## Code organization

- `src/lib/collection.ts`: collection rules, snapshot validation, counts, and product ID migration.
- `src/lib/collectionStorage.ts`: browser storage and legacy key migration.
- `src/lib/viewTransitions.ts`: optional, reduced-motion-aware sorting transitions.
- `src/hooks/useCollection.ts`: persistence feedback, pending edits, and cross-tab synchronization.
- `src/components/CarouselIndicators.tsx`: accessible image controls with colocated glass styling.

## Product imports

Preview additions and removals without changing files:

```sh
npm run import:products -- --dry-run
```

Apply an import:

```sh
npm run import:products
```

The importer validates source data, uses request timeouts and bounded retries, fetches subsequent pages, filters merchandise, prefers normal sizes, and stages both outputs before replacing them. Invalid/empty data and missing figure images or descriptions fail without changing the catalog. If replacement fails after staging, the importer attempts to restore the original files.

Any removed figure ID stops a normal import. Review the preview and source before explicitly allowing removals:

```sh
npm run import:products -- --allow-removals
```

Review both output diffs before committing:

- `src/data/products.json`: catalog, source timestamp, counts, and prior IDs for replaced figures.
- `src/data/rejected-products.json`: excluded merchandise and duplicate size variants.

The 11 December refresh adds eight current entries and drops three prior IDs: Uranus has a replacement ID, full-size Mahetia supersedes the mini, and Glossy Gold is no longer listed. The first two retain aliases for existing collection choices. The net catalog increase is five figures.

Data source: [Donkey Products collection](https://donkey-products.com/en/collections/manekineko) and its [product JSON feed](https://donkey-products.com/en/collections/manekineko/products.json?limit=250). Product descriptions and images come from that source and may use different languages.

## Checks

Install Chromium once for browser tests:

```sh
npx playwright install chromium
```

Run all local validation:

```sh
npm run check
npm audit
```

Individual commands:

```sh
npm run lint
npm test
npm run build
npm run test:e2e
```

Unit tests cover import validation, pagination/retries, size preference, removal guards, staged writes, collection exclusivity, saved-state validation, and ID migrations. Browser tests cover persistence failures and recovery without overwriting other tabs, cross-tab updates, modal keyboard navigation, reduced motion, and accessibility at 320, 768, 1024, and 1440 pixels. Browser tests use image fixtures to stay independent of the product CDN.

CI performs a clean install, security audit, lint, unit tests, production build, and Chromium interaction/accessibility checks for pull requests and deployment branches. Dependabot checks npm packages and GitHub Actions weekly; Node types stay on the Node 24 major.

## Deployment

GitHub Pages: [Maneki Neko Catalog](https://nerdynischal.github.io/my-maneki-neko-collection/).

The Vite base is `/my-maneki-neko-collection/`. Set repository Pages to deploy from **GitHub Actions**. Pushes to `main`/`master` and manual workflow runs validate and deploy `dist`; pull requests validate without publishing. Deployment permissions are limited to the deploy job.

See [AUDIT.md](AUDIT.md) for the original findings and remediation record, and [CHANGELOG.md](CHANGELOG.md) for changes.
