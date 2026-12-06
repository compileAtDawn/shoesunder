# ShoesUnder UI handoff

## Current status

Catalog integration is complete. The site uses 351 unique Amazon ASIN records. Of these, 347 have observed prices dated **2026-12-05 UTC** and four have unknown prices. Product cards and details link to their Amazon product pages. The dated prices are observations, not live prices or guarantees of availability. No deals or coupons have been verified; the deals view must remain an honest empty state until there is evidence for offers.

## Remaining UI work

Use `C:/Source/ui-ux-designs` as the style reference during future implementation. Inspect that repository when doing the UI work. Use the user-provided comparison screenshot as the layout reference for compact budget navigation and the number of product cards visible at once.

1. **Product images:** Replace neutral product image placeholders with appropriate product images for catalog cards and details. Verify that each image matches its linked product, loads at card and detail sizes, and has useful alt text. Keep a neutral fallback for records without a usable image; do not imply an unverified image is the exact product.
2. **Dropdown styling:** Style the existing navigation, filter, and sort dropdowns to match the design reference. Verify that menus have consistent spacing, typography, colors, and hover/focus states, and that they remain readable and usable with mouse, keyboard, and touch at desktop and mobile widths.
3. **Clickable controls:** Prevent the text insertion cursor and accidental text selection when users click or drag across non-editable buttons, tabs, and other clickable controls. Verify this with mouse interaction across the controls; real text inputs and other editable fields must still show a text cursor and allow text selection, while all controls retain visible keyboard focus and keyboard activation.
4. **Compact budget layout:** Use the supplied comparison screenshot to tighten the budget navigation and surrounding spacing so multiple product cards remain visible without excessive vertical scrolling. Verify the layout at desktop and mobile widths while keeping budget labels readable, controls easy to tap, and cards free of overlap or clipping.
5. **Raised buttons:** Style primary and relevant secondary buttons with the raised, shadowed treatment from the design reference. Verify normal, hover, focus, pressed, and disabled states, with legible text and visible focus indication.

## Acceptance

Review the five tasks in a browser at desktop and mobile widths, including keyboard navigation. Keep the completed catalog counts, unknown-price handling, dated price wording, Amazon links, and empty deals state intact while making the UI changes. This handoff is documentation for future work; it does not implement those changes.
