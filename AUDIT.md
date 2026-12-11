# Project audit — 11 December 2026

Remediation completed on 11 December 2026. The original findings below are retained as the historical audit; their file paths and line numbers refer to the original revision.

- Updated React to 19.3.1, Vite to 8.4.2, the React plugin to 6.3.1, Oxlint to 1.97.0, matching type packages, and TypeScript to 7.0.2. The full npm security audit reports zero vulnerabilities.
- Importer now validates feeds, rejects empty/incomplete catalogs, paginates, retries rate limits within bounds, uses timeouts, previews diffs, requires explicit removal review, and stages both outputs with rollback on replacement errors.
- Refreshed from a reviewed live source snapshot: 97 source products, 45 catalog entries, 52 excluded items. Eight new IDs replace three prior IDs. Uranus and Mahetia retain aliases; Glossy Gold is absent from the feed and its saved status is preserved as historical collection data.
- Native dialog manages initial focus, Tab wrapping, Escape, focus restoration, background inertness, and scroll locking.
- Collection persistence uses one snapshot for both statuses, reads legacy keys, handles failures without crashing, preserves unreadable saved data, synchronizes tabs, migrates replacement IDs, and excludes historical IDs from catalog counts. Retrying unsaved changes preserves edits from other tabs.
- The final interface includes collection status controls, descriptions, and frosted-glass carousel indicators. Search, filters, backup controls, the redundant result count, and purchase links were removed at the user's request. Saved collection state remains browser-local.
- Carousel controls have accessible tap targets, a visible focus state, active-slide semantics, background blur with a fallback, and reduced-motion support.
- Refactored pure collection rules into `src/lib/collection.ts`, browser persistence into `src/lib/collectionStorage.ts`, view transitions into `src/lib/viewTransitions.ts`, and carousel controls into `src/components/CarouselIndicators.tsx` with colocated CSS. Removed the unused restore path and simplified pending edits to the single product being toggled.
- Added strict TypeScript checks, unit and Chromium browser/accessibility regression suites, pull-request validation, deployment gating, security checks, Node 24 configuration, and weekly Dependabot updates.
- Existing untracked screenshots are historical assets and are excluded from this change.

Verification: clean dependency installation, lint, 13 unit tests, strict type checking, production build, 13 Chromium browser tests, npm security auditing, and whitespace checks pass. Accessibility scans report no violations at 320, 768, 1024, and 1440 pixels, including the open dialog. The glass controls were visually inspected over a real product image. Rebuilding from the reviewed source snapshot produces 45 unique figure IDs with no further removals.

Browser coverage is Chromium. Other browser engines have not been exercised. Pushing to `master` triggers the configured GitHub Pages validation and deployment workflow.

## Initial audit (before remediation)

The app passes lint and the production build, but needs dependency maintenance, safer catalog imports, and accessibility and persistence fixes. This audit did not change application code, dependencies, or catalog data.

Reviewed local commit `a283b56106d861262ccd75fb0ebc2bc1cd575dd0`. The remote HEAD and `master` point to the same commit. Existing untracked `CHANGELOG.md` and `screenshots/` were left untouched.

## Findings and recommended order

