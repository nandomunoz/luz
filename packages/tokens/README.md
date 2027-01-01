# @luz-ds/tokens

Design tokens and self-hosted web fonts for the LUZ Design System.

> **Beta.** The tokens, components and patterns work and are tested, but names, classes and behavior can still change before the stable release. Pin an exact version and read the changelog before you upgrade.

This is the base layer and works on its own: it has no dependencies. `@luz-ds/core` and `@luz-ds/catalog` build on it.

## Installation

```bash
npm install @luz-ds/tokens
```

## Usage

### Via npm/bundler

```js
import '@luz-ds/tokens'
```

### Via CDN (jsDelivr)

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@luz-ds/tokens@0.6.1/dist/luz-tokens.min.css">
```

Loading LUZ from a CDN sends your visitors' IP addresses to the CDN. If you do not want that, install from npm and serve the files from your own server.

## Package exports

- **`.`**, **`./css`** → `luz-tokens.css` — fonts + primitives + semantic tokens (`./css/min` for the minified twin); also `./luz-tokens.css` and `./luz-tokens.min.css`
- **`./tokens.css`** → primitives + semantic tokens, without any `@font-face` (bring your own fonts)
- **`./fonts.css`** → the `@font-face` declarations only
- **`./tokens.json`** → the primitives source, for tooling
- **`./dtcg`** → `luz-tokens.dtcg.json` — primitives and semantic tokens in the W3C Design Tokens (DTCG) format, for Figma and other design tools. Two groups, one per collection: `primitives` (one mode) and `semantic` (modes Light, Dark and High contrast in `$extensions.mode`, `$value` is Light). Semantic tokens are aliases of primitives where the CSS uses a primitive. Names: drop `--luz-`; the first segment is the group, the rest is the name (`--luz-surface-page` ↔ `surface/page`; `--luz-surface` is `surface/$root`)
- **`./fonts/*`** → the woff2 files

## Check your own colors

`luz-tokens check-contrast` reads the `--luz-*` overrides of your stylesheet, puts them over LUZ's tokens as the browser would, and measures the pairs LUZ promises to keep readable (WCAG 2.x: 4.5:1 for text, 3:1 for disabled text, focus rings, field borders and icons) in light, dark, high contrast and every `[data-theme]` you define. It needs Node 20 or later and has no dependencies.

```bash
npx @luz-ds/tokens@0.6.1 check-contrast my-theme.css
npx @luz-ds/tokens@0.6.1 check-contrast base.css my-theme.css --json
```

Exit code `0` when every pair passes, `1` when one fails or a color could not be read, `2` for a usage or file error. What it reads, and what it reports as not read, is on [the contrast page of the docs](https://luzds.com/docs/tokens/contrast/).

## What's included

- **Primitives** (Layer 1): Color scales, spacing, typography, shadows, radius tokens, the font roles (`--luz-font-heading`, `--luz-font-body`, `--luz-font-ui`, `--luz-text-body`), breakpoints (`--luz-mq-*`) and motion (`--luz-duration-*`, `--luz-easing-*`) — generated from `tokens.json`. Under `prefers-reduced-motion: reduce` every duration is `0s`, so a page with tokens alone loses its motion too. The colour scales are LUZ's own palette, computed in OKLCH (one lightness curve for every family, so a step number means the same contrast in every colour)
- **Semantic tokens** (Layer 2): the default look, Vejer, in the light, dark and high-contrast color modes — source in `src/semantic.css`
- **One self-hosted font**, MIT licensed: ET Book (serif, for running text and headings), included in `luz-tokens.css`
- **System font stacks** for sans and mono, so controls, labels, tables and code download nothing

## CSS Custom Properties

All tokens are available as CSS custom properties (CSS variables) scoped to `:root`:

```css
/* Color primitives */
--luz-blue-10, --luz-blue-20, ...
--luz-gray-10, --luz-gray-20, ...

