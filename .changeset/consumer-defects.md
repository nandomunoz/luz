---
"@luz-ds/tokens": minor
"@luz-ds/core": minor
"@luz-ds/catalog": minor
"@luz-ds/check": patch
---

**Breaking:** three things look different, each a defect a project found.

- The label of a `.luz-btn` wraps when its container is narrower, centred, instead of leaving the screen of a phone. A button beside a text keeps its label on one line. To keep any label on one line, set `white-space: nowrap` on it in your own CSS.
- `.luz-hero__title` has a display size, `clamp(var(--luz-text-3xl), calc(var(--luz-text-2xl) + 3vw), calc(var(--luz-text-4xl) * 1.6))`: about 41 px at 320 px wide, 69 px at 1280 and 78 px at most (it was 31, 39 and 49 px). To keep the old size, set `font-size: var(--luz-text-4xl)` on it in your own CSS.
- `aria-current="page"` alone paints the current `.luz-sidebar__link`; `.is-active` still works. If you marked a link with `aria-current="page"` and styled it yourself, set its `background` too.

Also:

- New token `--luz-font-ui`, the typeface of the controls: buttons, fields and their labels, selects, tabs, pagination, the dropdown and the breadcrumb in core; the choice, the search, the tab bar, the language switch, the submenu, the navbar, the sidebar and the series picker of the chart in catalog. It is `--luz-font-sans` by default, so nothing changes until a theme sets it.
- In a page in Arabic, a typeface that a theme sets on the root (`--luz-font-body`, `--luz-font-heading`) now reaches the whole page. The switch to the sans is made once, where Arabic starts, and no longer again on every element.
- New token `--luz-sidebar-logo-text`, the text on `--luz-sidebar-logo-bg`: it is the colour of the text of the current link unless a theme sets it. In oslo it is white, because the letter of the logo was too dark on its blue and its red. `luz-tokens check-contrast` measures the pair.
- `luz-check` no longer warns about `role="link"` with `aria-disabled="true"` and no `href` on a `<div>` or a `<span>`, a link that is disabled for now.

`luz.min.css` is a few bytes over its target of 11.50 kB: the wrapping of a button is what every page needs, so it belongs in core.
