# Changelog

## 2026-12-11

- Refactored collection rules, browser persistence, view transitions, and carousel indicators into focused modules.
- Restyled carousel indicators with frosted glass, subtle highlights, accessible tap targets, and a compact active marker.

- Updated compatible dependencies and upgraded TypeScript to 7; resolved all reported npm vulnerabilities.
- Added guarded product imports with pagination, timeouts, retries, dry runs, staged output, and explicit removal review.
- Refreshed the catalog to 45 figures from 97 products and preserved aliases for replacement IDs.
- Added atomic collection snapshots, legacy migration, storage-failure feedback, correct current-catalog totals, and cross-tab updates.
- Kept the catalog interface simple: collection controls and descriptions, without search, filters, backup buttons, or purchase links.
- Fixed modal focus management, background scrolling, carousel targets, hidden-slide accessibility, and reduced-motion behavior.
- Added unit and browser/accessibility checks, pull-request validation, security auditing, Node 24 configuration, and Dependabot updates.

## 2026-07-28

- Added a persistent “Buy next” status for planning future purchases.
- Sorted the catalog into owned items, next-to-buy items, and the remaining collection.
- Added collection totals and mutually exclusive owned/next-to-buy controls.
- Restyled and bottom-aligned the card actions, with “Read more” as the final full-width button.