/* Semantic (light theme by default) */
--luz-text-primary
--luz-surface
--luz-divider
--luz-brand-primary
```

Base color modes are activated via `data-theme` on `<html>`:

```html
<html data-theme="light">
<html data-theme="dark">
<html data-theme="high-contrast">
```

With no `data-theme` and no `data-mode`, the page follows the system, with no script: dark under `prefers-color-scheme: dark`, high contrast under `prefers-contrast: more` (which wins), light otherwise. Add `data-theme="light"` to `<html>` to keep a page light whatever the device says.

The default look is Vejer. One opt-in theme, oslo, is in `@luz-ds/tokens/themes/oslo.css` (a pale tinted page, white cards, one action colour, the system rounded face): link it after the tokens and set `data-theme="oslo"`, with `data-tone="azul"` (the default) or `"granate"`. A theme of your own sets `data-theme="<theme-name>"` and uses `data-mode` for its luminosity variants (start from `@luz-ds/core/themes/_template.css`):

```html
<html data-theme="my-brand" data-mode="dark">
```

## Sizes

Three tokens set the size of the whole type and space scales. Set them on `:root`, in CSS of your own that is not inside a layer, and write the lengths in rem so the reader's browser font size keeps working:

```css
:root {
  --luz-type-base: 1.125rem; /* default 1rem: the size of --luz-text-base */
  --luz-type-ratio: 1.2;     /* default 1.25: the multiple between two steps */
  --luz-space-unit: 0.1875rem; /* default 0.25rem: the 4px grid of --luz-space-* */
}
```

Every `--luz-text-*` and `--luz-space-*` step is computed from them. At the defaults the sizes are the same as before the knobs existed. A knob set on `body` or on a section changes nothing: the steps are resolved on `:root`. Components read the steps, never the knobs. The page [Make it yours](https://luzds.com/docs/get-started/make-it-yours/) has the tested ranges and a table of presets.

## Fonts

`luz-tokens.css` includes the `@font-face` declarations for ET Book. The files ship in `dist/fonts/` next to the stylesheet, so they load with no extra setup from npm and from a CDN.

To use your own fonts, load `tokens.css` instead and set `--luz-font-sans`, `--luz-font-serif` and `--luz-font-mono`.

ET Book ships roman, italic, semi-bold and bold. Sans and mono are system stacks, so every weight the platform font has is available:

- `--luz-font-sans`: `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`
- `--luz-font-mono`: `ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace`

`@luz-ds/core` ships no fonts. The serif for running text and headings is set here, through `--luz-font-body` and `--luz-font-heading`, using this ET Book; where Arabic starts (`lang="ar"` on the page or on a block) both take the sans, since ET Book has no Arabic letters, unless your theme sets them on the root of the page. Controls and navigation read `--luz-font-ui`, the sans by default: set it to give them your typeface.

<!-- luz:ai-agents:start -->
## For AI agents

`@luz-ds/tokens` 0.6.1 is in beta: any release may break anything. Read the breaking changes below before you update, and use only what the files under "Read first" list.

### Breaking changes

No breaking changes in 0.6.1.

Coming from an older version, read every line above yours. To know which of them touch the project, ask the person first; with their yes, run `npx @luz-ds/ai@latest upgrade`, which only reads: https://luzds.com/docs/get-started/upgrade/

- **0.5.0**: The sidebar is the colour of the page in light, in high contrast and in… **Breaking:** in light and in high contrast `.luz-sidebar` is no longer a dark panel. To keep it dark, set the `--luz-sidebar-*` tokens in your own CSS, with the values they had in `@luz-ds/tokens` 0.4.1.
- **0.4.0**: The default color mode now follows the system, with no script. **Breaking:** a page that names no mode can come out dark, or in high contrast, where it was always light. To keep it light, write `<html data-theme="light">`.
- **0.4.0**: **Breaking:** the Auto of `<luz-theme-time>` no longer follows the hour of the day: it follows the system, as core's `<luz-theme-mode>` does. The time of day is now a choice the reader makes: the slider of `variant="bar"`, a moment option (`show="moments"`) or `pin(hour)` set a…
- **0.3.0**: The patterns of a landing page, a blog, a web application and a documentation site are components of `@luz-ds/catalog` now, one stylesheet each.
- **0.3.0**: The navbar, the sidebar (with its brand and `.luz-nav-toggle`), the terminal and the timeline (`<luz-timeline>`)… **Breaking** for whoever imports their scripts or loads core's `luz.css` and expects them in it. The classes, the markup, the attributes and the look are the same.

Older versions: https://github.com/nandomunoz/luz/blob/main/packages/tokens/CHANGELOG.md

### Read first

1. `dist/classes.json` in this package: the classes and custom properties its CSS defines. Write only those.
2. https://luzds.com/llms.txt: the index of the documentation, short enough for a small context.
3. https://luzds.com/llms-full.txt: the same pages in full.
4. https://luzds.com/examples/: one standalone page of markup for each component and pattern.

### Load order

`@luz-ds/tokens` needs no other LUZ package: load it first.

### Check what you write

Run `npx @luz-ds/check@0.5.1 <files>` on every HTML and CSS file you write, and fix what it reports. To add the accessibility reviewer to the project, ask the person first; with their yes, run `npx @luz-ds/ai@latest add luz-agent-accessibility --for claude` (`--dry-run` shows it first, and it never overwrites a file that exists).

If the project has a `package.json` and no `@luz-ds/check` in it, propose the check as a tool of the project: `npm install --save-dev @luz-ds/check` and the script `"check:luz": "luz-check src"`, with the folder of its sources. Add them only when the person says yes.

<!-- luz:ai-agents:end -->

## License

MIT, fonts included. Every bundled font is under the MIT License only, and its notice ships in `dist/fonts/LICENSE-*.txt`:

- ET Book — Copyright (c) 2015 Dmitry Krasny, Bonnie Scranton, Edward Tufte
