# @luz-ds/catalog

## 0.7.0

### Minor Changes

- c16c1e3: A new component, `components/choice.css` (`.luz-choice`, with `--full`): one option out of a few, as a row of chips, made of a `<fieldset>` of native radio buttons with the name of the group in its `<legend>`. It is a segmented control or a set of filters with no script and no ARIA: the radio keeps the state, the arrow keys and the form value, and the selected option is the brand fill with a heavier weight, so it does not rest on colour alone. The options wrap instead of scrolling, are 44px high at least, have a dashed edge when disabled, use system colours in forced colors and a heavier edge on paper. `--full` gives every option the same share of the width. It replaces buttons with `role="radio"` and chips that toggle `aria-pressed` for a choice of one. Its page is /docs/catalog/choice/, in English and Spanish, and it fits the app and landing kinds of site. `luz-check` knows its classes.
- c47e04b: `<luz-submenu>`: a link may carry a description under its title, for a menu of tools or of kinds of product. Write `<a class="luz-navbar__link"><strong>Title</strong> <span>One line</span></a>` (the second child may be a `<small>`): no class, no script. The link becomes two lines, the title in core's semibold and the description a step smaller (`--luz-text-sm`) in `--luz-text-secondary`, so the two are told apart by weight and size and not by colour alone; it stays one target, 44px high at least, with the same focus ring and the same chevron on the button. In the box from 769px the row of every link now fills its width, so the hover surface runs from edge to edge as in core's dropdown. One column: a group with many links is a page, not a larger box. The description is part of the link's name, so it is read with the title. About 0.1 kB gzipped. The Submenu page says it in English and Spanish.
- 62a032a: A new component, `components/tabbar.css` (`.luz-tabbar`): the main sections of a site, three to five, as a bar at the bottom of a small screen, with no script. It is a `<nav>` of links, each with an icon over its visible label; the current one (`aria-current="page"`) is heavier and has a brand edge, and `Highlight` in forced colors, so it does not rest on colour alone. It shows at 768px and below, where the navbar folds into a panel, and is hidden above that. In a window at least 30rem high it is `position: sticky` to the bottom edge (the last child of the page, so it never covers the end of it and the page needs no padding), under the header and every overlay; in a shorter window, such as a phone on its side or 400% zoom, it stays in the flow. The links are 44px high at least, the labels wrap and hyphenate, the space under them follows `env(safe-area-inset-bottom)`, and it is hidden on paper. It replaces a copy of the navbar's links built with a script. Its page is /docs/catalog/tabbar/, in English and Spanish, and it fits the app kind of site. `luz-check` knows its classes.
- 7db9162: The color mode is easier to set up. `default-mode` ("light", "dark" or "high-contrast") on `<luz-theme-mode>`, and `data-default-mode` on the boot script, set the mode while the visitor has chosen nothing; a system that asks for more contrast still gets it, and Auto is then stored as `auto`. `storage-key` and `data-storage-key` (on catalog's `theme-time-boot.js` too) name the storage key. The Auto radio may be left out: the button shows the mode in use and the page follows the system until the visitor chooses. With none of these, the page works as before.
  
  The boot scripts can be pasted into a script tag as they are published, and `@luz-ds/core/theme-boot.min.js` and `@luz-ds/catalog/theme-time-boot.min.js` are exported. With the boot script on the page, the radios no longer flash and nothing moves before the button arrives.
  
  `luz-theme-mode` is `display: contents` with and without its button: if you gave the tag a margin or a size of its own, set its `display` too.
  
  `luz.min.css` goes 20 B over its ceiling, which warns: the rules that hold the place of the button have to be there before any script.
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
- 2cfb8ae: An opt-in theme, oslo, in `@luz-ds/tokens/themes/oslo.css` (+ `.min.css`, layer `luz.themes`; not part of `luz-tokens.css` or `luz.css`). Set `<html data-theme="oslo" data-tone="azul">` (azul is the default tone; `granate` is the other) with `data-mode` for light, dark and high contrast, or leave the mode to `<luz-theme-mode>`. It is a pale tinted page, white cards, a dark sidebar, one action colour, tinted soft shadows, the system rounded face (`ui-rounded`, no font loaded) and green, amber and red for status only; one high contrast for both tones, black on white with borders and the very dark shade of the tone for actions. `luz-tokens check-contrast` reads `data-tone` and measures it in two tones by three modes (WCAG AA 4.5:1 and 3:1). Vejer stays the default. Its pages are /docs/themes/ and /docs/themes/oslo/, in English and Spanish.
- d6ff1e8: TypeScript types for everything the packages export, written by the build from the sources: the functions of every module, the `<luz-*>` elements by their tag (`document.querySelector("luz-theme-mode")` has `choice`, `mode` and `refresh()`), their events, and the CSS imports, which compile with `noUncheckedSideEffectImports`. If your project declares `@luz-ds/*` modules by hand, delete those declarations.
  
  New names that end in `.css` for the main stylesheets: `@luz-ds/tokens/luz-tokens.css`, `@luz-ds/tokens/luz-tokens.min.css`, `@luz-ds/core/luz.css` and `@luz-ds/core/luz.min.css`. The old ones (`/css` and `/css/min`) stay.
  
  In `package.json`, the exports of the stylesheets are now an object with `types` and `default`, not a string: only a tool that reads the `exports` field by itself sees the difference. `custom-elements.json` names the type of the detail of each event.

### Patch Changes

- 64ed1ba: The sidebar and the search bar name their sizes and block-axis edges in logical properties (`inline-size`, `block-size`, `min-inline-size`, `border-block-end`, `margin-block-start`, `scroll-margin-block-start`) instead of `width`, `height`, `border-top`, `border-bottom`, `margin-top` and `scroll-margin-top`. In a horizontal writing mode it looks the same; stylelint now fails on a physical one in packages (#271).
- b342419: `<luz-marquee>` can be paused with no script (WCAG 2.2.2): a checkbox with `data-luz-marquee-pause` written right before the tag, or before its label and then the tag, stops that marquee while it is checked. Without it the marquee works as before. `@luz-ds/check` ships the refreshed catalog manifest.
- 9d0e5c1: **Breaking:** two styles of the bare elements are gone, because a page with a design of its own had to undo them.
  
  - A bare `figure` has no background, padding or rounded corners. It keeps the space above and below. To get the frame back, write it in your own CSS: `figure { padding: var(--luz-space-sm); background: var(--luz-surface); border-radius: var(--luz-radius-md); }`. Or use the class `.luz-figure`, which has a frame with a line in the brand color.
  - A heading with no class has the text color of its section. On a page that sets nothing it is the same color as before. It changes inside an element with a text color of its own, and inside one with its own `data-theme` that does not set `color`: set `color: var(--luz-text-primary)` there, as its paragraphs already needed. To get the old color back everywhere: `h1, h2, h3, h4, h5, h6 { color: var(--luz-text-primary); }`.
  
  Also:
  
  - Each file of `@luz-ds/core/components/` works after the tokens alone, with no `base.css`, and styles no bare element: it carries the settings, the box and the shared rules its component needs. A page that already loads `base.css` or `luz.css` looks the same.
  - `luz.conditional.css` gives the elements with a `luz-` class their box outside `[data-luz]` too: border-box, with no margin or padding from the browser.
  - The button, with the class or bare, reads `--luz-btn-radius`, `--luz-btn-weight`, `--luz-btn-shadow`, `--luz-btn-shadow-active` and `--luz-btn-press` (how far it sinks when pressed; never with reduced motion or in forced colors). With none set it looks as before.
  - The docs have a page for it, "Use LUZ with your own design", with three levels: tokens only, tokens and the pieces you pick, and everything. The `/luz` skill uses the same three.
  
  `luz.min.css` is about 0.13 kB over its target of 11.50 kB: the button is in every page, and its properties replace the CSS each project wrote to undo it.
- ddd523b: The block "For AI agents" of every README tells an agent to add the accessibility reviewer with `npx @luz-ds/ai@latest add luz-agent-accessibility --for claude` (`--dry-run` shows it first, and it never overwrites a file that exists), instead of a redirect into `.claude/agents/`, which overwrote a file that was already there without a word.
- 0f3867a: `sideEffects` lists the boot scripts (`theme-boot.js` of core, `theme-time-boot.js` of catalog) and their `.min.js`: they run when they load, so a bundler that reads the field no longer drops an import of them and the colour mode is kept. `@luz-ds/check` takes the new snapshot of the manifests.
- 6832062: A new version of LUZ says what it asks of your project. The README of each package lists what broke, or changed to the eye, in every release and not only the last, and `luz-check` warns with `load/versions` when tokens, core and catalog are not at one version, which it reads offline from the CDN addresses of a page, `node_modules` or `package.json`. The page "Upgrade LUZ" in Get started has the steps. Nothing to change, unless you run `luz-check --strict` in a project with mixed versions: move the three packages to one version.
  
  The changelogs of 0.4.0 and 0.5.0 now mark two visible changes that shipped without a mark: a page that names no color mode can come out dark, and the light sidebar is no longer a dark panel.

## 0.6.1

No changes in this release.

## 0.6.0

### Minor Changes

- f1243b1: A new pattern, `components/tool.css` (`.luz-tool`, with `__settings` and `__result`): the page of a tool, such as a generator, a converter or a calculator, and the hero of a landing page that is one. The settings and the result sit side by side when both fit, the settings about 18rem and the result taking what is left; below about 40rem of room the result goes under the settings, in the order of the markup. It has no media query, so it answers to the room it has, and a wide table scrolls inside its `.luz-table-wrap` instead of widening the page. Its page is /docs/catalog/tool/, and it fits the app and landing kinds of site, whose starters link it. `luz-check` knows its classes.

## 0.5.1

No changes in this release.

## 0.5.0

### Minor Changes

- 16601bc: Two new CSS-only tags. `<luz-showcase>` (`components/showcase.css`): a row of links, each a logo and a name, for the sites built with something, its users, its customers or its sponsors; wrapped and centred. `<luz-marquee>` (`components/marquee.css`): content that loops along one line between two hairlines, fading at both ends, such as a ticker of short phrases or a showcase; write it twice, the second copy `aria-hidden="true"`. It stops while the pointer is over it or something has the focus, runs the other way right to left, and does not move under reduced motion or on paper. `--luz-marquee-duration` sets how long one loop takes.

### Patch Changes

- ff6500a: The site is at luzds.com: the links of the READMEs and the documentation URL of each rule of `luz-check` point there, not to nandomunoz.github.io/luz/.
- 04acff8: The repository moved to github.com/nandomunoz/luz: the `repository`, `homepage` and `bugs` of every package, and the links of the READMEs, point there.

## 0.4.1

### Patch Changes

- 698bac8: The copyright line of the LICENSE each package ships now reads "Fernando Muñoz and LUZ contributors". The licence is still MIT and nothing else changes.

## 0.4.0

### Minor Changes

- bb68cbb: `<luz-chart>` gains `type="column"` and `interactive`. With `interactive`, on a line chart or on a column chart (a table with a row per day and a column per series, no class: the script gives it `luz-column-chart`), a header shows each series with its total as a toggle button (`aria-pressed`), which turns that series off and on (the last one shown stays on; the scale does not change), and a readout shows the figures of the day under the pointer or the row that has the focus, with a light band over that day. The rows of the table take the focus, one Tab stop: the arrow keys, Home and End move between them, and Escape puts the readout away. The totals are written with `Intl.NumberFormat` and the script writes no word of its own. Without JavaScript it is the table. `luz-check` knows the new attribute.

  The interactive charts are made to be read: each row is named from your own cells ("Apr 1, Desktop 252, Mobile 148"), the script writes the roles of the table (`table`, `row`, `cell` and the rest) so that the rows laid out side by side keep them in Safari with VoiceOver, an off series keeps its cells in the table, and the focus ring is drawn on the plot of a line chart.

  A new CSS-only chart: a column chart with several series. A table with a row per category (its name in a `th scope="row"`) and a column per series, up to six, is drawn as groups of columns, each series in its own chart colour, with the head row as the legend; `--luz-column-chart-gap` sets the space between the columns of a group. Write the roles of the table in its markup, as the page does.

  Visible changes for every existing column chart: the default bar is narrower (`--luz-column-chart-bar`, `var(--luz-space-lg)` by default, never wider than its column; set `--luz-column-chart-bar: 100%` for the old look), and the names of the columns move below the columns, as an axis, with the figure still above its column. A line chart's title, and the header and readout of the interactive charts, are set in the sans face.

- 66b81ef: `.luz-ring` (`@luz-ds/catalog/components/ring.css`), a half ring for one value over a goal or for up to four series, drawn with CSS alone and no script: the figure and its label are text in the middle, the arc is a picture of them. `--v1` to `--v4` set the values and `--max` the goal, as plain numbers on the figure; `--luz-ring-size` sets its size and `--luz-ring-color` recolours the first series. The ring shrinks to its box and, when it is narrow or the text is large, the figure moves under the arc. In forced colors the series take system colours and a numbered swatch tells them apart; on paper the ring is left out and the text prints. The goal belongs in the label ("1,260 of 2,000 visitors"), because the arc alone does not say it. `luz-check` takes the classes of the ring from catalog.
- 6e5ed98: **Breaking:** the four chart sheets move from core to catalog. `.luz-bar-list`, `.luz-column-chart`, `.luz-stacked-bar` and `.luz-heat-map` leave `@luz-ds/core/components/*` and are now `@luz-ds/catalog/components/bar-list.css`, `column-chart.css`, `stacked-bar.css` and `heat-map.css` (and their `.min.css`), each an independent stylesheet in the `luz.catalog` layer, linked after `luz.css` and only where a page uses it. Change the `href` (or the `@import`) of the ones you link: `<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@luz-ds/catalog@<version>/dist/components/bar-list.min.css">`. The CSS and the markup are the same; the sheets still read only tokens, and a page that links them must also link `@luz-ds/catalog`'s peers (tokens and core). The rule is now that core is what every page needs and fits in `luz.css`, and what a page links on its own when it uses it is catalog; the docs pages of the four are at `/docs/catalog/<name>/`. `luz-check` takes the classes of the four from catalog.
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

- bf48c87: Adds `<luz-chart>` to catalog (and to the elements `luz-check` knows): a line chart (`type="line"`, and `variant="area"`) or a small line (`type="spark"`) drawn from the table, or the list of `<data>` elements, the author already wrote, in a lazy chunk of its own, `chart.js` (`@luz-ds/catalog/chart`, `components/chart.css`). The first column of the table is the X axis and each other column a series, up to six (`--luz-chart-1` to `--luz-chart-6`); each line ends in a mark of its own shape, and in forced colors it has its own dashes. The SVG is built with DOM calls only, is `aria-hidden`, follows the mode with no repaint and is drawn again when the box or the table changes; the table stays in the page for a screen reader, a button swaps one for the other (its two words are `data-luz-label-table` and `data-luz-label-chart`, with no English fallback), and on paper the table prints. There is no readout on hover: the figures are in the table. `catalog.js` loads the chunk when the page has a `<luz-chart>`. It draws no data of its own and writes no word of its own. A new exception, EX-014 (the two button texts, as EX-005 and EX-013), and no budget row: catalog has no weight limit.
- a055385: Adds `<luz-embed>` to catalog (and to the elements `luz-check` knows): a poster and a play button in place of a player from another site (a video, a map), with the facade technique of lite-youtube-embed in a lazy chunk of its own, `embed.js` (`@luz-ds/catalog/embed`, `components/embed.css`). It builds no address and names no provider: `src` is the full address, written by the author, `https:` or of the page's origin, and the poster and every word are the author's. Nothing is requested from the player's origin until the visitor points at or focuses the button (a `preconnect`) or clicks it (the iframe, with `autoplay`); with `consent="<category>"` nothing is requested until that category of the cookie consent is granted, and the click shows an optional `[data-luz-embed-ask]` question whose buttons (`once`, `always`, `cancel`) play, store the choice and emit `luz:consent`, or go back. Without JavaScript the poster is a link to the video. `catalog.js` loads the chunk when the page has a `<luz-embed>`; a new budget row, `catalog JS lazy chunk: embed` (1.5 kB ideal, 2 kB ceiling), and no existing ceiling changes.
- 0fa4da2: Adds the page transition to catalog (`components/page-transition.css`), a stylesheet with no class, tag or attribute: a site that links it on its pages gets a short cross-fade (the base duration and the standard easing of the motion tokens, no slide) when a visitor follows a link from one of them to another, in the browsers that run cross-document view transitions (Chrome and Edge 126, Safari 18.2; Firefox navigates as before). It is one `@view-transition { navigation: auto }` rule and the timing of the root pair, all inside `prefers-reduced-motion: no-preference`, so under reduced motion no transition starts. No JavaScript, no setting, no control.
- d09f669: Adds the post list to catalog (`components/post-list.css`, `.luz-post-list`), a pattern for a blog: the layout of a list of posts, each one core's card in an `<li>`. The base is as many columns as fit (none under `--luz-post-list-min`, 16rem); `--lead` makes the first post span two columns with its picture beside the text when the list is 40rem wide or more (a container query on the list itself, no new breakpoint); `--compact` is a row for each post, for an archive or search results. No JavaScript. It is listed in the `catalog kind patterns CSS (each)` budget row without raising any number, and `luz-check` knows the new class.
- 1c8b552: Adds `.luz-social` to catalog (`components/social.css`): a list of links to a site's profiles and feeds, an icon and the name of the place each, in a row that wraps. `.luz-social--icons` shows the icons alone, with the name in `.u-sr-only` and a square target of 36 px (WCAG 2.5.8 asks 24 px). LUZ ships no brand logos: the icons are neutral ones of the Icons page, now with a Feed icon, or the author's own. `luz-check` knows the new class.
- 6228431: `<luz-cookie-consent>` and `<luz-embed>` now merge their answer into the stored `luz-consent` record, so each keeps the categories the other granted (before, saving the banner erased what an embed had granted, and the other way round). The `luz:consent` event gains `withdrawn` (what was granted before and is not now) and `given` (the time of the answer), and a banner with `data-luz-consent-policy` stores the version of the policy shown as `policy`; the record stays at version 1, with `given` and `policy` optional. `detail.asked` and `detail.granted` now describe the whole record, not only the categories of the banner that answered. "Always" in `<luz-embed>` lasts the `data-luz-consent-days` of the page's banner (180 by default, 395 at most) and stores `given` and `policy`.
- fb95fe5: Core's meta line has `.luz-meta--facts` for labelled facts in a hero (`dl.luz-meta.luz-meta--facts`, one `div` with a `dt` and a `dd` for each fact: the label in the secondary text colour above its value, no dots). Catalog's section has `.luz-section__more`, a link such as "See all talks" at the end of the section head, in a row with the title. The pager now fits any kind of site (`fits-kinds: any`) and its page says the labels and titles are the author's text; the post list's page has a template for search results, a `<search>` with a form over `.luz-post-list--compact`. `luz-check` knows the two new classes.
- 9e3595f: The links of `.luz-page-rail` no longer depend on the order of catalog's sheets. They also carry `.luz-sidebar__link`, and with `sidebar.css` after `page-rail.css` (as a bundler may write them) the sidebar's light text and active fill won: the text was 1.3:1 on the page in light and in high contrast. The rail's link rules are one class deeper now, so the rail wins in any order.
- 1acbc41: `<luz-search>` no longer throws when its `<dialog>` lacks the field, the `role="status"` element or the `[data-luz-search-results]` block. The script leaves such a search unwired: the fallback link stays and nothing is hidden. A complete search is unchanged.
- b335ae1: `<luz-timeline>`: the line of the rail and the base of the hump are drawn the same way, so they meet. The line was a 1px border moved up half its height with `translate`, and the base of the hump a stroke of an SVG; Firefox snaps a border to the device pixel and anti-aliases a stroke, so the line was one crisp row and the base of the hump two soft ones, half a pixel higher. The line is now an SVG of the hump's box (`.luz-timeline__line`, built with the rail, same `viewBox` and same ground stroke), so the two land on the same rows in every engine. It stays `--luz-outline`, and `CanvasText` in forced colors. `@luz-ds/check` carries the new class `luz-timeline__line` in its data, so its snapshot of catalog is current.

## 0.3.0

### Minor Changes

- 038c96c: New component: `<luz-faq>`, frequently asked questions, in `@luz-ds/catalog/components/faq.css`. A CSS-only tag around native `details`: every answer is in the served HTML, opens with the keyboard and works without JavaScript.

  - Parts: `__title`, `__lead`, `__nav` (links to the groups, for a long FAQ), `__group` with its `__group-title`, `__item` (the `details`), `__question` (the `summary`), `__answer` and `__more`.
  - Put the `id` on the answer, not on the `details`: a link to it, and the browser's find in page, open the closed question.
  - A plus turns into a minus when the question is open, and the open question takes the brand colour. The answers print open.

- 4d3e938: Catalog has no bundle any more: each component is a stylesheet of its own, and a page links only the ones it uses. **Breaking:** `@luz-ds/catalog/css` (`dist/catalog.css`), `@luz-ds/catalog/css/min` (`dist/catalog.min.css`) and `@luz-ds/catalog/print.css` (`dist/print.css`) are gone.

  - Each component is `@luz-ds/catalog/components/<name>.css`, and `dist/components/<name>.min.css` on a CDN. Its screen rules are in `luz.catalog`, as before, and what it does on paper is in the same file, in `luz.print`: linking a component brings its print rules.
  - Link them after core, in any order: no two of them style the same element.
  - `classes.json` says the file of each class (`files`), and `custom-elements.json` gives each element the file it needs (`stylesheet`).
  - Each docs page of a component now starts "Copy the markup" with the two lines that load its file, for a bundler and from the CDN with its hash.

  If you loaded the whole of `catalog.css`, link these six files instead, or only the ones your pages use:

  | Component                             | npm                                             | CDN                                      |
  | ------------------------------------- | ----------------------------------------------- | ---------------------------------------- |
  | `<luz-search>`                        | `@luz-ds/catalog/components/search.css`         | `dist/components/search.min.css`         |
  | `<luz-lang-switch>`                   | `@luz-ds/catalog/components/lang-switch.css`    | `dist/components/lang-switch.min.css`    |
  | `<luz-submenu>`                       | `@luz-ds/catalog/components/submenu.css`        | `dist/components/submenu.min.css`        |
  | `<luz-announcement>`                  | `@luz-ds/catalog/components/announcement.css`   | `dist/components/announcement.min.css`   |
  | `<luz-cookie-consent>`                | `@luz-ds/catalog/components/cookie-consent.css` | `dist/components/cookie-consent.min.css` |
  | `<luz-theme-time>` (was `<luz-mode>`) | `@luz-ds/catalog/components/theme-time.css`     | `dist/components/theme-time.min.css`     |

  ```html
  <link
    rel="stylesheet"
    href="https://cdn.jsdelivr.net/npm/@luz-ds/catalog@0.3.0/dist/components/search.min.css"
  />
  <link
    rel="stylesheet"
    href="https://cdn.jsdelivr.net/npm/@luz-ds/catalog@0.3.0/dist/components/theme-time.min.css"
  />
  ```

  If you loaded `print.css` beside the component files, remove it: each file has its print rules. The scripts do not change: `catalog.js` still loads the chunk of each element the page has.

  The size budget changes with it: the row `catalog CSS` (4 kB for the bundle) goes, and each component file has a ceiling of its own, 1.5 kB (PRINCIPLES.md §8).

- 79208da: Every component of `@luz-ds/catalog` is named for what it is, with no kind of site in the name: the block of a landing page is `hero`, not `landing-hero`. The classes, the elements, the files, the exports and the docs pages follow the new names. **Breaking:** if you use one of the names in the first column of the tables below, replace it. There are no aliases: the old names do nothing. `luz-check` tells you the new name when it finds an old one.

  The look and the markup of each piece are the same, with two unions, below. A part (`__x`) and a modifier (`--x`) keep their name under the new block: `.luz-landing-hero__lead` is `.luz-hero__lead`.

  **1. Classes.**

  | Old class                                | New class                                               |
  | ---------------------------------------- | ------------------------------------------------------- |
  | `.luz-landing-hero`                      | `.luz-hero`                                             |
  | `.luz-landing-section`                   | `.luz-section`                                          |
  | `.luz-landing-stat`                      | `.luz-stat`                                             |
  | `.luz-landing-glow`                      | `.luz-glow`                                             |
  | `.luz-landing-main`                      | `.luz-main`                                             |
  | `.luz-landing-header`                    | `.luz-site-header` (union)                              |
  | `.luz-cms-header`                        | `.luz-site-header.luz-site-header--publication` (union) |
  | `.luz-cms-header--masthead`              | `.luz-masthead`                                         |
  | `.luz-landing-footer`, `.luz-cms-footer` | `.luz-site-footer` (union)                              |
  | `.luz-app-header`                        | `.luz-app-bar`                                          |
  | `.luz-app-dashboard`                     | `.luz-dashboard`                                        |
  | `.luz-cms-page-header`                   | `.luz-page-header`                                      |
  | `.luz-cms-article-header`                | `.luz-article-header`                                   |
  | `.luz-cms-article`                       | `.luz-article`                                          |
  | `.luz-cms-toc`                           | `.luz-toc`                                              |
  | `.luz-docs-shell`                        | `.luz-docs-layout`                                      |
  | `.luz-docs-page-head`                    | `.luz-doc-header`                                       |
  | `.luz-docs-rail`                         | `.luz-page-rail`                                        |
  | `.luz-docs-pager`                        | `.luz-pager`                                            |
  | `.luz-docs-page-foot`                    | `.luz-page-footer`                                      |
  | `.luz-docs-example`                      | `.luz-example`                                          |
  | `.luz-docs-dodont`                       | `.luz-do-dont`                                          |
  | `.luz-consent`                           | `.luz-cookie-consent`                                   |

  `.luz-pager` is the Previous and Next links of a page of documentation; it is not core's `.luz-pagination`. `.luz-docs-main` and `.luz-docs-nav` keep their names, as parts of the docs layout.

  **2. Elements and their scripts.**

  | Old                                      | New                                                                    |
  | ---------------------------------------- | ---------------------------------------------------------------------- |
  | `<luz-mode>`                             | `<luz-theme-time>` (see `theme-mode-and-time`)                         |
  | `<luz-consent>`                          | `<luz-cookie-consent>` (`getConsent()` keeps its name)                 |
  | `<luz-banner>`                           | `<luz-announcement>` (in ARIA, "banner" is the landmark of the header) |
  | `@luz-ds/catalog/mode`                   | `@luz-ds/catalog/theme-time`                                           |
  | `@luz-ds/catalog/consent`                | `@luz-ds/catalog/cookie-consent`                                       |
  | `dist/mode.js`, `dist/mode.min.js`       | `dist/theme-time.js`, `dist/theme-time.min.js`                         |
  | `dist/consent.js`, `dist/consent.min.js` | `dist/cookie-consent.js`, `dist/cookie-consent.min.js`                 |
  | the event `luz-mode:change`              | `luz-theme-mode:change`                                                |

  `<luz-search>`, `<luz-lang-switch>`, `<luz-submenu>` and `<luz-timeline>`, and the classes `.luz-navbar`, `.luz-sidebar` (with `__brand`) and `.luz-terminal`, do not change. Nor do `getConsent()`, the `data-luz-label-*` attributes, the `luz-theme` and `luz-consent` keys of `localStorage`, the `data-luz-consent*` attributes, the custom property `--luz-consent-h` and the event `luz:consent`.

  **3. Stylesheets.**

  The file of a block is `components/<block>.css`, and `dist/components/<block>.min.css` on a CDN. Link the new file in place of the old one, after core.

  | Old file                                                                                              | New file                                                                                |
  | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
  | `landing-hero.css`, `landing-section.css`, `landing-stat.css`, `landing-glow.css`, `landing-main.css` | `hero.css`, `section.css`, `stat.css`, `glow.css`, `main.css`                           |
  | `landing-header.css`                                                                                  | `site-header.css`                                                                       |
  | `cms-header.css`                                                                                      | `site-header.css` for the bar, `masthead.css` for the masthead                          |
  | `landing-footer.css`, `cms-footer.css`                                                                | `site-footer.css`                                                                       |
  | `app-header.css`                                                                                      | `app-bar.css`                                                                           |
  | `app-dashboard.css`                                                                                   | `dashboard.css`                                                                         |
  | `cms-page-header.css`, `cms-article-header.css`, `cms-article.css`                                    | `page-header.css`, `article-header.css`, `article.css` (`.luz-toc` is in `article.css`) |
  | `docs-shell.css`, `docs-page-head.css`, `docs-rail.css`                                               | `docs-layout.css`, `doc-header.css`, `page-rail.css`                                    |
  | `docs-pager.css`, `docs-page-foot.css`                                                                | `pager.css`, `page-footer.css`                                                          |
  | `docs-example.css`, `docs-dodont.css`                                                                 | `example.css`, `do-dont.css`                                                            |
  | `consent.css`, `mode.css`, `banner.css`                                                               | `cookie-consent.css`, `theme-time.css`, `announcement.css`                              |

  **4. Custom properties.**

  | Old                                                | New                                        |
  | -------------------------------------------------- | ------------------------------------------ |
  | `--luz-landing-glow-x`, `--luz-landing-glow-start` | `--luz-glow-x`, `--luz-glow-start`         |
  | `--luz-landing-title-accent`                       | `--luz-title-accent`                       |
  | `--luz-cms-toc-top`                                | `--luz-toc-top`                            |
  | `--luz-docs-rail-top`, `--luz-docs-rail-w`         | `--luz-page-rail-top`, `--luz-page-rail-w` |
  | `--luz-docs-example-w`                             | `--luz-example-w`                          |

  **5. The two unions.**

  The bar of a landing page and the base bar of a blog were nearly the same, and the two footers were the same. Each pair is one component now.

  - `.luz-site-header` is the bar of a landing page. Add `.luz-site-header--publication` for the bar of a blog or a newspaper: it keeps the heading font, the larger size, the underline on hover and the flex layout on short screens that `.luz-cms-header` had. The parts are `.luz-site-header__brand` and `.luz-site-header__actions` in both.
  - `.luz-masthead` is what `.luz-cms-header--masthead` was: the three rows, the date, the large brand and the sections. It is not a modifier of the bar. Its parts are `.luz-masthead__top`, `__brand`, `__date`, `__sections` and `__actions`.
  - `.luz-site-footer` replaces `.luz-landing-footer` and `.luz-cms-footer`. Its parts (`__brand`, `__col`, `__col-title`) were the landing footer's and keep their names.

  **6. Docs pages.**

  The route of a page is `/docs/catalog/<block>/`. There are no redirects. `/docs/catalog/mode/` is `/docs/catalog/theme-time/`, `consent/` is `cookie-consent/`, `banner/` is `announcement/`, `landing-header/` is `site-header/`, `cms-header/` is `site-header/` (and `masthead/` for the masthead), `landing-footer/` and `cms-footer/` are `site-footer/`, `app-header/` is `app-bar/`, `app-dashboard/` is `dashboard/`, `docs-shell/` is `docs-layout/`, `docs-page-head/` is `doc-header/`, `docs-rail/` is `page-rail/`, `docs-page-foot/` is `page-footer/`, `docs-dodont/` is `do-dont/`, and `landing-hero/`, `landing-section/`, `landing-stat/`, `cms-page-header/`, `cms-article-header/`, `cms-toc/`, `docs-pager/` and `docs-example/` lose their prefix.

  **7. Check your pages.**

  Run `luz-check` on your HTML and CSS. It names the new class or element for each old one it finds, and the file to link.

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

- c0572dd: The HTML comes out complete with no class. **Breaking:** `classless.css` (`@luz-ds/core/classless.css`) and the `[data-luz-classless]` attribute are gone, with no alias: what they did is now in `luz.css`, for the whole page.

  - A bare `button`, `input`, `textarea`, `select`, `label`, checkbox, radio, range, colour and file input, `fieldset` with its `legend`, and `table` with its `caption`, `thead`, `tbody`, `tfoot`, `tr`, `th` and `td` take the look of their component, in `luz.elements` and inside `:where()`, so any class and any rule of yours wins. The space between blocks of text (paragraphs, lists, quotations, headings, `hr`) applies on every page.
  - A variant is told by the HTML: a `button` with no `type` and `type="submit"` are the primary action, `type="button"` and `type="reset"` the secondary one, `aria-invalid="true"` an error, `aria-current="page"` the current link, `disabled` disabled. Classes are for what HTML cannot say: `a.luz-btn`, the roles (danger, ghost), the sizes, and what needs markup.
  - A bare `details` has no box (a summary and a divider); `.luz-accordion` adds the box and the group. A bare `meter`, `progress`, `textarea`, `pre` and `dialog` are as close as the element allows to `.luz-meter`, `.luz-progress`, `.luz-input--textarea`, `.luz-code-block` and `.luz-modal`.
  - Structure has no style: `div`, `span`, `section`, `article`, `aside`, `header`, `footer`, `main`, `search`, `form`, `nav`, `hgroup`, `col` and `colgroup`. `nav` is no longer set in the sans and `hgroup > p` no longer has a subtitle style: put your own font on a component that sits on a `nav`.
  - New: `luz.conditional.css` (`@luz-ds/core/conditional.css`), `luz.css` with the reset and the bare elements only inside `[data-luz]`, for a project that already has a design: the document's font, colour and background go to the root of the zone, the tokens stay on `:root`, and objects, components and utilities are not scoped.
  - The navbar's links and the links of the contents of an article (`.luz-toc`) set their own `text-decoration`, since `nav a` no longer does; the hover of those links changes colour and does not underline.

  If you linked `classless.css`, link `luz.css` and drop the attribute; if you want LUZ in one region of an existing page, link `luz.conditional.css` and put `data-luz` on it.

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

- 3aa2e71: The look of `<luz-faq>`: the question is semibold in the body face, at the size of its answer (`--luz-text-lg`); the group title is centred, in capitals and smaller than the answer (no capitals in Arabic); a question under the pointer takes the colour of an open one and is not underlined; and long words break at any point (`overflow-wrap: anywhere`).
- 5f83968: Every `.luz-modal` now fills the screen on a small one: up to 640 px wide, or in a window under 30 rem tall (a phone held sideways). It has no margin, radius, border or shadow, uses the dynamic viewport height, and keeps its padding clear of the safe areas. The header with the close button (44 px) stays at the top and the footer at the bottom, and the content is the one thing that scrolls. Above that, nothing changes. The search dialog of `<luz-search>` follows the same rule, so it goes full screen at 640 px instead of 768 px. If you sized your own modal for small screens (with `min()`, `max-inline-size` or margins), remove that rule: your unlayered CSS overrides the new one and leaves the modal floating. A page that only uses the stock modal needs no change.
- 9d0b91a: The color mode is now two elements: `<luz-theme-mode>` in core (a round fixed button that cycles Auto, light, dark and high contrast) and `<luz-theme-time>` in catalog (the same button plus the time of day). **Breaking:** the 0.2.1 names below are gone, with no aliases. `luz-check` names the new one when it finds an old one.

  | 0.2.1                                                  | 0.3.0                                                                                                                       |
  | ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
  | `<luz-mode>` (catalog)                                 | `<luz-theme-time>` around core's `<luz-theme-mode>`, or `<luz-theme-mode>` alone                                            |
  | `.luz-mode-switcher`, `--cycle`, `--inline`, `__label` | `<luz-theme-mode>`; `--cycle` is the default; `--inline` is the `inline` attribute; the legend is `.luz-theme-mode__legend` |
  | `.luz-mode-btn`, `__input`, `__icon`                   | `.luz-theme-mode__option`, `__input`, `__icon`                                                                              |
  | `.luz-mode-cycle` (the button `initThemeCycle` added)  | `.luz-theme-mode__button`, added by the element                                                                             |
  | `components/mode-switcher.css` (core)                  | `components/theme-mode.css` (core); `components/theme-time.css` (catalog)                                                   |
  | `initThemeCycle()` (`@luz-ds/core`)                    | none: the element does it                                                                                                   |
  | `@luz-ds/catalog/mode`, `dist/mode.js`                 | `@luz-ds/catalog/theme-time`, `dist/theme-time.js`                                                                          |
  | `components/mode.css` (catalog)                        | `components/theme-time.css`                                                                                                 |
  | (none)                                                 | `@luz-ds/core/theme-mode`, `@luz-ds/core/theme-boot`, `@luz-ds/catalog/theme-time-bar`, `@luz-ds/catalog/theme-time-boot`   |
  | radio `name="luz-theme"`                               | radio `name="luz-theme-mode"`                                                                                               |
  | `data-theme` on `<html>` set by the mode               | `data-mode` on `<html>`; `data-theme` stays the brand (it takes the mode only while the page names no brand)                |
  | `data-light="<phase>"` on `<html>`                     | `data-moment="<moment>"`                                                                                                    |
  | `remember` attribute                                   | on by default; `no-remember` turns it off                                                                                   |
  | `by="clock"` attribute                                 | the `data-from` of the moments in the markup                                                                                |
  | `for` and `light-attr` attributes                      | none                                                                                                                        |
  | the event `luz-mode:change`                            | `luz-theme-mode:change` (detail `{ mode, auto, user }`)                                                                     |

  The storage keys `luz-theme` (the choice) and `luz-light` (a pinned hour) do not change.

  - With no JavaScript the radios still pick the mode. A theme copied from an older `_template.css` needs one selector line per block (see `theme-template-radios`).
  - Optional head scripts set the mode before the first paint: `@luz-ds/core/theme-boot` (`data-mode`, `data-theme`) and `@luz-ds/catalog/theme-time-boot` (`data-moment`). Both are classic scripts that block rendering (EX-009, EX-012). Without them the elements do the same after the first paint.
  - `<luz-theme-time>` takes its moments from the markup (`data-from="HH:MM"`, `data-theme="light|dark"`), and optional `latitude` and `longitude` for the real sunrise and sunset. `variant="bar"` adds the 24 h slider; it needs `data-luz-label-scrub` for its name, or `luz-check` reports `a11y/slider-no-name`.
  - To drop the clock, use `<luz-theme-mode>` alone and link only core.
  - The fixed button rides on top of `<luz-cookie-consent>` while the banner shows, and the sticky page rail keeps the banner's height as end padding.
  - `@luz-ds/check` adds the rules `names/renamed:inline`, `names/renamed:cycle`, `names/renamed:element` and `names/renamed:element-wrap` for the names above, and `a11y/slider-no-name`.

### Patch Changes

- 1c3e6b4: The menu of `<luz-lang-switch>` read `--luz-radius-lg`, a radius the scale does not have, so its corner declaration was dropped and the menu had square corners: it takes the medium radius like every menu.
- c8a6ba7: `<luz-faq>` breaks a long word at any point (`overflow-wrap: anywhere`, not `break-word`), so an answer with a long word or address no longer widens the page at 400 % text on a phone.
- c0d9479: One family of icons: a 24 grid and a 1.5 stroke in `currentColor`.

  - `@luz-ds/core`: the icons of `<luz-theme-mode>` (Auto, Light, Dark, High contrast) are drawn with a stroke, not filled, and `.luz-theme-mode__icon` sets the stroke itself (`fill: none`, `stroke: currentcolor`, `stroke-width: 1.5`, round caps and joins), so the markup of an icon holds its shapes only. An icon of your own in that radio takes the same rule: draw it on a 24 grid.
  - `@luz-ds/catalog`: the icons of the search (trigger, field, close) and of the language switch use the 1.5 stroke, as the rest of the set.
  - The docs: the Icons page replaces Icon grid, with the whole set and the logo, and the Button page tries an icon before the label, after it or alone.

- 363d77b: A full-screen modal on a small screen (the core modal, the search dialog) keeps a focused control clear of its pinned header and footer in Firefox and Safari too: `scroll-padding-block` now adds `--luz-space-md` to the height of each bar, because Firefox ignores the padding when the control is already in view and Safari's keyboard-focus scroll stops short of it.

## 0.2.1

### Patch Changes

- e113295: The commands the READMEs tell an AI agent to run, `npx @luz-ds/check` and `npx @luz-ds/tokens check-contrast`, now name the version (`npx @luz-ds/check@0.2.0 <files>`), so a release of the tool nobody read does not run by itself in a consumer's agent session; `pnpm release:version` keeps the version in step.
- 4cb60fd: The README of each package shows the CDN snippets with the version of the package itself (the catalog README cited 0.1.0, which never existed), and from now on `pnpm release:version` writes them.

## 0.2.0

### Minor Changes

- 9ca1bb1: **New: `<luz-mode>`, a color mode switcher with an Auto state.** Wrap core's color mode radios (`.luz-mode-switcher`, with or without `--cycle`) in `<luz-mode>` and add an "Auto" radio, first. Without JavaScript the radios change the mode through the tokens and Auto leaves the page light. With it, Auto follows the system (`prefers-contrast: more`, then `prefers-color-scheme: dark`, live) or, with `by="clock"`, the phase of the day from the local hour: `data-light` is `dawn`, `morning`, `afternoon`, `sunset`, `dusk` or `night` (dawn, dusk and night are dark), checked again at each minute (the page changes only when the phase does, so a `data-theme` set by hand stays until the next phase) and when the tab shows again, and `prefers-contrast: more` still wins. A chosen mode sets `data-theme`; with the clock its light is pinned (light: `afternoon`, dark and high contrast: `night`) and the minute does not touch it. `remember` stores the choice under core's `luz-theme` key and Auto removes it; without `remember` nothing is stored, and the key `luz.js` writes on a choice is removed. `for` names the element that gets the attributes (default `<html>`) and `light-attr` the attribute of the light (a `data-*` name, default `data-light`). A custom theme of `<html data-luz-themes>` is left to core. The element has `mode`, `light` and `preview(phase | hour | null)`, and dispatches `luz-mode:change`, bubbling, with `{ mode, theme, light, remembered, simulated }`. It writes no text. With `luz.js`, core's cycle button steps through the four states with no new code.

  `catalog.min.js` loads its third chunk, `mode.min.js`, on idle when the page has a `<luz-mode>` (exported as `@luz-ds/catalog/mode`, with `phaseOf(hour)`); `dist/components/mode.css` is new. A page with full Subresource Integrity adds `mode.min.js` to the `integrity` section of its import map (SECURITY.md).

- f429690: **Breaking.** Site's three pieces with no script become tags that no script defines (CSS-only tags: the tag is the block, it never upgrades and adds no role), and the cookie banner becomes a band fixed at the bottom of the window.

  **CSS-only tags.** `<luz-lang-switch>`, `<luz-submenu>` and `<luz-banner>` are styled by `components/lang-switch.css`, `components/submenu.css` and `components/banner.css`; every rule that names a tag has its whole selector inside `:where()`. Their semantics stay on the native elements inside them (the button and `nav[popover]`, the `details`, the `section[aria-labelledby]`), so the accessibility tree is the one the classed markup gave. `<luz-submenu>` is `display: contents`, so the list item keeps its layout; `<luz-banner>` is a block. The old class names no longer do anything.

  **The cookie banner.** `.luz-consent` is now fixed at the bottom of the window, the whole width, at most half its height with its own scroll, under the top layer, so showing it moves nothing. In a window less than 30 rem tall it stays in the flow, where its markup is (first after the skip link), which moves the page when it appears. While it shows, `consent.js` sets its height, rounded up, as `--luz-consent-h` on `:root` (from a ResizeObserver), and the page (`<html>`), `.o-main` and `.luz-sidebar` keep that much room at their end and as scroll padding, so nothing Tab reaches stays under it. None of it applies in print, where the banner is hidden. The confirmation now has a Close button, `[data-luz-consent-close]`: it hides the banner and returns focus to the button that opened it, else the first `[data-luz-consent-open]`, else `<main>`. The confirmation also hides when focus leaves it for the page, and focus stays where it went. Escape still does nothing. `[data-luz-consent-open]` buttons keep their space while hidden, so nothing moves when the script shows them.

  | Was                                                                                            | Now                                                                                                                               |
  | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
  | `<div class="luz-site-lang-switcher">`                                                         | `<luz-lang-switch>` (no class)                                                                                                    |
  | `.luz-site-lang-switcher__button`, `__icon`, `__name`, `__menu`, `__title`, `__list`, `__link` | `.luz-lang-switch__button`, `__icon`, `__name`, `__menu`, `__title`, `__list`, `__link`                                           |
  | `--luz-site-lang-switcher-top` (default `calc(var(--luz-control-lg) + var(--luz-space-xs))`)   | `--luz-lang-switch-top` (default core's `--luz-bar-h`, 1 px more: the bar's border), set on the tag                               |
  | `<details class="luz-site-submenu" name="…">`                                                  | `<luz-submenu><details name="…">…</details></luz-submenu>`                                                                        |
  | `<section class="luz-site-notice" aria-labelledby="…">`                                        | `<luz-banner><section aria-labelledby="…">…</section></luz-banner>`                                                               |
  | `.luz-site-notice--warning`                                                                    | `<luz-banner tone="warning">` (any other value is the plain band)                                                                 |
  | `components/lang-switcher.css`, `components/banners.css`                                       | `components/lang-switch.css`, `components/banner.css` and `components/consent.css`                                                |
  | `.luz-consent` in the flow, above the header                                                   | `.luz-consent` fixed at the bottom of the window (in the flow under 30 rem tall); keep it first after the skip link in the markup |
  | `<p data-luz-consent-done tabindex="-1" hidden>…</p>`                                          | `<div data-luz-consent-done tabindex="-1" hidden><p>…</p><button type="button" data-luz-consent-close>Close</button></div>`       |
  | Docs: `/docs/catalog/lang-switcher/`, `/docs/catalog/notice/`                                  | `/docs/catalog/lang-switch/`, `/docs/catalog/banner/`                                                                             |

- 9f1c747: One stylesheet per component in site, landing and cms, as core already has: each `src/components/<name>.css` is also published as `dist/components/<name>.css` and `<name>.min.css`, in the package's own layer (`luz.catalog`, `luz.landing`, `luz.cms`), exported as `./components/*` (`@luz-ds/landing/components/header.css`). Site's print rules are also published on their own as `dist/print.css` (+ `.min`), exported as `@luz-ds/catalog/print.css`, for a page that loads components one by one; `catalog.css` still contains them. `./css` and `./css/min` stay the bundles.

  `@luz-ds/landing` and `@luz-ds/cms` now take `@luz-ds/catalog` as an optional peer (`peerDependenciesMeta`): their CSS works with `@luz-ds/tokens` and `@luz-ds/core` alone, and site, when you use it, is loaded before them. Tokens and core stay required.

  Core no longer names site's footer: `.o-shell` places its `footer` child across the bottom, as before, and nothing else. Site's footer class is gone (see below); put your footer in a `<footer>` that is a direct child of `.o-shell`.

  **Migration: the rest of site's page classes and exports.**

  | Was                              | Now                                                  |
  | -------------------------------- | ---------------------------------------------------- |
  | `.luz-site-content`              | `.o-container`                                       |
  | `.luz-site-skip-link`            | `.luz-skip-link` (core)                              |
  | `.luz-site-image*`               | `.luz-image*` (core), with no placeholder background |
  | `@luz-ds/catalog/placeholders/*` | removed: the placeholders are no longer published    |

- f8f4a1f: **Breaking.** Site's two scripted pieces drop `site-` from their names, the search becomes one self-contained element, and `catalog.js` becomes a loader that loads each piece's script only on a page that has it.

  **The loader.** `catalog.min.js` no longer bundles the search. It scans the page once and loads `search.min.js` when the page has a `<luz-search>` (on the first pointerdown or focus inside it, on Ctrl+K or ⌘K, or when the browser is idle) and `consent.min.js` when it has a `<luz-consent>` (when the browser is idle, at most a second later, after the search). A page with neither loads neither. Each chunk defines its element once, however many copies of it a page loads, and imports nothing. A Ctrl+K pressed before the search's script has loaded loads it and opens the dialog. If a chunk cannot load, the page stays as it is without JavaScript. There is no MutationObserver: for a `<luz-search>` or `<luz-consent>` added after the page has loaded, import `@luz-ds/catalog/search` or `@luz-ds/catalog/consent` (or the `.min.js` file) yourself.

  **The search slot.** The fallback link and the button now sit inside `<luz-search>`, with the dialog, and share one place: the hidden one keeps its space, so nothing moves when the button takes over. If the reader is on the link at that moment (keyboard focus or a pressed pointer), the swap waits until they leave it. At 768 px and below, next to a `--compact` button, the link shows the magnifier only, 44 by 44 px, its words clipped but still its name. The button and the link use the sans. The `<kbd>` hint is `aria-hidden`.

  **Subresource Integrity.** An `integrity` on `catalog.min.js` does not cover the chunks it loads. To check the chunks too, add an import map with an `integrity` section that lists `search.min.js` and `consent.min.js`, before the first module script (SECURITY.md). A `modulepreload` link with `integrity` is not a guard outside Chromium.

  | Was                                                                                                        | Now                                                                                                                                                               |
  | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `<luz-site-search>` around the dialog; trigger and fallback outside it                                     | `<luz-search>` holding `a.luz-search__fallback`, `button.luz-search__trigger` and `dialog.luz-search`                                                             |
  | `<a data-luz-search-fallback>A–Z index</a>`                                                                | `<a class="luz-search__fallback" data-luz-search-fallback>` with a `svg.luz-search__trigger-icon` and `<span class="luz-search__fallback-label">A–Z index</span>` |
  | `.luz-site-search-trigger`, `--compact`                                                                    | `.luz-search__trigger`, `.luz-search__trigger--compact`                                                                                                           |
  | `.luz-site-search-trigger__icon`, `__label`, `__key`                                                       | `.luz-search__trigger-icon`, `.luz-search__trigger-label`, `.luz-search__trigger-key`                                                                             |
  | `.luz-site-search`, `__body`, `__head`, `__title`, `__close`, `__field`, `__status`, `__results`, `__foot` | `.luz-search`, `.luz-search__body`, `__head`, `__title`, `__close`, `__field`, `__status`, `__results`, `__foot`                                                  |
  | `<luz-site-consent>`, `.luz-site-consent`, `__title`, `__choices`                                          | `<luz-consent>`, `.luz-consent`, `__title`, `__choices`                                                                                                           |
  | `catalog.min.js` bundles the search; `consent.min.js` loaded by its own `<script>`                         | `catalog.min.js` loads `search.min.js` and `consent.min.js` when the page has their element; a page may still load either file on its own                         |
  | Budget row "catalog JS module: consent"                                                                    | "catalog JS lazy chunk: consent" (same file and ceiling), and a new row "catalog JS lazy chunk: search" (2.5 kB)                                                  |

  `[data-luz-search-open]` buttons outside `<luz-search>` still open the dialog and still show only once the search works. Every `data-luz-search*` and `data-luz-label-*` attribute, the index format, the keyboard, `getConsent()` and the `luz:consent` event are unchanged.

- 65efde3: Every package now exports `./classes.json`, the classes, custom properties and `data-luz-*` hooks its CSS and script define, and core and catalog also export `./custom-elements.json`, their custom elements with the attributes each one reads, for editors and AI agents. Both are generated from the built `dist/`, and the Pages site serves a copy of each under `/manifests/<package>/`, beside `llms.txt`, `llms-full.txt` and one example page per component. `pnpm check:ai` regenerates all of them and fails when a file on disk is stale. `luz-check` carries a snapshot of these manifests. No runtime or style change.
- 3d2461e: Each package that ships a tag now ships `dist/custom-elements.json`, a Custom Elements Manifest (schema 2.1.0) for editors and AI agents: core describes `<luz-timeline>`; site describes `<luz-search>`, `<luz-consent>` and the CSS-only `<luz-lang-switch>`, `<luz-submenu>` and `<luz-banner>`, with their attributes, events and the docs page of each. It is exported as `./custom-elements.json` and named in the `customElements` field of `package.json`. It is generated from `@element`, `@attr` and `@fires` lines in the header comment of each source file, and the build fails when they and the code disagree. No runtime or style change.
- 84f5646: First release of LUZ, formerly CAI (its packages were last published as 2.0.0, under another scope). Migration from those packages: install `@luz-ds/*` instead; every old prefix becomes `luz` (classes `.luz-*`, hooks `data-luz-*`, tokens `--luz-*`, elements `<luz-*>`, layers `luz.*`, events `luz:*`, storage keys `luz-*`); the stylesheet and the script are now `luz.css` and `luz.js`. Display preferences stored under the old keys are not read.
- 5fffc0f: Breaking: `@luz-ds/site` is now `@luz-ds/catalog`, the name the home and the docs already gave to level 3. Install `@luz-ds/catalog` and load `catalog.css` / `catalog.min.css` and `catalog.js` / `catalog.min.js` where you loaded the `site.*` files; its subpaths (`/search`, `/consent`, `/mode`, `/css`, `/css/min`, `/print.css`, `/components/*`, `/classes.json`, `/custom-elements.json`) keep their names. The cascade layer is `luz.catalog` instead of `luz.site`, in the order statement every stylesheet repeats (so tokens and core change too). The landing, cms, app and docs packages take `@luz-ds/catalog` as their optional peer. `luz-check` reads the new names and its `load/order` rule says tokens, core, catalog. The docs of the package are at `/docs/catalog/` (was `/docs/site/`). The tags (`<luz-search>`, `<luz-consent>`, `<luz-mode>`, `<luz-lang-switch>`, `<luz-submenu>`, `<luz-banner>`) and their classes do not change.
- 275b991: `<luz-mode>` can pin an hour: `pin(x)` (a phase name or an hour from 0 to 24, `by="clock"` only) keeps Auto at that hour instead of now, and `pinned` reads it. With `remember` the hour is stored under `luz-light`, in minutes of the day, and the stored mode is removed; choosing a mode, or `pin(null)`, unpins it. `preview(null)` returns to the pinned hour when there is one, and `luz-mode:change` carries `pinned` in its `detail`. Auto no longer needs a radio of its own: without one, no radio is checked while Auto is applied.

### Patch Changes

- b06814a: Fixes from the Safari and Firefox reviews. An import map with an `integrity` section is the way to check every lazy chunk in all three engines: `integrity` on a `modulepreload` link is not a guard in Safari and Firefox, only a performance hint, and the "Choose your snippet" page and SECURITY.md now say so and give the map. In Safari, focusing a text field with Tab no longer leaves it under the cookie band: `<luz-consent>` scrolls it back above the band. The timeline's Pause / Play button is no longer rewritten when its text has not changed, so a click on it is not lost in Safari. The site loader starts its idle chunks (search, cookie banner) after the `load` event, so they no longer delay it in Firefox.
- 6175ac8: `dist/classes.json` of a package now ends with `hooks`, the `data-luz-*` attribute names the package's own CSS selects and its script reads or writes (`data-luz-classless`, `data-luz-sort`, `data-luz-spy`…), sorted, when there is at least one. `luz-check` reads them to tell a hook LUZ uses from an attribute it does not. No runtime or style change.
- 423be2f: The peer dependencies on `@luz-ds/*` are `^0.1.0 || ^0.2.0`, so the next release (0.2.0 of tokens, core and catalog) is in range. With `^0.1.0` it was not, and changesets would have taken every dependent to 1.0.0.
- d6b4b29: `<luz-search>` ranks results that match at the same place by the length of the title, not of the title plus its area and keywords, so the page named exactly like the query comes first ("Page head" before "Page header").
