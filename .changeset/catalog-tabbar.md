---
"@luz-ds/catalog": minor
"@luz-ds/check": patch
---

A new component, `components/tabbar.css` (`.luz-tabbar`): the main sections of a site, three to five, as a bar at the bottom of a small screen, with no script. It is a `<nav>` of links, each with an icon over its visible label; the current one (`aria-current="page"`) is heavier and has a brand edge, and `Highlight` in forced colors, so it does not rest on colour alone. It shows at 768px and below, where the navbar folds into a panel, and is hidden above that. In a window at least 30rem high it is `position: sticky` to the bottom edge (the last child of the page, so it never covers the end of it and the page needs no padding), under the header and every overlay; in a shorter window, such as a phone on its side or 400% zoom, it stays in the flow. The links are 44px high at least, the labels wrap and hyphenate, the space under them follows `env(safe-area-inset-bottom)`, and it is hidden on paper. It replaces a copy of the navbar's links built with a script. Its page is /docs/catalog/tabbar/, in English and Spanish, and it fits the app kind of site. `luz-check` knows its classes.
