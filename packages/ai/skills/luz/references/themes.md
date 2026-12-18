# The look of the site

The person chooses the look in the first round, and the plan names it. Vejer is LUZ's own and the default: nothing to link and no attribute. The others are opt-in files of `@luz-ds/tokens`.

## The looks

- `vejer` (default): warm surfaces, a serif for running text, sky-blue actions.
- `oslo`: a pale tinted page, white cards, a dark header and sidebar, one action colour, rounded system type. Tones: `azul` (default), a navy header and a blue action; `granate`, a wine header and a deep red action. A tone is one look in two colours; the person picks one for the whole page.

## What the script writes

`site new` (and `new` and `magic`) take `--theme oslo` (with `--tone azul | granate`, `azul` when it is left out). With neither, the page is Vejer. `--tone` without its theme is an error.

- For `oslo`: `data-theme` and `data-tone` on `<html>`, and in the `<head>`, after the tokens and before core, the stylesheet of the theme and the small script of `@luz-ds/core` that writes `data-mode` from the visitor's system before the first paint (the starter has no colour switch, and without the script the theme stays light).
- The versions and the addresses are in the page the script wrote: take the lines from there, never from memory.

## Working on a page that has one

- Keep the attributes of `<html>` and the lines of the head. A sample page you copy into the site (the landing with a service) has none: keep the ones the starter page had.
- Use the same tokens as with the default look (`references/design.md`). The theme changes their values, never the markup: no class of its own and no colour typed in the page.
- The three modes are the theme's: light, dark and high contrast. High contrast is one for both tones.
- A brand of its own is not a tone: it is a theme made with the luz-theme skill.
- Look at the page in light and in dark with `shot` before you say it is done: the page follows the visitor's system.
