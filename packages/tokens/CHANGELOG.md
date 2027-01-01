# @luz-ds/tokens

## 0.7.0

### Minor Changes

- e31a41c: **Breaking:** three things look different, each a defect a project found.
  
  - The label of a `.luz-btn` wraps when its container is narrower, centred, instead of leaving the screen of a phone. A button beside a text keeps its label on one line. To keep any label on one line, set `white-space: nowrap` on it in your own CSS.
  - `.luz-hero__title` has a display size, `clamp(var(--luz-text-3xl), calc(var(--luz-text-2xl) + 3vw), calc(var(--luz-text-4xl) * 1.6))`: about 41 px at 320 px wide, 69 px at 1280 and 78 px at most (it was 31, 39 and 49 px). To keep the old size, set `font-size: var(--luz-text-4xl)` on it in your own CSS.
  - `aria-current="page"` alone paints the current `.luz-sidebar__link`; `.is-active` still works. If you marked a link with `aria-current="page"` and styled it yourself, set its `background` too.
  
  Also:
  
  - New token `--luz-font-ui`, the typeface of the controls: buttons, fields and their labels, selects, tabs, pagination, the dropdown and the breadcrumb in core; the choice, the search, the tab bar, the language switch, the submenu, the navbar, the sidebar and the series picker of the chart in catalog. It is `--luz-font-sans` by default, so nothing changes until a theme sets it.
  - In a page in Arabic, a typeface that a theme sets on the root (`--luz-font-body`, `--luz-font-heading`) now reaches the whole page. The switch to the sans is made once, where Arabic starts, and no longer again on every element.
  - New token `--luz-sidebar-logo-text`, the text on `--luz-sidebar-logo-bg`: it is the colour of the text of the current link unless a theme sets it. In oslo it is white, because the letter of the logo was too dark on its blue and its red. `luz-tokens check-contrast` measures the pair.
  - `luz-check` no longer warns about `role="link"` with `aria-disabled="true"` and no `href` on a `<div>` or a `<span>`, a link that is disabled for now.
  
  `luz.min.css` is a few bytes over its target of 11.50 kB: the wrapping of a button is what every page needs, so it belongs in core.
- c2f5dff: One chevron for every control that opens something. `@luz-ds/tokens` has a new primitive, `--luz-icon-chevron`: an SVG in a `data:` URL that a component uses as a mask and paints with the text colour, so one value serves the three modes.
  
  - Core: the button of `.luz-dropdown` shows the chevron after its label, turned over and on the pressed surface while the list is open. `.luz-accordion` draws it after the summary's text (to the end of the line when closed, down when open) and no longer needs the two SVGs in the markup: the old `.luz-accordion__end` and `.luz-accordion__down` are hidden, so existing pages show one chevron; remove them when you can. `.luz-select`, where the browser has `appearance: base-select`, uses it as its picker icon, turned over while open. The triangle of a bare `select` is one shape now, with no notch in the middle.
  - Catalog: `<luz-submenu>` draws the same chevron instead of two turned borders, and `<luz-lang-switch>` shows it after the language's name.
  - Floating lists of choices are built the same way: the dropdown, the picker of `.luz-select`, the box of `<luz-submenu>` and the list of `<luz-lang-switch>` open a small step from their control, with the same padding, a divider edge, the medium radius and the medium shadow, and rows with the small radius and the hover surface.
  - The tooltip paints over a sticky sidebar or bar next to its control (`z-index: var(--luz-z-toast)`), and, where the browser has anchor positioning, stays inside the window when its control is near an edge (`justify-self: anchor-center` instead of a translate).
  
  `@luz-ds/check` ships the refreshed manifests of tokens and core.
  
  Core and catalog 0.7 need `@luz-ds/tokens` 0.7: the three share one version and are published together, but with an earlier tokens the chevron is a filled square (`--luz-icon-chevron` is not defined). Install the three at the same version.
  
  The chevron of the language switch shows from a window of 400 px; below it the button keeps its old look, so a header with a brand, the name and a login link stays on one row on a phone.
  
  A site whose Content-Security-Policy has an `img-src` without `data:` gets no chevron: add `data:` to `img-src`.
