---
"@luz-ds/tokens": minor
"@luz-ds/core": minor
"@luz-ds/catalog": minor
"@luz-ds/check": patch
---

TypeScript types for everything the packages export, written by the build from the sources: the functions of every module, the `<luz-*>` elements by their tag (`document.querySelector("luz-theme-mode")` has `choice`, `mode` and `refresh()`), their events, and the CSS imports, which compile with `noUncheckedSideEffectImports`. If your project declares `@luz-ds/*` modules by hand, delete those declarations.

New names that end in `.css` for the main stylesheets: `@luz-ds/tokens/luz-tokens.css`, `@luz-ds/tokens/luz-tokens.min.css`, `@luz-ds/core/luz.css` and `@luz-ds/core/luz.min.css`. The old ones (`/css` and `/css/min`) stay.

In `package.json`, the exports of the stylesheets are now an object with `types` and `default`, not a string: only a tool that reads the `exports` field by itself sees the difference. `custom-elements.json` names the type of the detail of each event.
