# ShoesUnder

A responsive shoe deals site built from dated Amazon search observations. Product names, links, prices, offer labels, and ASIN-matched photos come from Amazon search and product pages. There is no live inventory, payment flow, or checkout.

## Product vision and roadmap

ShoesUnder helps shoppers discover observed shoe offers and then check them on Amazon. The source contains 927 unique ASIN records, of which 587 have observed offer evidence; 533 with verified ASIN images appear in listings. The offer search covered `shoe`, `crocs`, `boot`, `boots`, `sneaker`, and `sneakers`. Prices and offers were observed on 2026-12-05 or 2026-12-06 UTC. They may have changed since observation.

Where Amazon showed a higher `List` price, the card displays the rounded percentage below that reference price and shows both prices. Coupons and limited time labels appear without a calculated comparison when no reference price was available. Audience metadata is inferred from listing titles; titles without an explicit audience are grouped with `Unisex`. Product-page size and color options were observed separately and may change. Material is listed only when explicitly named in the product text. Listings can be filtered by budget, category, audience, size, color family, material, search, and sort.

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

For static hosting, serve `dist/` at the domain root and configure a single-page app fallback that serves `index.html` for direct visits to routes such as `/shoe/b0c2jzmcpc`, `/category/running`, and `/25`. The `/today` route also has its own entry file for direct visits; keep `public/today/index.html` in sync with `public/index.html`. The app uses root-relative paths for routes and assets, so hosting it under a subpath requires code changes. The local development server already handles these routes.

Maintainers: source records are in `public/catalog-source.js` and mapped for display in `public/catalog.js`. Every refresh keeps the original Amazon title for search and classification. The catalog uses `public/product-name.js` to generate the shopper-facing name for every ASIN, removing audience and footwear labels already shown on the cards. To refresh offers, run `node --use-env-proxy scripts/collect-deals.js` with a working proxy, then `node scripts/prune-nonfootwear.js` and `node --use-env-proxy scripts/collect-images.js`. Images are mapped by ASIN in `public/catalog-images.js` and stored in `public/assets/products/`. Images that cannot be verified or loaded use a neutral text fallback. Search result pages vary between requests; review newly collected records before publishing.

To collect missing product options, run `node scripts/collect-metadata.js --slow`. To revisit existing observations, add `--refresh`. The script reads Amazon product pages for displayed deals and writes dated size, color, and material metadata to `public/catalog-metadata.js`. Amazon may reject some requests; those values remain unverified. Product pages link to Amazon for current availability.

## Tests

```sh
npm test
```

Tests cover combined filters, budget thresholds, route and query state, direct product routes, and HTTP route handling. They do not render or click product links in a browser.

## Browsing

The catalog has a short introduction for each budget or category. Its Today’s Picks link opens `/today`, a curated shortlist of eight observed shoe offers. Four curated editions rotate at 00:00 UTC, and the page shows a countdown to the next selection. Edit the ASIN editions in `public/todays-picks.js` to change the featured shoes; keep valid deals with images. The rotation changes the selection, not the observed prices or offer dates. Filters are encoded in the URL, so results can be bookmarked or shared. All listed products have an observed offer; `/deals` is an alias for the full listing. Product pages display the offer basis and link to Amazon to confirm current terms. Listing cards show color, while product pages show recorded sizes as compact cells. Gray cells are gaps within the recorded size range, not a live stock check. Opening a product briefly slides the shoe into place with a faint trail, without changing its size. Holding a shoe image enlarges its image tile in place; releasing or scrolling restores it.

### Brands

The Brand filter uses the brands recorded on listed deals and supports shareable URLs such as `/?brand=new+balance`. Products without a recorded brand are grouped under “Brand not listed.” The catalog heading shows the selected brand and its monochrome logo when available.

The adidas, Nike, New Balance, Under Armour, PUMA, and Reebok marks come from [Simple Icons 16.0.0](https://www.npmjs.com/package/simple-icons/v/16.0.0). The remaining artwork comes from [Skechers](https://www.skechers.com/on/demandware.static/Sites-USSkechers-Site/-/default/dw8753ae16/images/logo.svg) and the Wikimedia Commons files for [Crocs](https://commons.wikimedia.org/wiki/File:Crocs_wordmark.svg), [Brooks](https://commons.wikimedia.org/wiki/File:Brooks_Sports_201x_logo.svg), and [ASICS](https://commons.wikimedia.org/wiki/File:Asics_Logo.svg).

### Themes

Additional marks come from [Simple Icons for Peloton](https://www.npmjs.com/package/simple-icons/v/16.0.0) and Wikimedia Commons for [Columbia](https://commons.wikimedia.org/wiki/File:Columbia_Sportswear_Co_logo.svg), [GUESS](https://commons.wikimedia.org/wiki/File:Guess_logo.svg), and [On](https://commons.wikimedia.org/wiki/File:On-cloud-logo-white-background.svg).

Use the Theme control in the header to choose Coral, Blue, Teal, Forest, or Violet. The choice applies to the catalog, Today's Picks, and product pages, and is saved for later visits. Catalog and product surfaces stay white and cool gray so the photographed shoes sit naturally on the page. The Today's Picks callout and panel use a soft tint of the selected accent. Coral is the default.

`public/theme.css` owns the palettes. Component rules in `public/styles.css` use its `--su-*` tokens, including the logo. The shared base keeps the canvas, hero, and product tiles neutral; each theme changes the logo, actions, highlights, focus color, and Picks tint. This follows [Nielsen Norman Group's guidance on color and visual hierarchy](https://www.nngroup.com/articles/color-enhance-design/) and checks key text combinations against [WCAG 2.2 contrast guidance](https://www.w3.org/TR/WCAG22/#contrast-minimum). Color alone cannot guarantee engagement; compare actual shopper behavior before treating one accent as a winner.

Preview a palette with `?theme=blue`, `?theme=teal`, `?theme=forest`, or `?theme=violet`, or run `ShoesUnderTheme.set('teal')` in the browser console. `ShoesUnderTheme.reset()` restores Coral. `public/theme.js` applies the choice before CSS loads and updates the browser chrome and favicon. To add a palette, add its name to `theme.js`, its override block to `theme.css`, and a choice to both HTML entry files.