- 4453e18: oslo: a soft sheen over its flat colours. The primary button (with its class or bare) and the sidebar now draw a gradient over their fill when a theme sets `--luz-sheen` or `--luz-sidebar-sheen`; oslo sets them in light and dark (azul drifts to indigo, granate to plum) and to `none` in high contrast. The hue only drifts and darkens, so the text on the fill keeps its contrast. Hover and active change the colour under the sheen. Vejer names neither token, so a page with no theme is unchanged. The bare select's background is now one shorthand, the same result in fewer bytes, which pays for the new hook in core. `luz-check` ships the new snapshot of the packages.
- 6eab046: A theme starts from eight values. `@luz-ds/core/themes/_template-small.css` is a new template: the page, the surface, two texts, the divider, your colour as a link and as a button, and the text on it, each with its light and its dark side (`light-dark()`). The other tokens derive from them with `color-mix()`; status, code and chart colours are LUZ's own. `_template.css`, with every token in three blocks, stays as it was.
  
  **High contrast for every theme.** LUZ's high-contrast values now also answer to `data-mode="high-contrast"`, so a theme that does not write that mode gets LUZ's, where it used to stay light. A theme that writes it, such as oslo or one made from `_template.css`, looks the same. If yours sets only some tokens under `[data-theme="…"]`, those still win in high contrast: add `:not([data-mode="high-contrast"])` to the selector to leave the mode to LUZ.
  
  `luz-tokens check-contrast`:
  
  - measures `color-mix()` in `srgb` and `oklab`, `light-dark()`, `var()` inside them and your own properties, and reads `:not([data-mode="…"])`;
  - names the token to change in each pair that fails, and says when the value is LUZ's own because the theme left it;
  - warns about a colour under a `--luz-*` name LUZ does not have, with the closest one (`unknown` in `--json`);
  - counts the pairs that fail (it said "undefined").
  
  `luz-check` measures the same, and says when a page names a theme that no file it read sets, so its contrast was not measured. The `luz-theme` skill starts from the small template.
- 2cfb8ae: An opt-in theme, oslo, in `@luz-ds/tokens/themes/oslo.css` (+ `.min.css`, layer `luz.themes`; not part of `luz-tokens.css` or `luz.css`). Set `<html data-theme="oslo" data-tone="azul">` (azul is the default tone; `granate` is the other) with `data-mode` for light, dark and high contrast, or leave the mode to `<luz-theme-mode>`. It is a pale tinted page, white cards, a dark sidebar, one action colour, tinted soft shadows, the system rounded face (`ui-rounded`, no font loaded) and green, amber and red for status only; one high contrast for both tones, black on white with borders and the very dark shade of the tone for actions. `luz-tokens check-contrast` reads `data-tone` and measures it in two tones by three modes (WCAG AA 4.5:1 and 3:1). Vejer stays the default. Its pages are /docs/themes/ and /docs/themes/oslo/, in English and Spanish.
- d6ff1e8: TypeScript types for everything the packages export, written by the build from the sources: the functions of every module, the `<luz-*>` elements by their tag (`document.querySelector("luz-theme-mode")` has `choice`, `mode` and `refresh()`), their events, and the CSS imports, which compile with `noUncheckedSideEffectImports`. If your project declares `@luz-ds/*` modules by hand, delete those declarations.
  
  New names that end in `.css` for the main stylesheets: `@luz-ds/tokens/luz-tokens.css`, `@luz-ds/tokens/luz-tokens.min.css`, `@luz-ds/core/luz.css` and `@luz-ds/core/luz.min.css`. The old ones (`/css` and `/css/min`) stay.
  
  In `package.json`, the exports of the stylesheets are now an object with `types` and `default`, not a string: only a tool that reads the `exports` field by itself sees the difference. `custom-elements.json` names the type of the detail of each event.

### Patch Changes

