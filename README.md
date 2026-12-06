# ShoesUnder

A responsive shoe deals site built from dated Amazon search observations. Product names, links, prices, offer labels, and ASIN-matched photos come from Amazon search and product pages. There is no live inventory, payment flow, or checkout.

## Product vision and roadmap

ShoesUnder helps shoppers find dated Amazon shoe offers. The collector follows Amazon’s next-page links through the configured footwear departments and style searches. A full refresh retires offers it could not reconfirm. A partial refresh preserves earlier dated offers unless there is new price evidence for that pair.

Listings require a price and either a higher observed list or typical price or an explicit percentage coupon. Cards name the comparison Amazon supplied and show both amounts and the rounded discount. A limited-time badge alone does not qualify. Audience metadata comes from listing titles. For offers verified on a product page, the catalog shows the selected size and color beside the price and uses that pair in the filters. Other size and color options are dated observations. Material is listed when explicitly named in the product text.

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

Maintainers: source records are in `public/catalog-source.js` and mapped for display in `public/catalog.js`. Every refresh keeps the original Amazon title for search and classification. The catalog uses `public/product-name.js` to generate the shopper-facing name for every ASIN, removing audience and footwear labels already shown on the cards. Run `node scripts/collect-deals.js` to refresh offers from public Amazon pages. The live sweep fetches photos for the offers it verifies. Images are mapped by ASIN in `public/catalog-images.js` and stored in `public/assets/products/`. An offer appears in the deal grid once its ASIN has a verified image. The sweep report lists offers still missing a photo. Search result pages vary between requests; review newly collected records before publishing.

To collect missing product options, run `node scripts/collect-metadata.js --slow`. To revisit existing observations, add `--refresh`. The script reads Amazon product pages for displayed deals and writes dated size, color, and material metadata to `public/catalog-metadata.js`. Amazon may reject some requests; those values remain unverified. Product pages link to Amazon for current availability.

The collector browses shoe departments without requiring title keywords. It follows child departments in Amazon’s browse and search navigation, learns additional shoe departments from product breadcrumbs, and supplements them with style searches for Chelsea and combat boots, canvas sneakers, barefoot and trail running shoes, and fashion sneakers. Each result ASIN can lead to a product page and its size and color variations, even when the search card has no readable title or price. Run `node scripts/collect-deals.js --targeted Barefoot`, `--targeted Canvas`, `--targeted Boots`, or `--targeted Fashion` for a style refresh. The summary counts failed and skipped searches separately. An Amazon verification page stops further requests. Exit code 2 indicates partial coverage. Public result pages expose only part of Amazon’s inventory.

Each run writes a JSON-lines report under `.catalog-runs/`. Look up an ASIN to see the result pages where it appeared, the parent listing that exposed it as a variant, and the price decision. A full sweep alternates between department pages, catalog entries, newly listed models, and size and color variations. An individual category failure leaves the other queues available. The collector saves full-price footwear found in results so future sweeps can revisit the family when a size or color goes on sale.

To replay product pages captured on a known date, save each page as `ASIN.html` and run `node scripts/collect-deals.js --product-pages DIRECTORY --observed-date YYYY-MM-DD`. The importer checks the selected ASIN and its own price, and updates only the captured offers. Run `node scripts/collect-images.js ASIN ...` to fetch just their images.

For missing brands, the collector checks for a known brand explicitly named before the audience in the title, or reads the brand field or store byline for the same ASIN. Run `node scripts/collect-deals.js --brands-only` to backfill the existing catalog.

## Tests

```sh
npm test
```

Tests cover combined filters, budget thresholds, route and query state, direct product routes, and HTTP route handling. They do not render or click product links in a browser.

## Browsing

Today’s Picks appears at the left of the results row in every catalog view. The link opens `/today`, a curated shortlist of eight observed shoe offers. Four curated editions rotate at 00:00 UTC, and the page shows a countdown to the next selection. Edit the ASIN editions in `public/todays-picks.js` to change the featured shoes; keep valid deals with images. The rotation changes the selection, not the observed prices or offer dates. Filters are encoded in the URL, so results can be bookmarked or shared. All listed products have an observed offer; `/deals` is an alias for the full listing. Product pages display the offer basis and link to Amazon to confirm current terms. Listing cards show color, while product pages show recorded sizes as compact cells. Gray cells are gaps within the recorded size range, not a live stock check. Opening a product briefly slides the shoe into place with a faint trail, without changing its size. Holding a shoe image enlarges its image tile in place; releasing or scrolling restores it.

