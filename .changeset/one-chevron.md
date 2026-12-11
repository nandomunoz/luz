---
"@luz-ds/tokens": minor
"@luz-ds/core": minor
"@luz-ds/catalog": minor
"@luz-ds/check": patch
---

One chevron for every control that opens something. `@luz-ds/tokens` has a new primitive, `--luz-icon-chevron`: an SVG in a `data:` URL that a component uses as a mask and paints with the text colour, so one value serves the three modes.

- Core: the button of `.luz-dropdown` shows the chevron after its label, turned over and on the pressed surface while the list is open. `.luz-accordion` draws it after the summary's text (to the end of the line when closed, down when open) and no longer needs the two SVGs in the markup: the old `.luz-accordion__end` and `.luz-accordion__down` are hidden, so existing pages show one chevron; remove them when you can. `.luz-select`, where the browser has `appearance: base-select`, uses it as its picker icon, turned over while open. The triangle of a bare `select` is one shape now, with no notch in the middle.
- Catalog: `<luz-submenu>` draws the same chevron instead of two turned borders, and `<luz-lang-switch>` shows it after the language's name.
- Floating lists of choices are built the same way: the dropdown, the picker of `.luz-select`, the box of `<luz-submenu>` and the list of `<luz-lang-switch>` open a small step from their control, with the same padding, a divider edge, the medium radius and the medium shadow, and rows with the small radius and the hover surface.
- The tooltip paints over a sticky sidebar or bar next to its control (`z-index: var(--luz-z-toast)`), and, where the browser has anchor positioning, stays inside the window when its control is near an edge (`justify-self: anchor-center` instead of a translate).

`@luz-ds/check` ships the refreshed manifests of tokens and core.

Core and catalog 0.7 need `@luz-ds/tokens` 0.7: the three share one version and are published together, but with an earlier tokens the chevron is a filled square (`--luz-icon-chevron` is not defined). Install the three at the same version.

The chevron of the language switch shows from a window of 400 px; below it the button keeps its old look, so a header with a brand, the name and a login link stays on one row on a phone.

A site whose Content-Security-Policy has an `img-src` without `data:` gets no chevron: add `data:` to `img-src`.
