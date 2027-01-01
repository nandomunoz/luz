---
"@luz-ds/core": minor
"@luz-ds/catalog": patch
"@luz-ds/ai": patch
"@luz-ds/check": patch
---

**Breaking:** two styles of the bare elements are gone, because a page with a design of its own had to undo them.

- A bare `figure` has no background, padding or rounded corners. It keeps the space above and below. To get the frame back, write it in your own CSS: `figure { padding: var(--luz-space-sm); background: var(--luz-surface); border-radius: var(--luz-radius-md); }`. Or use the class `.luz-figure`, which has a frame with a line in the brand color.
- A heading with no class has the text color of its section. On a page that sets nothing it is the same color as before. It changes inside an element with a text color of its own, and inside one with its own `data-theme` that does not set `color`: set `color: var(--luz-text-primary)` there, as its paragraphs already needed. To get the old color back everywhere: `h1, h2, h3, h4, h5, h6 { color: var(--luz-text-primary); }`.

Also:

- Each file of `@luz-ds/core/components/` works after the tokens alone, with no `base.css`, and styles no bare element: it carries the settings, the box and the shared rules its component needs. A page that already loads `base.css` or `luz.css` looks the same.
- `luz.conditional.css` gives the elements with a `luz-` class their box outside `[data-luz]` too: border-box, with no margin or padding from the browser.
- The button, with the class or bare, reads `--luz-btn-radius`, `--luz-btn-weight`, `--luz-btn-shadow`, `--luz-btn-shadow-active` and `--luz-btn-press` (how far it sinks when pressed; never with reduced motion or in forced colors). With none set it looks as before.
- The docs have a page for it, "Use LUZ with your own design", with three levels: tokens only, tokens and the pieces you pick, and everything. The `/luz` skill uses the same three.

`luz.min.css` is about 0.13 kB over its target of 11.50 kB: the button is in every page, and its properties replace the CSS each project wrote to undo it.