- ddd523b: The block "For AI agents" of every README tells an agent to add the accessibility reviewer with `npx @luz-ds/ai@latest add luz-agent-accessibility --for claude` (`--dry-run` shows it first, and it never overwrites a file that exists), instead of a redirect into `.claude/agents/`, which overwrote a file that was already there without a word.
- 6832062: A new version of LUZ says what it asks of your project. The README of each package lists what broke, or changed to the eye, in every release and not only the last, and `luz-check` warns with `load/versions` when tokens, core and catalog are not at one version, which it reads offline from the CDN addresses of a page, `node_modules` or `package.json`. The page "Upgrade LUZ" in Get started has the steps. Nothing to change, unless you run `luz-check --strict` in a project with mixed versions: move the three packages to one version.
  
  The changelogs of 0.4.0 and 0.5.0 now mark two visible changes that shipped without a mark: a page that names no color mode can come out dark, and the light sidebar is no longer a dark panel.

## 0.6.1

### Patch Changes

- 4123c98: `luz-check` reads `<!-->` and `<!--->` as empty comments and ends a comment at `--!>` too, as a browser does, so the markup after them is no longer hidden from its rules; a string or a `url(` never closed in a stylesheet is read in one pass, not once from every quote. `luz-tokens check-contrast` writes the control characters of a stylesheet (ESC, BEL and the rest of C0 and C1) as `\u{hex}` instead of sending them to the terminal.

## 0.6.0

No changes in this release.

## 0.5.1

No changes in this release.

## 0.5.0

### Minor Changes

- f13387b: The sidebar is the colour of the page in light, in high contrast and in the morning and sunset moments: `--luz-sidebar-bg` is the page's own colour there, its links are read on it, and the current link is a filled one. Dark keeps its darker panel. A theme of your own that set the sidebar tokens for a dark panel in light keeps working; `packages/core/src/themes/_template.css` shows the new defaults.

  **Breaking:** in light and in high contrast `.luz-sidebar` is no longer a dark panel. To keep it dark, set the `--luz-sidebar-*` tokens in your own CSS, with the values they had in `@luz-ds/tokens` 0.4.1.

### Patch Changes

- ff6500a: The site is at luzds.com: the links of the READMEs and the documentation URL of each rule of `luz-check` point there, not to nandomunoz.github.io/luz/.
- 04acff8: The repository moved to github.com/nandomunoz/luz: the `repository`, `homepage` and `bugs` of every package, and the links of the READMEs, point there.

## 0.4.1

### Patch Changes

- 698bac8: The copyright line of the LICENSE each package ships now reads "Fernando Muñoz and LUZ contributors". The licence is still MIT and nothing else changes.

## 0.4.0

### Minor Changes

- b2e5b22: The default color mode now follows the system, with no script. A page that names no mode is dark when the system is dark, high contrast when the system asks for more contrast (`prefers-contrast: more` wins over dark), and light otherwise. Before, only the script looked at the system, so with no JavaScript, or before it ran, the page was always light.

  **Breaking:** a page that names no mode can come out dark, or in high contrast, where it was always light. To keep it light, write `<html data-theme="light">`.

  **Who sees a difference:** people whose system is dark or high contrast, on a page that names no mode.

  **To keep a page light:** `<html data-theme="light">`.

  **What still wins over the system:** `data-mode` or `data-theme` (set by your page, or by `<luz-theme-mode>` and `theme-boot.js` from the stored choice), and a checked light, dark or high contrast radio of `<luz-theme-mode>`. The Auto radio follows the system. A page that names a brand theme behaves as before.

  Date and time pickers and the open list of a select are dark in the same cases.

  `luz-check`: no change; version bump only.

