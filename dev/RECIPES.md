# LUZ recipes: components, tokens and bare elements

Moved out of [AGENTS.md](../AGENTS.md) so the file every session loads stays short. The same rules, unchanged. Languages and translations are in [LANGUAGES.md](./LANGUAGES.md).

## Adding a new component

1. **Check first:** is there a native HTML element or browser API that solves this? (`dialog`, `details`, `popover`, `<input type="...">`, CSS `:has()`, etc.). If so, use it as the base.
2. **Test first:** write `tests/<name>.spec.js` (what it renders, the keyboard, the no-JS state, axe) and, for logic or values, `tests/<name>.test.js`, from a fixture in `tests/fixtures/` or the docs page's demo. Run it, see it fail for the missing behaviour, and commit it (`test: …`).
3. Create `packages/core/src/components/<name>.css` (use the standard header of the sibling files) and add its `@import` to `packages/core/src/components/index.css` in cascade order
4. Run `pnpm core:build` — regenerates `dist/luz.css` AND `dist/components/<name>.css` (see [DIST-RULES.md](./DIST-RULES.md)), then `node scripts/check-pack.js --update`
5. Give it a page: `apps/docs/pages/components/<slug>.html` with front matter (`title`, a one-line `description` — the summary under the h1 —, `area: components`, `group` of the gallery, `files: components/<name>.css`, `module` if it has JS, `needs`: what it is for in plain words, with the names other systems use, each with its class or tag (the one source of Find a piece and of "By need" in `llms.txt` and the skill), `toc: h2,h3`), then a `<div class="docs-component" id="c-<name>">` holding, in this order (PRINCIPLES.md red line 18 and SR-5; `.claude/plans/docs-redesign/ia.md` §6):
   - `<h2 id="example">Example</h2>` and the live demo in `<div class="docs-example" data-docs-specimen>`;
   - `<h2 id="known-issues">Known issues</h2>`, always, with "None known." when empty;
   - the tab row `<nav class="luz-tabs docs-view-tabs" aria-label="<Title> documentation">` with `<a class="luz-tab" href="#code-panel" data-docs-view="code">Code</a>` then the same for `design`;
   - `<div class="luz-tabpanel docs-view" id="code-panel">`: `<h2 class="docs-view__title" id="code">Code</h2>`, then the `h3` sections `#markup` Copy the markup, `#variants` Variants and options, `#how` How it works, `#no-js` Without JavaScript, `#keyboard` Keyboard and ARIA, and last `<p class="docs-view__xref">` linking to `#contrast`;
   - `<div class="luz-tabpanel docs-view" id="design-panel">`: `<h2 class="docs-view__title" id="design">Design</h2>`, then `#when` When to use, `#when-not` When not to use, `#do-dont` Do and don't, `#content` Writing the content, `#contrast` Contrast and focus, `#tokens` Tokens it uses, and last a `docs-view__xref` line linking to `#keyboard`.

   Copy `components/button.html` as a model. Write *Copy the markup* with the `docs-snippet` block (a label bar, a copy button with `data-copy-from` pointing at the `<code>` id, then the `pre.luz-code-block`) and *Variants and options* as a `luz-table`. *Do and don't* is a `div.docs-dodont` with two `figure`s, `docs-dodont__item--do` then `--dont`, each starting with `<figcaption><strong class="docs-dodont__verdict">Do</strong>` (or `Don't`) and a reason; the example is real LUZ markup in `<div class="docs-dodont__stage" inert aria-hidden="true">` (no `id` it does not need), or a `pre.luz-code-block` when the mistake would itself be a barrier (a11y.md TAB-20): never a live contrast or semantics failure. *Contrast and focus* is a `luz-table.docs-contrast` (Part, colour on background as `<code>--luz-…</code> on <code>--luz-…</code>` with ` over ` for a translucent layer, Light, Dark, High contrast, Needs) and a list that starts with `<strong>Focus:</strong>`; *Tokens it uses* is a `dl.docs-uses` of the tokens the component's CSS reads, grouped under links to their token pages. Never type a ratio, a value or a token list: compute them with `tests/helpers/design-tokens.js` (`contrast`, `formatRatio`, `tokensUsedBy`, `familyOf`); `tests/docs-design.test.js` recomputes every one and fails on drift. Without JavaScript both panels show, stacked, under their visible `h2`; with it, core `tabs.js` shows one and `apps/docs/view.js` remembers the reader's last tab. The sidebar, the gallery, "On this page", Previous / Next and the A–Z index pick the page up. `tests/docs-site.test.js` checks the structure of every component and pattern page, and `tests/docs.spec.js` finds the new page from the CSS file name. State the no-JS behavior and any known issue in the accessibility statement (`pages/accessibility.html`). A page of a catalog component (`pages/catalog/<block>.html`, with `fits-kinds` and `fits` in its front matter, "Fits best" on the page) has the same structure.
6. If the styles are docs-only (grids, prop tables), put them in `apps/docs/reference.css`

**Vanilla checklist before delivering any JS:**

- [ ] Zero runtime dependencies added (`package.json` unchanged)
- [ ] No `import` of external libraries in any `.js` file
- [ ] Interactivity uses native APIs wherever possible
- [ ] Component works without a bundler (plain HTML + CSS + JS)

## Adding a new semantic token

1. **Test first:** add the pair it must meet to `scripts/check-contrast.js` (or the assertion of the component that reads it) and see it fail.
2. Add it to `packages/tokens/src/semantic.css` in all three theme blocks (`:root, [data-theme="light"]`, `[data-theme="dark"]`, `[data-theme="high-contrast"]`)
3. If it references a new primitive, also add that to `tokens.json`
4. Run `pnpm tokens:build`
5. Document it on the Tokens pages of the docs site (`apps/docs/pages/tokens/`; the semantic colours are on `tokens/color.html`)

## Adding a new primitive color

1. **Test first:** the semantic token or the contrast pair that will use it (a primitive alone is never read by a component, red line 10).
2. Add it to `tokens.json` under `color.{family}.{scale}`
3. Run `pnpm tokens:build` — adds `--luz-{family}-{scale}` to Layer 1
4. Reference from semantic tokens in Layer 2 if needed in any theme

## Modifying a type or space scale

The scales are computed from three knobs in `tokens.json`: `--luz-type-base`, `--luz-type-ratio` and `--luz-space-unit`. A step carries its chain in `from` (and, for type, `fromRounded`, the `round()` form emitted inside `@supports`); `value` is the resolved default. A component reads the steps (`--luz-text-*`, `--luz-space-*`), never a knob.

1. **Test first:** the golden list in `tests/helpers/scale-golden.js` and `tests/type-space-scale.test.js`; a deliberate change to a default edits the golden and carries a changeset.
2. Edit `tokens.json` (`from`, `fromRounded`, `value` together), then run `pnpm tokens:build`.
3. Update the typed values on `tokens/typography.html`, `tokens/spacing.html` and the presets table of `get-started/make-it-yours.html`: `tests/docs-tokens-scale.test.js` and `tests/make-it-yours.test.js` recompute them with `evalLength` and fail on drift.

## Modifying a breakpoint or motion token

**Test first:** the spec of what the change must do (a layout at the new width, a duration under reduced motion). Then edit the `breakpoint`, `duration` or `easing` group of `packages/tokens/tokens.json` (the reduced-motion block is written from `duration`), run `pnpm tokens:build`, and update `tokens/layout.html` or `tokens/motion.html`.

## Adding a style for a bare HTML element

1. **Test first:** update the element's `styledBy` in `tests/fixtures/html-elements.json` and run `pnpm test:ui`: it fails until the rule exists.
2. Put the rule in the file of its MDN category under `packages/core/src/elements/` (`document`, `sections`, `text`, `inline`, `media`, `forms`, `interactive`, `tables`).
3. Wrap the whole selector in `:where()` (specificity 0), so any `.luz-*` class or the consumer's own rule wins. A pseudo-element goes outside: `:where(dialog)::backdrop`. There is no exception (red line 11): stylelint's `luz/no-bare-element` rule fails on any bare type selector in `packages/`.
4. Elements that also have a component (`table`, `input`, `select`, `button`, `details`, `dialog`, `meter`, `progress`, `pre`, `textarea`) are styled here too, with no class, as close to the component as the element allows; the class adds what needs markup or a role, never undoes the element. A rule shared with a class (`:where(select:not(…), .luz-select)`) is copied by the build into the file of that component, which works with no `base.css`: name a new one in `SHARED` of `scripts/css-pieces.js`. Structure tags (`div`, `span`, `section`, `article`, `aside`, `header`, `footer`, `main`, `search`, `form`, `nav`, `hgroup`, `col`, `colgroup`) get no rule. The reset and the elements are also in `luz.conditional.css`, scoped by `scripts/css-scope.js`: keep every selector inside `:where()` (`html` and `body` are mapped; a rule that is neither a `:where()` group, `*` nor a vendor pseudo-element is prefixed with `[data-luz] `), and write no nested rule.
5. Update the element's card on the page of its category, `apps/docs/pages/html/<category>.html` (the A–Z table is on `html/index.html`), then run `pnpm core:build` and `pnpm test:ui`.
