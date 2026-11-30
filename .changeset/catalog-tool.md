---
"@luz-ds/catalog": minor
"@luz-ds/check": patch
---

A new pattern, `components/tool.css` (`.luz-tool`, with `__settings` and `__result`): the page of a tool, such as a generator, a converter or a calculator, and the hero of a landing page that is one. The settings and the result sit side by side when both fit, the settings about 18rem and the result taking what is left; below about 40rem of room the result goes under the settings, in the order of the markup. It has no media query, so it answers to the room it has, and a wide table scrolls inside its `.luz-table-wrap` instead of widening the page. Its page is /docs/catalog/tool/, and it fits the app and landing kinds of site, whose starters link it. `luz-check` knows its classes.
