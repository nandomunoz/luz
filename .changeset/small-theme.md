---
"@luz-ds/tokens": minor
"@luz-ds/core": minor
"@luz-ds/check": patch
"@luz-ds/ai": patch
---

A theme starts from eight values. `@luz-ds/core/themes/_template-small.css` is a new template: the page, the surface, two texts, the divider, your colour as a link and as a button, and the text on it, each with its light and its dark side (`light-dark()`). The other tokens derive from them with `color-mix()`; status, code and chart colours are LUZ's own. `_template.css`, with every token in three blocks, stays as it was.

**High contrast for every theme.** LUZ's high-contrast values now also answer to `data-mode="high-contrast"`, so a theme that does not write that mode gets LUZ's, where it used to stay light. A theme that writes it, such as oslo or one made from `_template.css`, looks the same. If yours sets only some tokens under `[data-theme="…"]`, those still win in high contrast: add `:not([data-mode="high-contrast"])` to the selector to leave the mode to LUZ.

`luz-tokens check-contrast`:

- measures `color-mix()` in `srgb` and `oklab`, `light-dark()`, `var()` inside them and your own properties, and reads `:not([data-mode="…"])`;
- names the token to change in each pair that fails, and says when the value is LUZ's own because the theme left it;
- warns about a colour under a `--luz-*` name LUZ does not have, with the closest one (`unknown` in `--json`);
- counts the pairs that fail (it said "undefined").

`luz-check` measures the same, and says when a page names a theme that no file it read sets, so its contrast was not measured. The `luz-theme` skill starts from the small template.
