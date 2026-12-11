---
"@luz-ds/catalog": minor
"@luz-ds/check": patch
---

`<luz-submenu>`: a link may carry a description under its title, for a menu of tools or of kinds of product. Write `<a class="luz-navbar__link"><strong>Title</strong> <span>One line</span></a>` (the second child may be a `<small>`): no class, no script. The link becomes two lines, the title in core's semibold and the description a step smaller (`--luz-text-sm`) in `--luz-text-secondary`, so the two are told apart by weight and size and not by colour alone; it stays one target, 44px high at least, with the same focus ring and the same chevron on the button. In the box from 769px the row of every link now fills its width, so the hover surface runs from edge to edge as in core's dropdown. One column: a group with many links is a page, not a larger box. The description is part of the link's name, so it is read with the title. About 0.1 kB gzipped. The Submenu page says it in English and Spanish.
