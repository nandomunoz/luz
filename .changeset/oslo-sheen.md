---
"@luz-ds/tokens": minor
"@luz-ds/core": minor
"@luz-ds/catalog": minor
"@luz-ds/check": patch
---

oslo: a soft sheen over its flat colours. The primary button (with its class or bare) and the sidebar now draw a gradient over their fill when a theme sets `--luz-sheen` or `--luz-sidebar-sheen`; oslo sets them in light and dark (azul drifts to indigo, granate to plum) and to `none` in high contrast. The hue only drifts and darkens, so the text on the fill keeps its contrast. Hover and active change the colour under the sheen. Vejer names neither token, so a page with no theme is unchanged. The bare select's background is now one shorthand, the same result in fewer bytes, which pays for the new hook in core. `luz-check` ships the new snapshot of the packages.