- 4293d9a: **Breaking:** the Auto of `<luz-theme-time>` no longer follows the hour of the day: it follows the system, as core's `<luz-theme-mode>` does. The time of day is now a choice the reader makes: the slider of `variant="bar"`, a moment option (`show="moments"`) or `pin(hour)` set a moment, whose base goes to `data-mode` and `data-theme` and whose name goes to `data-moment`, and the page keeps it (an hour pinned is stored under `luz-light`) until a mode or Auto is chosen. With no hour chosen, `data-moment` is the `data-default` moment of the mode in use (the system's in Auto), so a page's rules for its dark moment still apply when the system is dark, and no moment option is checked.

  With no hour chosen, the radio checked in core's `<luz-theme-mode>` is the mode in use (Light or Dark, the system's), and the round button shows its icon and name; `<luz-theme-time>` does that and nothing is stored (core's choice is still Auto). Auto is checked, and the button says so, only while an hour or a moment is chosen. When the system is light, the button's first press goes to Dark, not to the Light already shown. The LUZ site's footer no longer has Auto checked in its markup, so without JavaScript no radio is checked and the page follows the system.

  **Who sees a difference:** a page that relied on Auto changing with the clock (dark from 20:30, say). **To keep that:** pin the moment at the visitor's hour yourself, with `pin(hour)`.

  `theme-time-boot.js` (the optional script for the head) follows the same rule: it applies an hour only when one is pinned under `luz-light`; otherwise it writes the default moment of the mode core's `theme-boot.js` wrote, and no longer reads the clock. The element no longer checks the clock every minute.

  New: `el.dayMoment`, the name of the moment at the hour the slider shows, whether the page shows it or not (the bar's label and sun or moon read it). `el.moment` is the moment the page shows. The `luz-theme-time:change` event is unchanged.

  The LUZ site follows this rule: its pages no longer name `data-theme="light"`, so Auto is the system's on the home and in the docs, with or without JavaScript.

  `luz-check`: no change; version bump only.

### Patch Changes

- 2fd84f0: Adds the data palette to the semantic tokens, in light, dark and high contrast: `--luz-chart-1` to `--luz-chart-6` (blue, teal, purple, berry, periwinkle, stone), `--luz-chart-track` (the empty part of a bar) and `--luz-chart-grid` (the grid). The series are 3:1 or more on every surface (4.5:1 in high contrast), 0.08 or more apart in OKLab, and 0.05 or more apart with protanopia or deuteranopia; none is red, green or yellow, so the status colours keep their meaning. `luz-tokens check-contrast` measures these pairs too, so a theme that sets its own surfaces now needs chart colours that suit them; the theme template (`themes/_template.css`) names the eight tokens.

## 0.3.0

### Minor Changes

- 94920c1: The patterns of a landing page, a blog, a web application and a documentation site are components of `@luz-ds/catalog` now, one stylesheet each. `@luz-ds/landing`, `@luz-ds/cms`, `@luz-ds/app` and `@luz-ds/docs` are not published any more, and the layers `luz.landing`, `luz.cms`, `luz.app` and `luz.docs` are gone. **Breaking:** if you use one of the four packages, follow the steps below.

  The look is the same. The name of each file is the name of its block, `<block>.css`, with no kind of site in it, and the classes and the elements are renamed in the same release (the table is in the notes on the names of catalog). The page of each pattern says which kinds of site it fits best.

  **1. Replace the package.**

  Remove the four packages from your `package.json`. Keep `@luz-ds/tokens`, `@luz-ds/core` and `@luz-ds/catalog`, and update them together: they share one version.

  **2. Link the files.**

  There is no `landing.css`, `cms.css`, `app.css` or `docs.css`, and no single file replaces one of them. Link the patterns your pages use, after core, in the order of the table: it is the order the stylesheet of each kind had them.

  | Old file                                    | New file                                                                          |
  | ------------------------------------------- | --------------------------------------------------------------------------------- |
  | `@luz-ds/landing/components/header.css`     | `@luz-ds/catalog/components/site-header.css`                                      |
  | `@luz-ds/landing/components/hero.css`       | `@luz-ds/catalog/components/hero.css`                                             |
  | `@luz-ds/landing/components/main.css`       | `@luz-ds/catalog/components/main.css`                                             |
  | `@luz-ds/landing/components/section.css`    | `@luz-ds/catalog/components/section.css`                                          |
  | `@luz-ds/landing/components/stat.css`       | `@luz-ds/catalog/components/stat.css`                                             |
  | `@luz-ds/landing/components/footer.css`     | `@luz-ds/catalog/components/site-footer.css`                                      |
  | `@luz-ds/landing/components/glow.css`       | `@luz-ds/catalog/components/glow.css`                                             |
  | `@luz-ds/cms/components/header.css`         | `@luz-ds/catalog/components/site-header.css`, and `masthead.css` for the masthead |
  | `@luz-ds/cms/components/page-header.css`    | `@luz-ds/catalog/components/page-header.css`                                      |
  | `@luz-ds/cms/components/article-header.css` | `@luz-ds/catalog/components/article-header.css`                                   |
  | `@luz-ds/cms/components/article.css`        | `@luz-ds/catalog/components/article.css`                                          |
  | `@luz-ds/cms/components/footer.css`         | `@luz-ds/catalog/components/site-footer.css`                                      |
  | `@luz-ds/app/components/header.css`         | `@luz-ds/catalog/components/app-bar.css`                                          |
  | `@luz-ds/app/components/dashboard.css`      | `@luz-ds/catalog/components/dashboard.css`                                        |
  | `@luz-ds/docs/components/shell.css`         | `@luz-ds/catalog/components/docs-layout.css`                                      |
  | `@luz-ds/docs/components/page-head.css`     | `@luz-ds/catalog/components/doc-header.css`                                       |
  | `@luz-ds/docs/components/rail.css`          | `@luz-ds/catalog/components/page-rail.css`                                        |
  | `@luz-ds/docs/components/example.css`       | `@luz-ds/catalog/components/example.css`                                          |
  | `@luz-ds/docs/components/dodont.css`        | `@luz-ds/catalog/components/do-dont.css`                                          |
  | `@luz-ds/docs/components/pager.css`         | `@luz-ds/catalog/components/pager.css`                                            |
  | `@luz-ds/docs/components/page-foot.css`     | `@luz-ds/catalog/components/page-footer.css`                                      |

  Link `hero.css` with `section.css`: the head of a section shares its rules with the hero. The table of contents of a blog is in `article.css`.

  On a CDN, a file is `https://cdn.jsdelivr.net/npm/@luz-ds/catalog@<version>/dist/components/<block>.min.css`. Add the `integrity` hash of the published file, as for any other file.

  ```html
  <link
    rel="stylesheet"
    href="https://cdn.jsdelivr.net/npm/@luz-ds/catalog@<version>/dist/components/site-header.min.css"
  />
  <link
    rel="stylesheet"
    href="https://cdn.jsdelivr.net/npm/@luz-ds/catalog@<version>/dist/components/hero.min.css"
  />
  ```

  ```js
  import "@luz-ds/catalog/components/site-header.css";
  import "@luz-ds/catalog/components/hero.css";
  ```

  **3. Drop the old layers.**

  The patterns are in `luz.catalog`, with the other catalog components. The order of the layers is now `luz.tokens`, `luz.themes`, `luz.settings`, `luz.generic`, `luz.elements`, `luz.objects`, `luz.components`, `luz.utilities`, `luz.catalog`, `luz.print`, and core and tokens repeat that statement in every file. **Breaking:** if your own `@layer` statement names `luz.landing`, `luz.cms`, `luz.app` or `luz.docs`, remove the name.

  A pattern used to win over the catalog components by the order of the layers. In one layer, the order of the links decides, so link the pattern files after core and after the other catalog files.

  **4. Check the page.**

  `luz-check` tells you which file a class needs. For a page that uses `.luz-hero` and does not link its file, it says that the class is in `@luz-ds/catalog/components/hero.css` and that the file is added after core. It no longer reads a link to one of the four packages, and the data it bundles now comes from catalog's `classes.json`.

  The size budget changes with it: the rows of the four packages go, and each pattern file has a ceiling of its own (PRINCIPLES.md §8).

- e69b828: The navbar, the sidebar (with its brand and `.luz-nav-toggle`), the terminal and the timeline (`<luz-timeline>`) move from `@luz-ds/core` to `@luz-ds/catalog`. **Breaking** for whoever imports their scripts or loads core's `luz.css` and expects them in it. The classes, the markup, the attributes and the look are the same. Catalog is now the navigation of the site and the pieces with JS or an identity of their own; core is everything else, and it names nothing of catalog.

  What changes, route by route:

  - `@luz-ds/core/sidebar` becomes `@luz-ds/catalog/sidebar`, and `@luz-ds/core/timeline` becomes `@luz-ds/catalog/timeline`. Core no longer exports `./sidebar` or `./timeline`, and `initSidebar` is no longer exported by `luz.js`. There are no shims: core cannot name catalog.
  - `components/navbar.css`, `components/sidebar.css`, `components/terminal.css` and `components/timeline.css` change package. Replace `@luz-ds/core/components/<name>.css` with `@luz-ds/catalog/components/<name>.css` (and `dist/components/<name>.min.css` on a CDN), after core.
  - `luz.css` (and `luz.min.css`) no longer include the four. Link `@luz-ds/catalog/components/<name>.css` for each one the page uses. Core’s CSS is smaller.
  - Their print rules go with them: the sidebar's and the timeline's are in their own files, in `luz.print`, so `@luz-ds/core/print.css` and the `print.css` inside `luz.css` no longer hide the sidebar or print the timeline as a list. Linking the file brings them.
  - The four are now in the layer `luz.catalog`, which comes after `luz.utilities`. A `.u-*` utility no longer wins over them by order: use a rule of your own, outside any layer. Their adjustments over core's classes (the terminal over `.luz-tab`, `.luz-code-block` and `.luz-copy-btn`, the sidebar over `.luz-btn--ghost`) now win by layer. The sidebar's place in an `.o-shell` still loses to the sidebar's own rules, now by specificity.
  - `catalog.js` loads `timeline.js` on a page with a `<luz-timeline>` and `sidebar.js` on a page with a `.luz-sidebar`, when the page is scanned. A page that loads only core has no scroll spy: the active link does not follow the scroll and the drawer does not close after a link is followed. The sidebar drawer is a native popover and works without any script.
  - The timeline carries its own English and Spanish strings, `data-luz-label-*` and `lang`, as the search and the cookie banner do. `registerLocale()` no longer reaches it. To give it a language you registered, call `initTimeline(document, t)` with core's `t`.
  - `@luz-ds/core/custom-elements.json` is gone: core defines no tag. `<luz-timeline>` is in `@luz-ds/catalog/custom-elements.json`, and the four stylesheets' classes are in `@luz-ds/catalog/classes.json`.
  - The docs pages move with them: `/docs/components/{navbar,sidebar,terminal,timeline}/` become `/docs/catalog/{navbar,sidebar,terminal,timeline}/`. There are no redirects.
  - `@luz-ds/check` knows the new package: a page that uses `.luz-sidebar`, `.luz-timeline`, `.luz-navbar` or `.luz-terminal` without the catalog file gets `load/package-missing`, with the path of the file to add.

### Patch Changes

- b4780ae: The theme template (`themes/_template.css`) answers to the checked radio of `<luz-theme-mode>` with no JavaScript: each of its three blocks gains a `:is(:root[data-theme="my-brand"]:not([data-mode]):has(input[name="luz-theme-mode"][value="…"]:checked))` selector. A theme copied from an older template needs that line added to each block (see Themes). `luz-tokens check-contrast` no longer lists the new selector as ignored.

## 0.2.1

### Patch Changes

- e113295: The commands the READMEs tell an AI agent to run, `npx @luz-ds/check` and `npx @luz-ds/tokens check-contrast`, now name the version (`npx @luz-ds/check@0.2.0 <files>`), so a release of the tool nobody read does not run by itself in a consumer's agent session; `pnpm release:version` keeps the version in step.
- 4cb60fd: The README of each package shows the CDN snippets with the version of the package itself (the catalog README cited 0.1.0, which never existed), and from now on `pnpm release:version` writes them.

## 0.2.0

### Minor Changes

- 5bb83bb: The layer statement that every stylesheet repeats now names `luz.app`, after `luz.cms` and before `luz.print` (`luz.tokens, luz.themes, luz.settings, luz.generic, luz.elements, luz.objects, luz.components, luz.utilities, luz.catalog, luz.landing, luz.cms, luz.app, luz.print`). No existing layer moves. If you repeat the statement in your own stylesheet, add `luz.app` before `luz.print`; a stylesheet that does not is not affected unless it loads `@luz-ds/app`.

  **Fix (core).** `.o-main` no longer sets `overflow-y: auto`. The page scrolls, not `.o-main` (the sidebar sticks to the window the same way), so a bar with `.o-sticky` inside `.o-main` stuck to nothing and scrolled away with the page. A wide child that has no wrapper of its own (a table with no `.luz-table-wrap`) now makes the page scroll sideways, as it does outside `.o-shell`, instead of scrolling inside `.o-main`.

- d9124a9: Three size knobs, set on `:root`: `--luz-type-base` (`1rem`), `--luz-type-ratio` (`1.25`) and `--luz-space-unit` (`0.25rem`). Every `--luz-text-*` step is now computed from the base and the ratio, each step rounded to 1/16 rem inside `@supports (width: round(1px, 1px))` (a browser without `round()` keeps the plain chain, at most 0.25px away on three heading sizes), and every `--luz-space-*` step is a multiple of the unit. No visual change at the defaults: the nine type sizes and the ten space steps keep their values. Spacing is now in rem, so it follows the reader's browser font size like the type does (at the default 16px root nothing moves). A knob set on `body` or on a section changes nothing; set it on `:root`. `--luz-control-*` (target sizes) are not knobs.

  `--luz-text-body` is a new core setting: running text, `calc(var(--luz-text-base) * 1.0625)` (17px at the defaults), read by `body`, so the base knob moves running text too. On touch screens and at 768px or less `--luz-text-control` is `max(1rem, var(--luz-text-base))`: a base below 16px never takes a form field under 16px.

  `tokens.json` entries with a formula gain `from` (the plain chain) and, for type, `fromRounded`; `value` stays the resolved default. `luz-tokens.dtcg.json` has `--luz-type-ratio` as a DTCG `number` and the formula of a derived size in `$extensions["com.luz-ds"].from`. The theme template's header says sizes are not set in a theme.

- 65efde3: Every package now exports `./classes.json`, the classes, custom properties and `data-luz-*` hooks its CSS and script define, and core and catalog also export `./custom-elements.json`, their custom elements with the attributes each one reads, for editors and AI agents. Both are generated from the built `dist/`, and the Pages site serves a copy of each under `/manifests/<package>/`, beside `llms.txt`, `llms-full.txt` and one example page per component. `pnpm check:ai` regenerates all of them and fails when a file on disk is stale. `luz-check` carries a snapshot of these manifests. No runtime or style change.
- f123842: The layer statement that every stylesheet repeats now names `luz.docs`, after `luz.app` and before `luz.print` (`luz.tokens, luz.themes, luz.settings, luz.generic, luz.elements, luz.objects, luz.components, luz.utilities, luz.catalog, luz.landing, luz.cms, luz.app, luz.docs, luz.print`). No existing layer moves. If you repeat the statement in your own stylesheet, add `luz.docs` before `luz.print`; a stylesheet that does not is not affected unless it loads `@luz-ds/docs`.
- 84f5646: First release of LUZ, formerly CAI (its packages were last published as 2.0.0, under another scope). Migration from those packages: install `@luz-ds/*` instead; every old prefix becomes `luz` (classes `.luz-*`, hooks `data-luz-*`, tokens `--luz-*`, elements `<luz-*>`, layers `luz.*`, events `luz:*`, storage keys `luz-*`); the stylesheet and the script are now `luz.css` and `luz.js`. Display preferences stored under the old keys are not read.
- 5fffc0f: Breaking: `@luz-ds/site` is now `@luz-ds/catalog`, the name the home and the docs already gave to level 3. Install `@luz-ds/catalog` and load `catalog.css` / `catalog.min.css` and `catalog.js` / `catalog.min.js` where you loaded the `site.*` files; its subpaths (`/search`, `/consent`, `/mode`, `/css`, `/css/min`, `/print.css`, `/components/*`, `/classes.json`, `/custom-elements.json`) keep their names. The cascade layer is `luz.catalog` instead of `luz.site`, in the order statement every stylesheet repeats (so tokens and core change too). The landing, cms, app and docs packages take `@luz-ds/catalog` as their optional peer. `luz-check` reads the new names and its `load/order` rule says tokens, core, catalog. The docs of the package are at `/docs/catalog/` (was `/docs/site/`). The tags (`<luz-search>`, `<luz-consent>`, `<luz-mode>`, `<luz-lang-switch>`, `<luz-submenu>`, `<luz-banner>`) and their classes do not change.
- c44810d: `@luz-ds/tokens` now carries the motion, the font roles and the breakpoints, so a page that loads only the tokens has them too.

  - Motion: `--luz-duration-instant`, `-fast`, `-base`, `-slow`, `-slower`, `-lazy` and `--luz-easing-standard`, `-enter`, `-exit`, `-spring`, `-linear`. Under `prefers-reduced-motion: reduce` every duration is `0s`, so a page with tokens alone loses its motion too.
  - Font and text roles: `--luz-font-heading`, `--luz-font-body` and `--luz-text-body`. On an element marked `lang="ar"` both fonts take the system sans, because ET Book has no Arabic letters.
  - Breakpoints: `--luz-mq-sm`, `-md`, `-lg`, `-xl`, `-xxl`, `-xxxl` (reference values: a media query cannot read them).

  Same names, same values. `tokens.json` has four new groups (`role`, `breakpoint`, `duration`, `easing`) and `luz-tokens.dtcg.json` has them in its primitives, with `duration` and `cubicBezier` types and the two fonts as aliases of the serif. A custom property in your own theme (the `luz.themes` layer) now wins over `--luz-font-body` and `--luz-font-heading`, as it does over every other token; before, core's settings layer came after it.

  `luz-check` and `luz-tokens check-contrast` do not list LUZ's own reduced-motion rule as an ignored condition: it sets durations, not colours.

### Patch Changes

- c44810d: `--luz-code-string` in light is now green-70 (8.2:1 on `--luz-surface-muted`) instead of green-60 (4.8:1), so string tokens in a code block keep 4.5:1 on a block drawn slightly darker than the page (a window with a title bar, a terminal). `pnpm check:contrast` now measures every syntax colour on `--luz-surface-hover` as well. A custom theme that copied the old value from `_template.css` should take the new one.
- d1b7032: The documentation can be in more than one language. A language has docs when its folder exists, `apps/docs/i18n/<code>/`, and is served at `/<code>/docs/`; a page with no translation is shown in English in the translated chrome, marked `lang="en"` and with a notice that links to the English page. A translation an agent wrote is published with its notice until a named reader reviews it. PRINCIPLES.md section 5 says it, `pnpm check:i18n` lists the translations that are stale, orphaned or waiting for a reader, and `pnpm check:i18n --strict` blocks a release on a stale or orphan one. `@luz-ds/check` ships the same snapshot of the packages, so it releases with them.
- 37da54a: PRINCIPLES.md opens with the two statements of the project, "Human-first, AI-ready" and "Every change starts with a failing test". No rule changes. CONTRIBUTING.md is now short and links to the files its long sections moved to, and CODE_OF_CONDUCT.md, the issue labels and the proposal form for Discussions are new.
- 662c25f: PRINCIPLES.md section 6 now states the rule between core and catalog: site is what can go in any section, page structure is never site, and the packages for one kind of site (`landing`, `cms` and `app`) take site as an optional peer.
