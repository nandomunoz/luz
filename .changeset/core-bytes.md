---
"@luz-ds/core": patch
"@luz-ds/check": patch
---

`luz.min.css` and `luz.conditional.min.css` are about 120 bytes smaller gzipped, with no visible change: the build removes the white space esbuild leaves and CSS does not need (after the colon of a custom property and after a comma in its value, around `*` and `/` in a value, before the condition of `@supports` and `@container`); core's sources write one spelling for one thing (logical size and offset properties, `border: 0`, `flex: none`); and the dropdown's anchor positioning condition no longer tests the popover API, which every browser with anchor positioning has.
