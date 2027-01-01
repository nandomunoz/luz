# LUZ Quick Reference

## Commands

```bash
pnpm dev            # Vite → localhost:5173 (apps/docs/)
pnpm build          # Full build (tokens + core + catalog + check)
pnpm tokens:build   # Regenerate primitives from tokens.json
pnpm core:build     # Sync @luz-ds/core dist/
pnpm catalog:build     # Sync @luz-ds/catalog dist/
pnpm luzcheck:build # Bundle @luz-ds/check into dist/luz-check.js
pnpm lint:css       # Stylelint
pnpm lint:js        # ESLint
```

## Naming Conventions

| Scope          | Prefix   | Example                        |
| -------------- | -------- | ------------------------------ |
| Components     | `.luz-`  | `.luz-btn`, `.luz-card__title` |
| Patterns of a kind of site (catalog) | `.luz-<block>` | `.luz-hero`, `.luz-page-rail` (file `components/hero.css`) |
| Layout objects | `.o-`    | `.o-shell`, `.o-main`          |
| Utilities      | `.u-`    | `.u-hidden`, `.u-sr-only`      |
| Docs           | `.docs-` | `.docs-section`, `.docs-demo`  |
| States         | `.is-`   | `.is-active`, `.is-open`       |
| Tokens         | `--luz-` | `--luz-brand-primary`          |
| Keyframes      | `luz-`   | `@keyframes luz-spin`          |

**BEM:** Modifiers use `--` (`.luz-btn--primary`), elements use `__` (`.luz-card__title`).

## Token Structure

### Primitives
`--luz-{family}-{scale}` — never used in components, only in semantic token definitions.
- Families: `blue`, `gray`, `green`, `red`, `yellow`, `teal`, `purple`
- Scales: 10–100 (10 = lightest, 100 = darkest)

### Semantics (Component Usage)
- Colours: `--luz-surface-*`, `--luz-text-primary|secondary|muted|disabled|on-fill`, `--luz-brand-*`, `--luz-divider`, `--luz-outline`, `--luz-focus-ring`, `--luz-input-*`, `--luz-sidebar-*`, `--luz-code-*`
- Status: `--luz-color-success`, `--luz-color-danger`, `--luz-color-warning`, `--luz-color-info` (each with a `-bg`)

### Scales (Components Use the Steps)
- Type: `--luz-text-xs` (12px), `sm` (14px), `md` (15px), `base` (16px), `lg` (20px), `xl` (25px), `2xl` (31px), `3xl` (39px), `4xl` (49px). The sizes at a 16px root: every step is rem.
- Spacing: `--luz-space-3xs` (2px), `2xs` (4px), `xs` (8px), `sm` (12px), `md` (16px), `lg` (24px), `xl` (32px), `2xl` (48px), `3xl` (64px), `4xl` (96px)
- Radius: `--luz-radius-none`, `--luz-radius-sm`, `--luz-radius-md`, `--luz-radius-full`
- Control heights: `--luz-control-sm` (28px), `md` (36px), `lg` (44px), `xl` (56px); never scaled by a knob (target sizes)
- Shadows: `--luz-shadow-sm`, `-md`, `-lg`

### Size knobs (Set on `:root`, Never Read by a Component)
- `--luz-type-base` (`1rem`), `--luz-type-ratio` (`1.25`), `--luz-space-unit` (`0.25rem`): the three inputs of the type and space scales, in `tokens.json`. Write the lengths in rem so the reader's browser font size keeps working. A knob set on `body` or a section changes nothing: the steps are resolved on `:root`.
- Each derived step has `from` (the plain chain) and, for type, `fromRounded` (the same with `round()` to 1/16 rem, emitted in `@supports (width: round(1px, 1px))`); `value` is the resolved default.
- `--luz-text-body` (a font role, in `tokens.json`): running text, `calc(var(--luz-text-base) * 1.0625)`, 17px at the defaults.

### Theme-Independent Tokens (`tokens.json`)
- Breakpoints (reference values; a media query cannot read them): `--luz-mq-sm` (640), `--luz-mq-md` (768), `--luz-mq-lg` (1024), `--luz-mq-xl` (1280), `--luz-mq-xxl` (1536), `--luz-mq-xxxl` (1920)
- Motion: `--luz-duration-*` (all `0s` under `prefers-reduced-motion: reduce`), `--luz-easing-*`
- Fonts: `--luz-font-heading`, `--luz-font-body` (both the sans where Arabic starts), `--luz-font-ui` (controls and navigation, the sans), `--luz-font-sans|serif|mono`

### Configuration (Core Settings, `settings/_settings.css`)
- Z-index: `--luz-z-base`, `--luz-z-raised`, `--luz-z-overlay`, `--luz-z-sidebar`, `--luz-z-modal`, `--luz-z-toast`
- Layout: `--luz-sidebar-width`, `--luz-content-max`, `--luz-bar-h`, `--luz-scrollbar-size`; field text `--luz-text-control`

