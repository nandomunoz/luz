---
"@luz-ds/ai": minor
"@luz-ds/check": patch
---

`/luz` offers the look when a site starts: Vejer, the default, or oslo in its two tones, azul or granate. `luz-ai new` (and `site new` and `magic`) take `--theme oslo` and `--tone azul|granate`: the starter page gets `data-theme` and `data-tone` on `<html>` and, after the tokens, the stylesheet of the theme and the small script of `@luz-ds/core` that writes the mode before the first paint. The skill has a new reference, `references/themes.md`, and `facts` lists the looks. `luz-check` no longer reads a theme file of tokens (`themes/oslo.min.css`) as tokens, so it neither counts it as the tokens nor warns `load/order` when it is linked after core.
