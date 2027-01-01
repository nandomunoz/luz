---
"@luz-ds/core": patch
"@luz-ds/check": patch
---

A bare `dialog` and `.luz-modal` have their `vh` line before `dvh` again. 0.5.0 took both lines out, so in a browser with no `dvh` (Chrome before 108, Firefox before 101, Safari before 15.4) the modal did not fill a small screen and the dialog had no height limit of its own. Nothing changes in a newer browser. The two lines cost 8 B of `luz.min.css` gzipped. The stylesheet is at its size ceiling, a warning for now, and they are worth it: a dialog taller than the window cannot be used.
