# ShoesUnder handoff

## Current status

The site now lists observed shoe offers only. The source has 927 unique Amazon ASIN records, with 587 offer records and 533 image-backed offers shown in listings. Search terms include shoe, crocs, boot, boots, sneaker, and sneakers. Cards show percentage off when Amazon provided a higher `List` reference price; coupons and limited time labels are shown without a calculated percentage when no comparable reference price was present. Product detail pages explain the offer basis. Prices and offers are dated observations, not live guarantees.

The working tree contains UI changes for compact budget navigation, styled filter menus, reduced text selection on clickable controls, and mobile menu behavior. Cards and details use locally saved ASIN-matched Amazon photos where available and a neutral fallback otherwise. Audience filters and metadata distinguish Men, Women, Kids, Unisex, and Not specified. Accessory listings such as shoe trees are excluded.

JEV was disabled and uninstalled at the user's request. Its router, skill, credentials, agent profiles, and global AGENTS.md were removed. A backup remains at `C:/Users/Ashwin/JEV-backup-20261205-203702`. Do not run JEV automatically.

## Verification completed

The earlier browser review covered the original pages. The new deal and audience changes have been checked with Node tests and the production build, but still need fresh visual review. 874 of 927 records have ASIN-matched local images; other cards use a neutral fallback. Browser-visible prices and offer terms should be reconfirmed on Amazon before purchase.

Use `C:/Source/ui-ux-designs` as the style reference. The user-provided side-by-side comparison screenshot is available in this conversation; its temporary local copy is `C:/Users/Ashwin/AppData/Local/Temp/codex-clipboard-Y1gDti.png`. It shows the desired compact listing density on the left and the ShoesUnder page on the right. The temporary path may not survive a restart.

The current UI edits are uncommitted. Check `git status` before changing files and preserve the existing work.
