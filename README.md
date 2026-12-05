# ShoesUnder

A responsive, budget-led demo shoe catalog. All products, prices, discounts, and descriptions are illustrative. There is no inventory, live retailer offer, payment flow, or checkout.

## Requirements

Node.js 20 or newer. No package installation or network access is required.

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

This validates the 18-product demo catalog and copies the static site to `dist/`. To serve the build locally, run `SHOESUNDER_STATIC_ROOT=dist npm run dev` on macOS/Linux or `$env:SHOESUNDER_STATIC_ROOT='dist'; npm run dev` in PowerShell. SVG assets are committed in `public/assets/`; `node scripts/generate-assets.js` regenerates them from the local catalog and palette when needed.

## Tests

```sh
npm test
```

Tests cover combined filters, budget thresholds, route and query state, product links, and HTTP route handling.

## Browsing

The homepage offers budget links for under $10, $25, $50, $100, and $150, category links, deals, search, and combined filters. Filters are encoded in the URL, so catalog results can be bookmarked or shared. Products have direct `/shoe/<slug>` pages. The demo uses original local SVG illustrations and system font fallbacks.