1. **High: update development/build dependencies and resolve security advisories.** `npm audit` reports four high-severity vulnerable packages: Vite 8.1.2, PostCSS 8.5.16, nanoid 3.3.15, and source-map-js 1.2.1. The latter three come through Vite → PostCSS. npm reports fixes available for all four. Update within the existing version ranges first, review the lockfile, and rerun audit, lint, and build. The advisories affect development/build tooling; `npm audit --omit=dev` reports zero vulnerabilities. This does not establish exploitability of the deployed static site.

   Sources: [Vite advisory](https://github.com/advisories/GHSA-587h-7wmj-h5pm), [PostCSS advisory](https://github.com/advisories/GHSA-r28c-9q8g-f849), [nanoid advisory](https://github.com/advisories/GHSA-2v37-7h3g-55p8), [source-map-js advisory](https://github.com/advisories/GHSA-68fv-2mgg-jv7q).

2. **High: prevent invalid imports from overwriting the catalog.** At `scripts/import-products.mjs:218`, a missing `products` property becomes an empty array and is written to both output files. Reproduced with a mocked successful `{}` response and in-memory writes: the importer reports success and generates an empty catalog. Validate the response schema and nonempty result before writing; flag unexpectedly large reductions for review; stage both outputs before replacing existing files. Add a request timeout and bounded handling for rate limits. Fetch all pages if the source exceeds the current 250-item cap.

3. **Medium: make the description modal keyboard accessible.** `src/components/DescriptionModal.tsx:9` handles Escape but never moves focus into the dialog, contains Tab navigation, restores focus to the opener, or makes the background inert. `aria-modal` alone does not implement those behaviors. Prefer a native modal `<dialog>` or implement the complete focus lifecycle. Prevent background scrolling while it is open. Verify opening, Tab/Shift+Tab, Escape, and focus restoration in a browser.

4. **Medium: handle storage failures and catalog changes.** `src/lib/ownedProducts.ts:32` writes without catching errors. A mocked blocked-storage write throws; these calls run in an App effect, so a storage exception can interrupt rendering and persistence. Handle failures and expose an unsaved-state message. Loaded numeric IDs are not reconciled against the current catalog, while `src/App.tsx` uses raw Set sizes for totals. Removed products can therefore remain counted without appearing in the grid. Keep historical ownership separately if desired, but calculate visible catalog totals from current IDs. Add JSON export/import so the browser-only collection can be backed up. A `storage` listener would also prevent stale state across open tabs from overwriting newer choices.

5. **Medium: refresh the catalog after hardening the importer.** The saved data was generated on 1 July 2026 from 86 source products, yielding 40 figures. The live collection page reports 97 source products. The JSON feed returned HTTP 429, so exact additions/removals could not be verified and no import was run. The count difference does not mean 11 additional figures: accessories and size variants are filtered. Review the imported and rejected diffs, including deduplication choices and changed IDs, before publishing.

   Source: [Donkey Products collection](https://donkey-products.com/en/collections/manekineko).

6. **Medium: add focused regression coverage.** There is no test script or test suite. Cover malformed/empty import responses, size preference and deduplication, status mutual exclusion, storage failure, stale IDs, and modal keyboard behavior. CI currently runs lint and build only, and deployment triggers on pushes to `main`/`master`; add pull-request validation and run the focused tests before deployment.

7. **Lower priority: improve carousel controls and motion preferences.** Carousel dots are 8×8px with a 6px gap in `src/App.css`; enlarge their clickable area and give them a deliberate visible focus treatment. Offscreen slides remain in the accessibility tree. Apply reduced-motion handling to carousel and hover transitions as well as the existing view-transition rule. Verify narrow-screen layouts and keyboard navigation in a browser.

8. **Lower priority: document the runtime and review repository housekeeping.** CI uses Node 24, but package.json does not declare an engine and there is no version-manager file. Document/pin a supported Node version. Decide whether the existing untracked changelog and screenshots should be committed. Consider search/status filtering and product purchase links after correctness work; product URLs are already present in the data.

## Available dependency updates

Direct registry checks using `npm outdated` on 11 December 2026:

| Package | Installed/locked | Newest allowed by current range | Registry latest |
| --- | --- | --- | --- |
| react / react-dom | 19.2.7 | 19.3.1 | 19.3.1 |
| vite | 8.1.2 | 8.4.2 | 8.4.2 |
| @vitejs/plugin-react | 6.0.3 | 6.3.1 | 6.3.1 |
| oxlint | 1.72.0 | 1.97.0 | 1.97.0 |
| @types/react | 19.2.17 | 19.3.3 | 19.3.3 |
| @types/react-dom | 19.2.3 | 19.3.0 | 19.3.0 |
| @types/node | 24.13.2 | 24.19.5 | 26.6.12 |
| typescript | 6.0.3 | 6.0.3 | 7.0.2 |

Keep Node types aligned with the Node 24 runtime. Evaluate TypeScript 7 separately as a major upgrade; it is not necessary to resolve the reported security findings. Registry references: [React](https://registry.npmjs.org/react/latest), [Vite](https://registry.npmjs.org/vite/latest), [TypeScript](https://registry.npmjs.org/typescript/latest).

## Verification and limitations

- `npm run lint`: passed.
- `npm run build`: passed with Node 24.14.0; generated JavaScript is 260.05 kB / 80.11 kB gzip.
- `npm audit`: four high-severity vulnerable packages, fixes available.
- `npm audit --omit=dev`: zero reported vulnerabilities.
- Catalog consistency: 40 unique IDs; all 40 entries have a primary image and description; 67 image entries in total.
- Remote branch comparison: local HEAD equals remote HEAD/master.
- Invalid importer response and blocked-storage behavior were reproduced with mocks; catalog and browser storage were not modified.
- No browser interaction, visual accessibility audit, live image-link sweep, clean `npm ci`, or GitHub Actions run inspection was performed. Build success uses the existing installed dependencies. Live JSON catalog comparison was blocked by HTTP 429.

Suggested first implementation batch: update compatible dependencies, make imports fail safely, fix modal focus and storage error handling, add the focused regression checks, then refresh and review the catalog.
