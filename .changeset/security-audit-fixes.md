---
"@luz-ds/check": patch
"@luz-ds/tokens": patch
---

`luz-check` reads `<!-->` and `<!--->` as empty comments and ends a comment at `--!>` too, as a browser does, so the markup after them is no longer hidden from its rules; a string or a `url(` never closed in a stylesheet is read in one pass, not once from every quote. `luz-tokens check-contrast` writes the control characters of a stylesheet (ESC, BEL and the rest of C0 and C1) as `\u{hex}` instead of sending them to the terminal.
