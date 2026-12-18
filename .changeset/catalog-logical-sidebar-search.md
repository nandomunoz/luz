---
"@luz-ds/catalog": patch
"@luz-ds/check": patch
---

The sidebar and the search bar name their sizes and block-axis edges in logical properties (`inline-size`, `block-size`, `min-inline-size`, `border-block-end`, `margin-block-start`, `scroll-margin-block-start`) instead of `width`, `height`, `border-top`, `border-bottom`, `margin-top` and `scroll-margin-top`. In a horizontal writing mode it looks the same; stylelint now fails on a physical one in packages (#271).
