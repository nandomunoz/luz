# The tokens of a theme

What goes in the file, from the small template that `@luz-ds/core` ships (`dist/themes/_template-small.css`). Read the template itself for the exact names: this page says what each part is for.

## The one block

One selector, `[data-theme="my-brand"]` with a `:where(:not(…))` that leaves high contrast to LUZ. `light-dark(<light>, <dark>)` writes both modes of a colour.

| Part | What is in it | What to do |
| --- | --- | --- |
| 1. Yours, neutrals | `--luz-surface-page`, `--luz-surface`, `--luz-text-primary`, `--luz-text-secondary`, `--luz-divider` | Change them for a brand with neutrals of its own |
| 1. Yours, colour | `--luz-brand-primary` (links, as text), `--luz-brand-fill` (the main button), `--luz-text-on-fill` (the text on it) | Change them for the brand colour |
| 2. Derived | Hover and pressed tones, borders, fields, focus ring, sidebar, the track and grid of a chart | Leave it, or write a colour in place of one formula |
| 3. LUZ's own | Status, code syntax, chart series, shadows | Leave it, unless the brand has its own |

- **Only one mode:** plain colours in part 1, `color-scheme: light` or `dark` in the block, and `data-mode` with the same word on `<html>`.
- **One token in one mode of a theme that is already there:** a rule after its file, `[data-theme="name"][data-mode="dark"] { … }`. Never copy its long selectors.
- **Every token of every mode by hand, or browsers without `light-dark()`:** the full template, `_template.css`, with three blocks. Never delete a token from a block to "inherit" it: a token left out of the dark block takes the light value.

## Optional

Fonts (`--luz-font-body`, `--luz-font-heading`, `--luz-font-ui`, `--luz-font-serif`), corners (`--luz-radius-sm`, `--luz-radius-md`) and shadows (`--luz-shadow-sm`, `-md`, `-lg`). A font for a script ET Book lacks (Arabic, for one) goes in the stack with its own `lang` rule in the person's CSS.

## How the brand maps

- The brand colour is the **fill of the main action**, and the text on it must reach 4.5:1: white or black, whichever does.
- The same colour is rarely right as **text on the page**: a lighter or darker step may be needed for links, in each mode.
- **Dark mode is not the inverse of light.** Pick the surfaces first (dark, not black), then the text, then the brand step that reads on them.
- **High contrast is for the people who need it:** black on white (and the reverse), borders at full strength, no tints. The theme leaves it to LUZ. Write a `[data-mode="high-contrast"]` block only when the person asks for one.

## What a theme never does

Change a primitive, change a component's CSS, name a class of LUZ, add a token LUZ does not read, or turn off a focus ring.
