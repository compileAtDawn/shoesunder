# ShoesUnder

A responsive shoe deals site built from dated Amazon search observations. Product names, links, prices, offer labels, and ASIN-matched photos come from Amazon search and product pages. There is no live inventory, payment flow, or checkout.

## Product vision and roadmap

ShoesUnder helps shoppers discover observed shoe offers and then check them on Amazon. The source contains 927 unique ASIN records, of which 587 have observed offer evidence; 533 with verified ASIN images appear in listings. The offer search covered `shoe`, `crocs`, `boot`, `boots`, `sneaker`, and `sneakers`. Prices and offers were observed on 2026-12-05 or 2026-12-06 UTC. They may have changed since observation.

Where Amazon showed a higher `List` price, the card displays the rounded percentage below that reference price and shows both prices. Coupons and limited time labels appear without a calculated comparison when no reference price was available. Audience metadata is inferred from listing titles; titles without an explicit audience are marked `Not specified`. Listings can be filtered by budget, category, audience, search, and sort.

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

The build requires at least 300 mapped products and validates source records, unique ASINs and slugs, Amazon links, categories, observation dates, preservation of known or unknown prices, and mapped image files. It removes and recreates `dist/`, then copies `public/` into it. To serve the build locally, run `SHOESUNDER_STATIC_ROOT=dist npm run dev` on macOS/Linux or `$env:SHOESUNDER_STATIC_ROOT='dist'; npm run dev` in PowerShell.

For static hosting, serve `dist/` at the domain root and configure a single-page app fallback that serves `index.html` for direct visits to routes such as `/shoe/b0c2jzmcpc`, `/category/running`, and `/25`. The app uses root-relative paths for routes and assets, so hosting it under a subpath requires code changes. The local development server already handles these routes.

Maintainers: source records are in `public/catalog-source.js` and mapped for display in `public/catalog.js`. To refresh offers, run `node --use-env-proxy scripts/collect-deals.js` with a working proxy, then `node scripts/prune-nonfootwear.js` and `node --use-env-proxy scripts/collect-images.js`. Images are mapped by ASIN in `public/catalog-images.js` and stored in `public/assets/products/`. Images that cannot be verified or loaded use a neutral text fallback. Search result pages vary between requests; review newly collected records before publishing.

## Tests

```sh
npm test
```

Tests cover combined filters, budget thresholds, route and query state, direct product routes, and HTTP route handling. They do not render or click product links in a browser.

## Browsing

The homepage offers budget links for under $10, $25, $50, $100, and $150, category links, search, and combined filters. Filters are encoded in the URL, so results can be bookmarked or shared. All listed products have an observed offer; `/deals` is an alias for the full listing. Product pages display the offer basis and link to Amazon to confirm current terms.
