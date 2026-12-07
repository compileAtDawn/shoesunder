# Using DESIGN.md for ShoesUnder

Use a reference when there is a specific design decision to make. For example, how should a shopper scanning a two-column grid distinguish a coupon from a price below Amazon’s reference price?

## Find the reference

The local collection is at `C:\Source\awesome-design-md`. Each `design-md/<name>/DESIGN.md` is a readable design analysis. Open it directly alongside ShoesUnder. On another machine, use the upstream collection or clone it alongside the project. There is no build step for these files. [Collection and usage](https://github.com/VoltAgent/awesome-design-md/tree/7bbe41f49bf73c902d5825b4374976c3be3f3f62)

For shoe cards, start with `design-md/nike/DESIGN.md`. Read **Layout**, **Components**, and **Responsive Behavior**. Its product photography, tight spacing between related details, and use of color for price information are relevant to a deal catalog. ShoesUnder supplies its own type, palette, wording, and assets. [Nike design analysis at the reviewed revision](https://github.com/VoltAgent/awesome-design-md/blob/7bbe41f49bf73c902d5825b4374976c3be3f3f62/design-md/nike/DESIGN.md#layout)

## Apply one idea

1. Choose a route, viewport and shopping task. A useful starting point is comparing two offers on `/50` at 320px.
2. Compare the relevant reference section with the current screen. Identify the specific change you expect to help, such as grouping the current price and reference price beneath the same photo.
3. Map the change to the existing component and design tokens. Record a reusable project decision in [the 21st design context](../.21st/design.json). Its [readable summary](../.21st/DESIGN.md) is useful for orientation.
4. Preview with real catalog data. Compare a reference-price deal, a coupon-only offer and a long product name. Follow a card to the product page and back with the filters intact.

| Change | Implementation |
| --- | --- |
| Card markup, price labels, filter controls, search state | [app.js](../public/app.js) |
| Spacing, responsive layout, typography, focus | [styles.css](../public/styles.css) |
| Surface, text, border and accent colors | [theme.css](../public/theme.css) |
| Page and card entrances | [page-motion.js](../public/page-motion.js) |
| Mobile drawer and scrolling filter row | [navigation.js](../public/navigation.js) |
| First-visit note and signup preview | [index.html](../public/index.html), [Today’s Picks entry](../public/today/index.html), [shortlist.js](../public/shortlist.js) |

### Example brief for the next designer or agent

> Review the mobile cards on /50 using the Layout and Components sections of the Nike DESIGN.md. Put the current price and its comparison close enough to read together. Keep the coupon wording accurate, use ShoesUnder’s existing CSS variables, and show the result at 320px and 390px with a long shoe name.

## Verify the result

Run `npm test` and `npm run build`. Open the affected route in a browser. At 320px, check that the search icon, selected price sort, Discount and Coupons fit beside Today’s Picks. Open a dropdown and scroll, then close it and reverse direction. Test keyboard focus from **Skip to deals** through a product link. Repeat animated interactions with reduced motion enabled and check the desktop layout at 1024px.

For a review of the result, use the installed [web design guidelines](../.agents/skills/web-design-guidelines/SKILL.md) for interaction and accessibility, and the [writing guidelines](../.agents/skills/writing-guidelines/SKILL.md) for shopper-facing copy.
