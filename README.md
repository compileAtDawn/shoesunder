# ShoesUnder

A responsive, budget-led shoe catalog built from a dated local Amazon search snapshot. Product names, links, and available prices come from that snapshot; product cards display text placeholders in their image areas. There is no live inventory or retailer offer, payment flow, or checkout.

## Product vision and roadmap

ShoesUnder aims to help shoppers discover legitimate online shoe coupons and deals, then direct them to matching offers on Amazon. The current catalog contains 351 unique ASIN records observed on 2026-12-05. Prices were observed for 347 records; four have unknown prices. Observed prices may differ from current retailer prices. No deals or coupons have been verified.

The catalog is organized by category and browsable with the existing budget, category, deals, search, and sort filters. The build requires at least 300 mapped products. A future phase is to add filters to help shoppers narrow down matching offers.

## Requirements

Node.js 20 or newer. No package installation or external network access is required to develop, build, or test locally.

## Local development

From the project root:

```sh
npm run dev
```

Open <http://localhost:3000>. To use another port, set `PORT` before starting the server (for example, `PORT=4000 npm run dev` on macOS/Linux or `$env:PORT=4000; npm run dev` in PowerShell).

## Build

```sh
npm run build
```

The build requires at least 300 mapped products and validates source records, unique ASINs and slugs, Amazon links, categories, observation dates, and preservation of known or unknown prices. It does not check whether referenced image files exist. It removes and recreates `dist/`, then copies `public/` into it. To serve the build locally, run `SHOESUNDER_STATIC_ROOT=dist npm run dev` on macOS/Linux or `$env:SHOESUNDER_STATIC_ROOT='dist'; npm run dev` in PowerShell.

For static hosting, serve `dist/` at the domain root and configure a single-page app fallback that serves `index.html` for direct visits to routes such as `/shoe/b0c2jzmcpc`, `/category/running`, and `/25`. The app uses root-relative paths for routes and assets, so hosting it under a subpath requires code changes. The local development server already handles these routes.

Maintainers: source records are in `public/catalog-source.js` and mapped for display in `public/catalog.js`. Product cards display text placeholders in their image areas.

## Tests

```sh
npm test
```

Tests cover combined filters, budget thresholds, route and query state, direct product routes, and HTTP route handling. They do not render or click product links in a browser.

## Browsing

The homepage offers budget links for under $10, $25, $50, $100, and $150, category links, deals, search, and combined filters. Filters are encoded in the URL, so catalog results can be bookmarked or shared. Products have direct `/shoe/<slug>` pages. Products without an observed price are excluded from budget results. The deals filter has no verified deals to show. Product cards display text placeholders and use system font fallbacks.
