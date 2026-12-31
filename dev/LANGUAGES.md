# LUZ recipes: languages and translations

Moved out of [AGENTS.md](../AGENTS.md) so the file every session loads stays short. The same rules, unchanged. The register, the glossary and the owner's review checklist are in [TRANSLATING.md](./TRANSLATING.md).

## Adding a language to the home page

The home page's text is not in `apps/landing/index.html`: the template says `{{t:key}}` (escaped text) or `{{html:key}}` (trusted inline HTML: only `<a href>`, `<code>`, `<span>`, `<strong>`, `<em>`, with `class`, `href`, `lang`, `data-count`), and the strings live in one flat catalog per language, `apps/landing/i18n/<code>.json`. The shared partials it includes (`header`, `site-links`) use the same keys; the docs render them with the catalog of their language (the home's, plus `apps/docs/i18n/<code>/strings.json`). `{{lang}}`, `{{dir}}`, `{{home}}`, `{{alternates}}`, `{{langswitch}}` (the header's switch) and `{{langlinks}}` (the footer's list of the languages) are written by the generator (`scripts/docs-site/i18n.js`), and `{{version}}` is the version of `packages/core/package.json` (the CDN snippet and the footer): never type a version.

A count in the copy is never typed either: a catalog value says `{n:components}`, `{n:objects}`, `{n:primitives}` or `{n:semantic}` ("{n:components} components"), and the build writes the number from the packages (`siteNumbers()` in `scripts/docs-site/i18n.js`: the stylesheets of `packages/core/src/components`, the `.o-*` blocks of `objects/_objects.css`, the colour steps of `tokens.json`, the tokens of the light block of `semantic.css`). Keep the same `{n:…}` in every language, written in its place in the sentence; an unknown name fails the build with the catalog's `file:line`. `{n}`, `{mode}` and the other single-word placeholders are the scripts' own and are left as written.

The build is the test here: it fails on a missing or extra key.

1. Add a row to `apps/landing/i18n/locales.json`: `{ "code": "fr", "name": "Français", "dir": "ltr", "route": "/fr/" }` (the name in that language; `route` is `/<code>/`; the first row is the default, at `/`).
2. Copy `en.json` to `fr.json` and translate every value. Keep `{n}`, `{mode}`, `{n:components}`… as they are, and the markup of the HTML keys.
3. Run `pnpm test:unit` and `pnpm check:strings`, then `pnpm pages:build`. Nothing else: the route, the build entry, the switcher, the alternates and the link check follow the registry.

The build fails with `file:line` on a key a template uses that a catalog lacks, on a catalog that misses a key of `en.json` or has one it does not, and on a key no template uses. Links from the home into the docs go to the docs of their language (`/es/docs/`) once `apps/docs/i18n/<code>/` exists, and say `hreflang="en"` until then; the entries of a page that is not translated are English (`lang="en"` on their lists). A language core's i18n does not ship (Arabic) still gets the scripts' strings in its own language: the landing's `<body>` carries `data-luz-label-*` from the catalog. For a right-to-left language check the page at 320 px; for a script ET Book lacks, add its `lang` value to `--luz-font-heading` and `--luz-font-body` in the `role` group of `packages/tokens/tokens.json` (the build writes the `:where(:lang())` rule), as Arabic has.

## Adding a language to core's scripts

A language for the text core's scripts write (`t()`) is one JSON file, `packages/core/src/i18n/<code>.json`, never a JavaScript file: `pnpm core:build` validates it and writes `dist/i18n-<code>.js` itself, so the module a page runs is never bytes a contributor wrote. `<code>` is the primary language subtag (two or three letters). English stays in `i18n.js`; every other language is a lazy chunk that `loadLocales()` fetches for the pages that declare it.

1. Copy `packages/core/src/i18n/es.json` to `i18n/<code>.json` and translate the values. The optional `$header` object (language, `author` and `reviewer` as GitHub handles, never an e-mail) never reaches the module.
2. Add `<code>: () => import("./i18n-<code>.js")` to the literal `files` map in `packages/core/src/i18n.js`.
3. Add the row `core JS lazy chunk: i18n-<code>` to `budgets.json` and to the table of PRINCIPLES.md §8, and the file to `scripts/docs-site/snippets.js` (`FILES.core.chunks` and a `CHUNK_WHEN` line).
4. Run `pnpm core:build`, `node scripts/check-pack.js --update` and `pnpm check:size`, then `pnpm test:unit` and `pnpm check:strings`. Add a changeset (`"@luz-ds/core": minor`).
5. For a right-to-left language, put it in a page with `dir="rtl"` and check it at 320 px.

The rules of a value, which the build enforces:

