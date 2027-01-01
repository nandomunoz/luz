---
"@luz-ds/core": minor
"@luz-ds/check": patch
---

Three small pieces that applications were making by hand:

- `.luz-btn--icon`, a square button whose only content is an icon, in every variant and size (36, 44 and 56 px). With `aria-pressed="true"` it has a bar under the icon, so the state is not only a color. Its name is text in a `.u-sr-only` span.
- `@luz-ds/core/toast`, a module that shows the `.luz-toast` you already had: `showToast("Draft saved.", { kind: "Saved" })` and `closeToast(toast)`. It writes text, never HTML, in a live region that is there before the message; it goes after 6 seconds, waits while the pointer or the focus is on it, and stays when it is an error or has an action. `luz.js` does not load it: import it where you use it. The new class `.luz-toast-region` places the toasts in the bottom start corner.
- The mixed state of a checkbox (`indeterminate`) in `.luz-check-item`: a filled box with a dash, also in forced colors and on paper. Before, it looked not ticked. On paper, a ticked box keeps its edge too.

A new string for the scripts, `dismiss` ("Dismiss notification"), in English and Spanish: if you register a language of your own, add it, or the close button of a toast is named in English.

Core's CSS goes over its ceiling of 11.5 kB (a warning): the three pieces are what any page of an application needs, not one kind of site, so they belong in core, and they add about 0.2 kB. `@luz-ds/check` ships the refreshed core manifest.
