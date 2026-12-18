---
"@luz-ds/tokens": minor
"@luz-ds/core": minor
"@luz-ds/catalog": minor
"@luz-ds/check": patch
---

An opt-in theme, oslo, in `@luz-ds/tokens/themes/oslo.css` (+ `.min.css`, layer `luz.themes`; not part of `luz-tokens.css` or `luz.css`). Set `<html data-theme="oslo" data-tone="azul">` (azul is the default tone; `granate` is the other) with `data-mode` for light, dark and high contrast, or leave the mode to `<luz-theme-mode>`. It is a pale tinted page, white cards, a dark sidebar, one action colour, tinted soft shadows, the system rounded face (`ui-rounded`, no font loaded) and green, amber and red for status only; one high contrast for both tones, black on white with borders and the very dark shade of the tone for actions. `luz-tokens check-contrast` reads `data-tone` and measures it in two tones by three modes (WCAG AA 4.5:1 and 3:1). Vejer stays the default. Its pages are /docs/themes/ and /docs/themes/oslo/, in English and Spanish.
