---
"@luz-ds/catalog": minor
"@luz-ds/check": patch
---

A new component, `components/choice.css` (`.luz-choice`, with `--full`): one option out of a few, as a row of chips, made of a `<fieldset>` of native radio buttons with the name of the group in its `<legend>`. It is a segmented control or a set of filters with no script and no ARIA: the radio keeps the state, the arrow keys and the form value, and the selected option is the brand fill with a heavier weight, so it does not rest on colour alone. The options wrap instead of scrolling, are 44px high at least, have a dashed edge when disabled, use system colours in forced colors and a heavier edge on paper. `--full` gives every option the same share of the width. It replaces buttons with `role="radio"` and chips that toggle `aria-pressed` for a choice of one. Its page is /docs/catalog/choice/, in English and Spanish, and it fits the app and landing kinds of site. `luz-check` knows its classes.
