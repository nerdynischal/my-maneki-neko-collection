# Maneki Neko Catalog

A minimal personal catalog for tracking Donkey Products Maneki Neko cat figures.

The app imports the Maneki Neko collection, keeps only the cat figures, removes duplicate size variants, and presents the remaining products in a full-width visual grid. Ownership is tracked locally in the browser so the catalog can be used as a lightweight collection checklist.

## Features

- 40 cat figures imported from 86 source products
- Non-figure products are excluded, including keyrings, mugs, bottles, snowglobes, candles, and money boxes
- Duplicate size variants are collapsed so only the normal figure is shown
- Product tiles use carousel images from the product and read-more content
- Product descriptions open in an in-app modal
- Owned and next-to-buy status can be toggled from each product tile
- Owned and next-to-buy states are saved in `localStorage`
- Owned figures appear first, followed by figures marked as next to buy
- The page summary shows owned, next-to-buy, and total counts

## Getting Started

Install dependencies:

```sh
npm install
```

Start the development server:

```sh
npm run dev
```

Build for production:

```sh
npm run build
```

Preview the production build locally:

```sh
npm run preview
```

Run lint checks:

```sh
npm run lint
```

## Product Import

Refresh the product data with:

```sh
npm run import:products
```

The import script fetches the Donkey Products Shopify collection JSON, filters the result to cat figures, prefers the normal size when multiple sizes exist, extracts product descriptions, and collects additional read-more images.

It writes:

- `src/data/products.json` for the webpage
- `src/data/rejected-products.json` for skipped non-figure products and duplicate size variants

## Data Source

- https://donkey-products.com/en/collections/manekineko/products.json?limit=250
- https://donkey-products.com/en/collections/manekineko?page=1
- https://donkey-products.com/en/collections/manekineko?page=2
- https://donkey-products.com/en/collections/manekineko?page=3

## Deployment

This project is configured for GitHub Pages at:

```txt
https://nerdynischal.github.io/my-maneki-neko-collection/
```

The Vite `base` path is set to `/my-maneki-neko-collection/`, and `.github/workflows/deploy.yml` builds the app and deploys the `dist` folder to GitHub Pages.

In the GitHub repository settings, set Pages to deploy from **GitHub Actions**.

## Notes

Ownership and next-to-buy choices are personal to the current browser and device. They are stored under the `maneki-neko-owned-products` and `maneki-neko-next-to-buy-products` localStorage keys and are not synced to a backend.
