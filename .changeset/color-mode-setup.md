---
"@luz-ds/core": minor
"@luz-ds/catalog": minor
"@luz-ds/check": patch
---

The color mode is easier to set up. `default-mode` ("light", "dark" or "high-contrast") on `<luz-theme-mode>`, and `data-default-mode` on the boot script, set the mode while the visitor has chosen nothing; a system that asks for more contrast still gets it, and Auto is then stored as `auto`. `storage-key` and `data-storage-key` (on catalog's `theme-time-boot.js` too) name the storage key. The Auto radio may be left out: the button shows the mode in use and the page follows the system until the visitor chooses. With none of these, the page works as before.

The boot scripts can be pasted into a script tag as they are published, and `@luz-ds/core/theme-boot.min.js` and `@luz-ds/catalog/theme-time-boot.min.js` are exported. With the boot script on the page, the radios no longer flash and nothing moves before the button arrives.

`luz-theme-mode` is `display: contents` with and without its button: if you gave the tag a margin or a size of its own, set its `display` too.

`luz.min.css` goes 20 B over its ceiling, which warns: the rules that hold the place of the button have to be there before any script.