### Brands

The catalog includes coupon-only offers by default. Turn off **Include coupons** to see only observed price reductions. The URL records the choice, and coupon cards display the observed item price before applying the coupon.

Open **Brands** to search the brand names and check one or more entries. Results match any checked brand and still respect the other active filters. **Clear** removes the brand selections while keeping the other filters. Brand selections can be shared with repeated URL parameters, such as `/?brand=new+balance&brand=asics`.

The dropdown uses the brands recorded on listed deals and groups products without a recorded brand under “Brand not listed.” A single selected brand appears in the catalog heading with its mark when available. Walk Hero uses its short name throughout the catalog, including when opening a bookmark with its original longer name. Brands without verified artwork use initials.

The adidas, Nike, New Balance, Under Armour, PUMA, and Reebok marks come from [Simple Icons 16.0.0](https://www.npmjs.com/package/simple-icons/v/16.0.0). The remaining artwork comes from [Skechers](https://www.skechers.com/on/demandware.static/Sites-USSkechers-Site/-/default/dw8753ae16/images/logo.svg) and the Wikimedia Commons files for [Crocs](https://commons.wikimedia.org/wiki/File:Crocs_wordmark.svg), [Brooks](https://commons.wikimedia.org/wiki/File:Brooks_Sports_201x_logo.svg), and [ASICS](https://commons.wikimedia.org/wiki/File:Asics_Logo.svg).

The monochrome DC Shoes and Vans icons use the primary marks from the [DC Shoes logo](https://en.wikipedia.org/wiki/File:DCSHOECOUSA_Logo.svg) and the [Vans company logo](https://commons.wikimedia.org/wiki/File:Vans_company_logo.svg).

Additional brand artwork is stored locally in `public/assets/brands/`. Each entry in `public/brand-artwork.js` identifies the product page, brand storefront, retailer, manufacturer, or trademark filing that supplied it. Entries using a standard-character trademark drawing are labeled in the map.

### Themes

Additional marks come from [Simple Icons for Peloton](https://www.npmjs.com/package/simple-icons/v/16.0.0) and Wikimedia Commons for [Columbia](https://commons.wikimedia.org/wiki/File:Columbia_Sportswear_Co_logo.svg), [GUESS](https://commons.wikimedia.org/wiki/File:Guess_logo.svg), and [On](https://commons.wikimedia.org/wiki/File:On-cloud-logo-white-background.svg).

Use the Theme control in the header to choose Coral, Blue, Teal, Forest, or Violet. The choice applies to the catalog, Today's Picks, and product pages, and is saved for later visits. Catalog and product surfaces stay white and cool gray so the photographed shoes sit naturally on the page. The Today's Picks callout and panel use a soft tint of the selected accent. Coral is the default.

`public/theme.css` owns the palettes. Component rules in `public/styles.css` use its `--su-*` tokens, including the logo. The shared base keeps the canvas, hero, and product tiles neutral; each theme changes the logo, actions, highlights, focus color, and Picks tint. This follows [Nielsen Norman Group's guidance on color and visual hierarchy](https://www.nngroup.com/articles/color-enhance-design/) and checks key text combinations against [WCAG 2.2 contrast guidance](https://www.w3.org/TR/WCAG22/#contrast-minimum). Color alone cannot guarantee engagement; compare actual shopper behavior before treating one accent as a winner.

Preview a palette with `?theme=blue`, `?theme=teal`, `?theme=forest`, or `?theme=violet`, or run `ShoesUnderTheme.set('teal')` in the browser console. `ShoesUnderTheme.reset()` restores Coral. `public/theme.js` applies the choice before CSS loads and updates the browser chrome and favicon. To add a palette, add its name to `theme.js`, its override block to `theme.css`, and a choice to both HTML entry files.
