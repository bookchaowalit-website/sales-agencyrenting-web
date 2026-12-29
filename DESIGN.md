# Agency Renting — design

## Identity (2026-12-11): a neighbourhood map

**In one line:** a rentals desk drawn like a neighbourhood map: teal water, coral map pins, a faint street map behind the page.

- **Fonts:** Nunito (rounded Latin, 400–800) with Noto Sans Thai Looped (rounded Thai loops), the site's own copies
  (`public/fonts`, `app/fonts.css`, `app/fonts.ts`). Headings 800, body 400.
- **Palette** (tokens in `app/globals.css` override the Reader shell; `app/reader-shell.css` stays byte-identical):

| Role | Light | Dark | Contrast light / dark |
|---|---|---|---|
| page `--rs-bg` (sea mist / deep water) | #eef6f4 | #0a2224 | — |
| surface (cards, panels) | #ffffff | #113335 | — |
| text `--rs-fg` | #12302f | #e6f3f1 | 12.8 / 14.6 on page, 14.1 / 11.9 on surface |
| muted `--rs-muted` | #46625f | #9fc0bc | 6.0 / 8.5 on page, 6.6 / 6.9 on surface |
| links, water `--rs-accent` | #0b6b6b | #5fd3c6 | 5.7 / 9.2 on page, 6.3 / 7.5 on surface |
| coral pin `--ar-pin` (prices, button) | #b83a26 | #ff8a70 | 5.7 / 5.9 on surface |
| button text on coral | #ffffff | #1c0c08 | 5.7 / 8.3 |
| tag text on tag | #0d5554 on #dcefec | #c9e9e4 on #1d4a4b | 7.2 / 7.6 |
| selected chip (page colour on water) | #eef6f4 on #0b6b6b | #0a2224 on #5fd3c6 | 5.7 / 9.2 |
| control edges `--rs-field-line` | #5f807c | #5f8d89 | 3.9 / 4.5 on page, 3.7 / 3.3 on the street lines (UI needs 3:1) |

- **Signature:** a coral map-pin badge on every listing photo, a pin before each place line and in the brand, a page head
  drawn as a map panel with a round street-map inset and two pins, and a faint street map (white streets, a pale river)
  tiled behind every page. Cards are map tiles: a 2px edge and a solid 5px bottom edge, no soft shadow. Chips sit on
  solid surface so their text never crosses a street line.
- Kept: routes, text, data, behaviour and the Reader shell markup; 3px focus rings, 44px targets, reduced motion and
  forced colors come from the shell.

## Earlier notes

Since 2026-11-19 every page uses the shared **Reader shell** (`app/reader-shell.css`,
`components/reader-shell.tsx`, rules in `READER.md`), replacing the dark amber home page and the
mismatched shadcn inner pages with one look: Geist plus self-hosted Noto Sans Thai, the `--rs-*`
light/dark tokens, one top bar (with the language switch and the hub link) and one footer.

- Home: page head with two actions, then the featured sample listings as cards in a grid.
- Listings: GET search, rent/sale chips and area chips; each count follows the other filters; a count line;
  cards in a full-width grid (the whole card is the link, with a "View listing →" cue); a translated empty state
  with Clear filters.
- Top bar on phones (up to 640px): one row, brand and a Menu button; the links open below it (Escape closes).
- Listing: back link, type and rent/sale tags, facts in the meta line, photo, description, features,
  nearby places, a sample-data note and previous/next.
- Guides, About, Contact: honest text; no team, office, phone, inbox or invented figures.
- Floor: text ≥ 12px, targets ≥ 44px, 4.5:1 text in light and dark, forced colors, Thai line height 1.8.