## Core Components

**Color mode:** `<luz-theme-mode>` with `.luz-theme-mode__group`, `__legend`, `__option`, `__input`, `__icon`, `__button` (catalog's `<luz-theme-time>` adds `.luz-theme-time__*`)

**Forms:** `.luz-field`, `.luz-input`, `.luz-select-wrap`, `.luz-check-group`, `.luz-toggle`

**Primitives:** `.luz-btn`, `.luz-tag`, `.luz-badge`, `.luz-avatar`, `.luz-progress`

**Containers:** `.luz-alert`, `.luz-toast`, `.luz-card`, `.luz-modal`

**Navigation:** `.luz-tabs`, `.luz-breadcrumb`

**Media:** `.luz-player` (video/audio/MIDI)

**Code:** `.luz-code-block`, `.luz-code-inline`

**Layout Objects:** `.o-shell`, `.o-main`, `.o-container`, `.o-grid`, `.o-stack`

**Utilities:** `.u-hidden`, `.u-sr-only`, `.u-flex`, `.u-text-mono`, `.u-truncate`

## Critical Rules

✓ **Edit `src/`, not `dist/`** — See [DIST-RULES.md](./DIST-RULES.md)

✓ **Never use primitive tokens in components** — only semantics

✓ **Token decimal rule:** Components always use semantic tokens (`--luz-text-primary`), never primitives (`--luz-gray-100`)

✓ **Package boundary:** `tokens` imports from no package, and `core` never from `catalog`

✓ **No runtime dependencies** — See [VANILLA-FIRST.md](./VANILLA-FIRST.md)

## JS Modules (`packages/core/src/`)

`luz.js` is the entry: it re-exports everything below and auto-initializes on load. Each module is also published individually (`@luz-ds/core/theme`, `/clipboard`, `/modal`, `/highlight`, `/player`, `/tabs`, `/utils`, `/midi`, `/table-sort`, `/toast`) and importing it has no side effects until you call its `init*()`.

| Module         | Exports                                                        |
| -------------- | -------------------------------------------------------------- |
| `theme.js`     | `applyTheme`, `applyMode`, `getInitialTheme`, `getStoredTheme`, `getStoredMode`, `initThemeSystem`, `MODES`, `CUSTOM_THEMES` |
| `clipboard.js` | `copyToClipboard`, `initCopyButtons`                           |
| `modal.js`     | `initModals`, `supportsCommands`                               |
| `highlight.js` | `highlightBlock`, `initHighlight`                              |
| `player.js`    | `initSeekbar`, `wrapHTMLMedia`, `bindPlayerUI`, `mountPlayer`, `mountMidiPlayer`, `initPlayers` |
| `tabs.js`      | `activateTab`, `initTabs`                                      |
| `utils.js`     | `formatTime`, `isCustomTheme`, `isValidMode`, `calculateProgress`, `escapeHtml` |
| `midi.js`      | `MidiPlayer`, `MidiParser`, `buildTimeline` (Format 0/1 parser + Web Audio scheduler; lazy-loaded) |
| `table-sort.js` | `initTableSort` (sorts `th[data-luz-sort]` tables; lazy-loaded) |
| `toast.js` | `showToast`, `closeToast` (not in `luz.js`: import it) |

## Standalone CSS Components

Each component ships as its own file in `@luz-ds/core/dist/components/`:

```html
<link rel="stylesheet" href=".../@luz-ds/tokens@0.6.1/dist/luz-tokens.css">
<link rel="stylesheet" href=".../@luz-ds/core@0.6.1/dist/components/button.css">
```

Requires the tokens, loaded first. Each file carries the settings, the reset of its own elements and the rules it shares with the bare element (`scripts/css-pieces.js`); add `base.css` only for the styles of the bare elements.

## File Organization

- **Package source:** `packages/{tokens,core,catalog}/src/` (CSS) and `packages/check/src/` (Node, no CSS)
- **Package dist:** `packages/{tokens,core,catalog}/dist/` and `packages/check/dist/luz-check.js` (generated)
- **Docs app:** pages in `apps/docs/pages/` (front matter + fragment), wrapped by `apps/docs/_layouts/` and `apps/docs/_partials/` through `scripts/docs-site/`; styles in `apps/docs/reference.css` and `elements.css`, on top of catalog's patterns of a documentation site (`.luz-doc-header`, `.luz-page-rail`, `.luz-pager`, `.luz-do-dont` and the others)
- **Shared site app:** `apps/site/` (`header.css`, `header.js`, `theme-light.css`, `_partials/`, `assets/`): what the home page and the docs share; it depends on no other app
- **Landing app:** `apps/landing/` (external consumer)

**See [STRUCTURE.md](./STRUCTURE.md) for full directory layout.**
