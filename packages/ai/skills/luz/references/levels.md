# Which parts of LUZ a site uses

The person does not choose this; you do, from the answers of the first round.

LUZ has three packages, each needing the one before it:

- **Tokens** (`@luz-ds/tokens`): the values only, as CSS variables: colours, spacing, type, radii. No class, no element style.
- **Core** (`@luz-ds/core`): what every page needs. The bare HTML elements styled with no class, the layout objects (`o-*`), the components every page may use, and the small scripts that enhance them.
- **Catalog** (`@luz-ds/catalog`): what a page links on its own, one stylesheet per piece, when it uses it: the navigation, the charts and data views, the patterns of a kind of site, the pieces with a script of their own.

## The rule

Three levels, with the names of the docs (`/docs/get-started/your-own-design/`):

| The person has | Level | Load |
| --- | --- | --- |
| A site of their own whose CSS stays, and wants LUZ's values | Tokens only | The tokens |
| A design of their own that stays, and wants some LUZ pieces | Tokens and the pieces you pick | The tokens, then `components/<name>.css` of core for each piece. It styles no bare element and needs no `base.css`. For the layout objects, the utilities or a catalog piece, load `luz.conditional.css` in place of those files |
| A new site, or a refactor onto LUZ | Everything | Tokens, core (`luz.css`), and the catalog stylesheets of the kind of site |

With a design that stays, never load `luz.css` and then undo it: go down one level. The person's CSS goes outside any layer, where it wins over all of LUZ with no `!important`. The corners, weight, shadow and press of a button are `--luz-btn-radius`, `--luz-btn-weight`, `--luz-btn-shadow`, `--luz-btn-shadow-active` and `--luz-btn-press`.

For a new site the starter page links the stylesheets it uses, and no other: `site new` wrote them. A piece you add brings its own stylesheet, which its file names, and the check says when one is missing (`load/package-missing`) or is linked for nothing (`unused/stylesheet`). Link them after core, in the order the starter page has.

## Refactoring a site onto LUZ

Do it page by page and say what changed and what is left. Keep the old CSS under a lower layer so it cannot win by order, and list every `!important`: those still win. Search the scripts and templates for a class before removing it. Never delete the old framework or its files without the person's yes for that step.
