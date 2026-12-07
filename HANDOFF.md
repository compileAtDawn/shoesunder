# ShoesUnder handoff

ShoesUnder helps shoppers find discounted shoes by size and budget and open the matching Amazon listing. An offer needs an observed price and either a higher Amazon reference price or an explicit percentage coupon. The grid shows offers with an ASIN-matched photo. Check the selected size, availability and current terms on Amazon.

## Working on the interface

For design work, start with the [DESIGN.md handoff](docs/design-handoff.md). It explains how to use the local reference collection, translate a reference into ShoesUnder styles, and check the result on a phone.

The storefront uses vanilla JavaScript and CSS. Edit shared entry markup in both [the catalog](public/index.html) and [Today’s Picks](public/today/index.html). The test suite checks that those files match. The server serves the storefront from `public/`; the logo and animation studies in `docs/` and `work/` are separate previews.

## Current behavior

- The homepage opens with the introduction and featured pair, followed by the full catalog with 50 deals per page. Budget buttons sit directly below “All deals.” On desktop, search sits between Today’s Picks and the six product filters, with sorting at the end of the row. “Any budget” clears only the price limit. Each card’s photo and name open its details, and its bottom link opens Amazon. `/deals` opens the catalog directly. Today’s Picks and product detail pages omit the budget controls. Use `/#weekly-shortlist` to inspect the price-check banner after dismissal.
- On mobile, the magnifier beside Price expands into a search field. Updating the query keeps keyboard focus and announces the new count. The sticky filter row hides on downward scroll and returns on upward scroll. An open dropdown keeps it visible.
- The mobile hamburger opens the navigation drawer. Catalog cards group each offer with its observed price beneath the shoe name. Coupon offers identify the displayed amount as the price before the coupon.
- The Offer type menu filters by observed coupon or reference-price savings. A shoe can appear in both views. Holding a tile photo shows its category and audience over the enlarged image. On touchscreens the page stays still until the holding finger lifts. A swipe started before the zoom scrolls normally.
- The footer and mobile drawer link to six information pages. Their copy lives in `scripts/information-pages.js` and the build writes each page as static HTML. The contact inbox is a test address. Update the affiliate disclosure if product links gain referral tags.
- The Go to top link fades near the top of the page and leaves the tab order. Reduced-motion browsing switches its visibility immediately.
- Weekly email delivery is pending. The public catalog hides the signup. The explicit preview accepts a sample address and logs a test event without saving the address. See the [signup handoff](README.md#weekly-shortlist-signup).

## Running and checking the site

Run `npm run dev` and open `http://localhost:3000`. Run `npm test` for catalog and route regressions and `npm run build` to validate the data and generate `dist/`. The last mobile browser pass checked the filter row at 320, 390 and 740 pixels, desktop at 1024 pixels, keyboard skip navigation, the live results count, and the preview signup. Repeat the affected browser checks after UI changes.

For data refreshes, static hosting and direct product URLs, see the [project README](README.md). JEV remains disabled.