- The keys are exactly those of `en`, and every value keeps the `{placeholders}` of its English key, no more and no fewer.
- A value is at most 3 x the English value + 40 characters.
- No `://`, `www.` or `@` (an address is markup, not a translation), no `<` or `&` (strings are written with `textContent`), no raw U+2028 or U+2029 and no bidi override (U+202A to U+202E).
- In a right-to-left language, `{column}`, `{mode}` and `{lang}` sit in an isolate (U+2066 to U+2068 before, U+2069 after): the isolates are the only bidi controls allowed.

Say in the pull request that a language for core does not translate `<luz-search>` or `<luz-cookie-consent>`: their text is markup and `data-luz-label-*` (EX-005). A machine translation is not accepted without a reader of the language who says so.

## Adding a language to the docs

A language has docs when its folder exists: `apps/docs/i18n/<code>/` (the opt-in). It is a language of the home's registry, so add it there first (`apps/landing/i18n/locales.json`, as in "Adding a language to the home page"). The docs then render `/<code>/docs/…` for every English page; a page with no translation is shown in English inside the translated chrome.

1. Create `apps/docs/i18n/<code>/strings.json`: one flat catalog of the chrome (the same rules as the home's catalogs: keys `[a-z0-9.-]`, the same `{placeholders}`, the plural categories of the language). The keys are those of `apps/docs/i18n/en/strings.json` (the reference) plus the ones derived from `apps/docs/site.json` (`area.<id>`, `group.<area>.<group>`, `essential.<slug>`), and none that the home's catalog of the same language already has. The build fails with `file:line` on a missing or extra key, a changed placeholder and a key no template uses.
2. Spanish gets the strings core's scripts write from core (`loadLocales()`). A language core does not ship (Arabic) gets them from a JSON the app owns, `apps/docs/locale-scripts/<code>.json`, with exactly the keys and `{placeholders}` of `en` in `packages/core/src/i18n.js`: `apps/docs/reference.js` fetches it on a page in that language and calls `registerLocale()` with it. Delete the file when core ships the language.
3. Write the glossary terms of the language in `apps/docs/i18n/glossary.json` (see `dev/TRANSLATING.md`), then translate the pages one by one ("Translating a docs page"). Nothing else changes: the routes, the switcher, the alternates, the search index and `index.md` follow the folder.
4. Run `pnpm test:unit`, `pnpm check:strings` (a file under the folder is read in its language), `pnpm check:i18n` and `pnpm pages:build`. For a right-to-left language check a long page, the A–Z index and a table page at 320 px, and that the code blocks stay left to right. Add a changeset.

## Translating a docs page

A translation is one file in `apps/docs/i18n/<code>/pages/`, under the same path as the English page in `apps/docs/pages/` (`get-started/index.html` for `get-started/index.html`). It starts with the same `<!-- luz:page … -->` comment, with these keys only: `title`, `description`, `keywords` (optional), `source`, `reviewed` and `reviewer`. Everything else (`area`, `order`, `group`, `files`, `module`, `toc`, `lead`, `generate`) comes from the English page, so the structure cannot drift. A translation with no English page (an orphan) fails the build.

- `source` is the first 12 hex of the SHA-256 of the English body, with white space collapsed to single spaces and trimmed (`sourceHash()` in `scripts/docs-site/docs-i18n.js`; `pnpm check:i18n` prints the right one).
- What stays English: the text of every `<pre>` and `<code>` (and `<kbd>`, `<samp>`, `<var>`), byte for byte; the ids, the heading levels, the link targets, the classes and attributes (the text of `alt`, `title`, `aria-label` and the `data-label`-like attributes aside). Every figure of the English page must appear in the translation, in any order, with the language's separators. The parity test (`tests/docs-i18n-pages.test.js`) fails at the commit on any of them, with `file:line`. Demos stay English in a translation: the generator marks them `lang="en"` (and `dir="ltr"` in a right-to-left page), and `pnpm check:strings` does not read the strings inside them.
- The machine-translation rule for the docs: an agent's translation is published with `reviewed: false` and its notice ("This translation is pending review", in the page's language). The flag changes only when a named person has read the page: `reviewed: true` with `reviewer: <GitHub handle>`, committed as `docs(<code>): review <page>`. A `reviewer` without `reviewed: true`, or `reviewed: true` without a `reviewer`, is an error. The rule for core's own language files (above) is not changed.
- An edit of the English page makes `source` stale. `pnpm check:i18n` lists every stale page (and every unreviewed, orphan or invalid one) and exits 0; `pnpm check:i18n --strict` exits 1 on a stale or orphan page, and `scripts/qa-release.js` runs it, so a stale translation blocks a release, not a commit. Translate the change, then set the new `source`.
- The register, the glossary and the owner's review checklist are in `dev/TRANSLATING.md`.
