# ShoesUnder

A responsive, budget-led demo shoe catalog. All products, prices, discounts, and descriptions are illustrative. There is no inventory, live retailer offer, payment flow, or checkout.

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

The build requires 16–20 products with unique slugs and checks that each has a name, category, numeric price, and image field. It does not check whether referenced image files exist. It removes and recreates `dist/`, then copies `public/` into it. To serve the build locally, run `SHOESUNDER_STATIC_ROOT=dist npm run dev` on macOS/Linux or `$env:SHOESUNDER_STATIC_ROOT='dist'; npm run dev` in PowerShell.

For static hosting, serve `dist/` at the domain root and configure a single-page app fallback that serves `index.html` for direct visits to routes such as `/shoe/canvas-low`, `/category/running`, and `/25`. The app uses root-relative paths for routes and assets, so hosting it under a subpath requires code changes. The local development server already handles these routes.

Maintainers: edit product data in `public/catalog.js`. The SVG illustrations are committed in `public/assets/`; run `node scripts/generate-assets.js` to regenerate them from the catalog and the palettes in that script, then run the build. Check that each product's image field names an existing asset, since the build does not verify that.

## Tests

```sh
npm test
```

Tests cover combined filters, budget thresholds, route and query state, direct product routes, and HTTP route handling. They do not render or click product links in a browser.

## Browsing

The homepage offers budget links for under $10, $25, $50, $100, and $150, category links, deals, search, and combined filters. Filters are encoded in the URL, so catalog results can be bookmarked or shared. Products have direct `/shoe/<slug>` pages. The demo uses original local SVG illustrations and system font fallbacks.
