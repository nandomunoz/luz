# LUZ Design System — agent context

**See [PRINCIPLES.md](./PRINCIPLES.md) for the principles and red lines every change must respect, [DESIGN.md](./DESIGN.md) for the design rules of how the published system looks, [VANILLA-FIRST.md](./dev/VANILLA-FIRST.md) for architectural principles, [STRUCTURE.md](./dev/STRUCTURE.md) for directory layout, and [QUICK-REFERENCE.md](./dev/QUICK-REFERENCE.md) for naming, tokens, and commands.**

**The manifesto** ([MANIFESTO.md](./MANIFESTO.md), published at `/manifesto/`): how LUZ is built, not rules for what is built with it. Every change keeps to it:

1. **Lightweight.** Zero dependencies, more optimization.
2. **Accessible, always.** Accessibility is not optional in a starting point.
3. **Native first.** The standard is the path, and the browser the means.
4. **AI is the means, not the end.** AI helps, but does not decide for us.
5. **Keep it simple.** If it needs explaining, it is not simple yet.

The page is `apps/site/manifesto/index.html` (English, Spanish and Arabic, a switch with no script), served as it is by `scripts/docs-site/manifesto.js`; a change to a point changes MANIFESTO.md and the page together (`tests/manifesto-page.test.js`).

---

## Critical Implementation Rules

### 1. `dist/` is generated, never edited directly

See [DIST-RULES.md](./dev/DIST-RULES.md) for full regeneration steps.

### 2. `docs/` is the generated GitHub Pages site

`docs/` at the repo root is the output of `pnpm pages:build` (Vite, `--mode pages`, relative URLs). It is git-ignored, like `dist/`: `.github/workflows/pages.yml` builds it from the sources on every push to `main` and deploys it to GitHub Pages (Settings > Pages > Source is "GitHub Actions"), and the CI of a pull request builds it too, so a broken page or link fails there. Never edit it by hand: change `apps/` or `packages/`, and run `pnpm pages:build` to look at the result; there is nothing to commit.

### 3. Everything published or served is MIT, and only MIT

Every file a package ships and every file the Pages site serves (code, fonts, icons, images, audio, examples) has the repository's licence (MIT) as its only licence (PRINCIPLES.md red line 13). Dual-licensed work is not accepted, even when MIT is one of the options, and neither is OFL or Creative Commons. Third-party MIT work keeps its notice next to it; a font's is `LICENSE-<Font>.txt` (`pnpm check:pack` enforces it). Sans and mono use the system stacks; prefer them to bundling a face.

### 4. Three levels of rules

PRINCIPLES.md has red lines (`RL-n`: no exception in code, and only the owner amends one, with a date and a changeset) and strong rules (`SR-n`). A strong rule may be broken only with a `luz-exception: EX-nnn` comment next to the code and a row in [EXCEPTIONS.md](./EXCEPTIONS.md); `pnpm check:exceptions` keeps them in step. [DESIGN.md](./DESIGN.md) has the design rules (`DR-n`) of how tokens, core and catalog look; a design rule is broken only with the reason written next to it in DESIGN.md, never with a `luz-exception` comment or a row in EXCEPTIONS.md, and `ux-designer` runs their "Look at" lines at the end of a visual batch. Size ceilings in `budgets.json` are a red line: never raise one. `@luz-ds/catalog` has no weight limit (owner, 2026-11-02): `check:size` reports its sizes and never fails on them; tokens and core keep their ceilings. The ceilings of `core CSS` and `core conditional CSS` are warnings (owner, 2026-12-31): a piece goes to core or catalog by what it is for, never by the bytes left, and going over one needs its reason in the changeset; the numbers stay, and every other ceiling of tokens, core's scripts and check is hard. The ceilings of the docs pages, `llms.txt` and `llms-full.txt`, and the debug page are warnings for now (owner, 2026-11-02: `"warn": true` in `budgets.json`; `check:size` prints them with `!` and does not fail, to optimise later); the numbers stay as targets, never raised.

### 5. Tests first

Every change to `packages/`, `apps/` or `scripts/` is committed as a test that fails without it (PRINCIPLES.md SR-9): commit it red (`test: …`), then the change that makes it green. Explore first: prototype in the working tree without a test, and write the test once the shape is settled, before the first commit. Prove it red on the base (a worktree, never `git stash`) and green with the change, then make the two commits. A bug fix is committed with the test that reproduces it. The "Test first" step of each recipe is the first commit, not the first thing you type. See [TESTING.md](./dev/TESTING.md).

### 6. Browsers

Test runs use `--project=chromium --project=chromium-nojs`. The `firefox` and `webkit` Playwright projects run the whole suite once a week in CI, report only (`.github/workflows/browsers-weekly.yml`, never on a pull request or a push); what a red run finds goes to an issue or the review record. The Safari and Firefox reviews are run by the maintainer before a release; the record is [BROWSER-REVIEWS.md](./dev/BROWSER-REVIEWS.md). They are a reminder before a release, not a gate: what a machine can check is automated in CI, and what only a person can check (a real Safari, a screen reader by hand, a reading of a translation) is shown as a warning, never as a blocking step (VERSIONING.md, "What blocks a release").

### 7. A pull request has its verdict in 30 minutes

From the last push of a pull request to `main`, every required check is green or red within 30 minutes (PRINCIPLES.md SR-10): the whole Playwright suite runs in shards (`ui-tests.yml`), every job has a `timeout-minutes` of 25 at most, and a red check is never merged. When the summary warns that the slowest shard passed 20 minutes, add shards; never drop a check or skip a test to fit. Merging needs only green CI: the security audit and the Safari and Firefox reviews are made before a release to npm. See [TESTING.md](./dev/TESTING.md).

### 8. A script before an agent

What a plain script can do is a script, not a task for an AI agent: running checks and summarising their failures, counting stale rows, checking licences, reading CI logs. It is Node with no dependency, in `scripts/` (or a workflow step), so it runs the same on Linux, macOS, Windows and the CI; it finishes in under a minute on a laptop, and a slow one runs in CI on a schedule or after a merge, never in the 30 minutes of a pull request. An agent is for judgement: reviewing, writing, deciding whether a failure is real. Each agent in `.claude/agents/` uses the cheapest model that does its job: Haiku for mechanical work (`test-runner`, `chore-runner`), Sonnet for writing and review, Opus only for security and prompt injection.

---

## JS in `packages/core/src/`

Vanilla JS, ES modules; JavaScript only enhances what the browser already does. One module per concern, all re-exported (and auto-initialized) by the `luz.js` entry; importing a single module has no side effects until you call its `init*()`. The modules, their exports and the published subpaths (`@luz-ds/core/theme`, `/tabs`, `/i18n/<code>`, …) are in [dev/CORE-JS.md](./dev/CORE-JS.md): read it before touching `packages/core/src/*.js`.

---

## Vite config and the docs site generator

The docs and the Pages site are generated from `apps/docs/pages/` by `scripts/docs-site/` (no route is listed by hand), and a page is a fragment with front matter in a leading `<!-- luz:page -->` comment. Links between pages are root-absolute with a trailing slash; the build fails on a broken one. The generator, the layouts and partials (`apps/site/_partials`, `apps/docs/_partials`; the shared header is `apps/site/header.js`), search, the files for AI agents (`llms.txt`, `scripts/docs-site/ai.js`), the languages of the home page and of the docs, the colour mode and the docs app are in [dev/DOCS-SITE.md](./dev/DOCS-SITE.md): read it before touching `scripts/docs-site/`, `apps/` or a docs page.

### The luz skill's sources

The presets of each kind of site (`packages/ai/src/kinds/<kind>.md`), the stacks (`stacks.json`) and the base of the starter pages (`starter.json`) are text addressed to an LLM: `scripts/build-ai-facts.js` writes the starter pages and the references of the skill from them, and a version, a class, an element or a CDN link in them is never typed (the packages say it). There are no prompts for AI to paste any more: the way in is the skill, `/luz`, and its documentation, `/docs/ai/`. Every change to `packages/ai/src/`, to `packages/ai/skills/luz/` (SKILL.md, the references and the assets) or to a text an assistant is told to follow also needs the SAFE verdict of `prompt-injection-auditor` on the diff, written in the pull request, before it is merged.

---

## Package layering

`tokens` is standalone; `core` requires `tokens`; `catalog` requires `core` and `tokens`. There are no packages for one kind of site: landing, cms, app and docs were four, and their patterns are catalog components now. The rule between core and catalog: core is what every page needs and fits in `luz.css`; what a page links on its own when it uses it (the charts, the data views, the navigation, the pieces with JS or an identity of their own) is catalog. What a piece is for decides, not the bytes left under a ceiling. A piece goes in `catalog` when it acts for the site as a whole (it searches the site, asks the site's cookie question, switches the site's language, groups the site's links, or tells every visitor one thing), when it is the navigation of the site (the navbar, the sidebar), when it draws data (the chart, the bar list, the column chart, the stacked bar, the heat map: a stylesheet each, over a native list, table or `meter` that stays in the page), or when it has a script or an identity of its own (the timeline, the terminal) or reads the clock (`<luz-theme-time>`, which extends core's `<luz-theme-mode>`, the color mode every page needs). Most are a self-contained `<luz-*>` element in light DOM: its tag is the block and its parts are `.luz-<tag>__<part>`. It is defined by a lazy chunk when it needs a script (search, cookie-consent, theme-time, timeline, embed, chart), and it is a CSS-only tag when it does not (lang-switch, submenu, announcement). The navbar, the sidebar and the terminal are `.luz-*` classes with no element of their own (the sidebar has a chunk, which the loader starts, for its scroll spy). Everything else is `core`, including the layout every page needs (`o-page`, `o-sticky`, the skip link, the band, the image frame); core names nothing of catalog, and a page that links only core has none of these four.

The patterns of a kind of site are catalog too, one file each, like any catalog component: the name says what the piece is, with no kind of site in it, and the page says which kinds of site it fits best (`fits-kinds` in its front matter). The page structure of a landing page (site header, hero, section, site footer), of a blog or newspaper (the header, the masthead, the page header, the article header, the article and its table of contents), of a web application (app bar, dashboard) and of a documentation site (docs layout, page rail, doc header, pager, page footer and the rest) is composed in the markup from core's objects (`o-container`, `o-row`, `o-stack`, `o-grid`), with only its own skin and rhythm in CSS, in `components/<block>.css` and the class `.luz-<block>`. A piece with no CSS of its own is a template on its docs page, not a pattern (the post card is core's card: a template); a piece that knows nothing about the site and that every page may need, so that it fits in `luz.css`, is proposed for core instead. Catalog has no bundle: each component is one stylesheet, `components/<name>.css` (+ `.min.css`), with its print rules in `luz.print`, and a site links only the ones it uses, after core; `classes.json` and `custom-elements.json` say the file of each class and tag. The contract is expressed as `peerDependencies` with literal ranges (never `workspace:`): catalog requires tokens and core. Core and catalog export `./components/*` (one stylesheet per `src/components/<name>.css` not starting with `_`).

To add a pattern of a kind of site: one file in `packages/catalog/src/components/<block>.css`, and its page in `apps/docs/pages/catalog/<block>.html` (in its group of `site.json`, with its `fits-kinds` and `fits`). The kinds of site take the pattern from the page: `scripts/docs-site/kinds.js` reads the `fits-kinds` of every catalog page, so nothing lists the pattern by hand. Only the order of the cascade is typed, in `CASCADE` there; add the block to it where its rules must come after the pieces it refines. Read `scripts/docs-site/kinds.js` first. Nothing else: the build, the layer, the manifests, the snippets, the prompts and the gallery pick it up. The test comes first, as for any change.

- Tools: `@luz-ds/check` (`packages/check/`, the `luz-check` command) is published and has no CSS, no layer and no peers: it reads the HTML and CSS of a project, offline, from one bundle, `scripts/build-check.js`, with the facts of the other packages (`classes.json`, `custom-elements.json`, the colour tokens) as data beside it for a project with no `node_modules/@luz-ds`. `TOOLS` in `scripts/luz-packages.js` lists the tools and `PUBLISHED` is `PACKAGES` then `TOOLS`: `check-pack`, `publish` and `smoke-consumer` read `PUBLISHED`; the docs tests and the CSS probes read `PACKAGES`. It has its own version, out of `fixed`. Its rules, their wording and their docs URLs are in `packages/check/src/messages.js`; the page that lists them is Working with AI, `ai/index.html`.
- Tools: `@luz-ds/ai` (`packages/ai/`, the `luz-ai` command) is the second tool: the luz skill (`/luz`), one folder, `packages/ai/skills/luz/`, whose executable `scripts/luz.mjs` is the bin, with no dependency. It carries what it installs (the agent `luz-agent-accessibility` of luz-ai in `assets/`; agents are named `luz-agent-<word>`), and its facts, starter pages and references are written from the manifests and the skill's own sources by `scripts/build-ai-facts.js` (`release:version` runs it, and `tests/ai-start.test.js` fails when they are stale). `scripts/build-ai.js` copies the skill to `dist/` (no evals, no dotfile). Nothing publishes it by hand: it has a changeset, and `pnpm smoke:consumer` runs its bin from the packed tarball.
- Versions: `tokens`, `core` and `catalog` share one version (changesets `fixed`). `@luz-ds/check` has its own, out of `fixed`. One list of the published packages, in dependency order, is in `scripts/luz-packages.js` (`check-pack`, `publish`, `smoke-consumer` read it). Catalog builds through `scripts/build-package.js`.
- TypeScript: nobody writes a `.d.ts` by hand. `scripts/build-types.js` (called by every package's build) writes them in `dist/` from the JSDoc of the published modules and, for each element, from its class and the `@fires` of its header (`{CustomEvent<Name>}`, with `Name` a `@typedef` of the same file); it fails when one comes out as `any`. A new stylesheet in `exports` is `{ "types": "./dist/css.d.ts", "default": … }`. `tests/types.test.js` compiles a strict project against them.
- The look: the default values of `semantic.css` are Vejer (warm surfaces, ET Book running text, sky-blue actions, soft radii), in the three modes. LUZ ships one opt-in theme, oslo (`@luz-ds/tokens/themes/oslo.css`, layer `luz.themes`, `data-theme="oslo"` with `data-tone="azul|granate"`), and Vejer stays the default; `packages/core/src/themes/_template.css` is the starting point of a consumer's own, and `tests/theme-template.test.js` keeps it in step with `semantic.css`.
- Cascade layers: every published stylesheet is in a layer of the container `luz` (`luz.tokens`, `luz.themes`, `luz.settings`, `luz.generic`, `luz.elements`, `luz.objects`, `luz.components`, `luz.utilities`, `luz.catalog`, `luz.print`), declared by `scripts/luz-layers.js`, which every build script uses. The names are public API; a new layer or a new file goes through `LAYERS` there, and `tests/layers.test.js` fails on a top-level layer name or an unlayered rule in `dist/`.
- The bare elements (the classless model): the HTML comes out complete with no class and no attribute, in `luz.elements` (`packages/core/src/elements/`, one file per MDN category: `forms.css` has the button, text field, select, label, checkbox, radio, fieldset and legend, `tables.css` the table, `text.css` the vertical rhythm between blocks), every selector inside `:where()`. A control whose class contains "luz-" is left to its component (`:not([class*="luz-"])`). Variants are told by meaning, never by an ARIA hook for layout: a button with no `type` and `type="submit"` are primary, `type="button"` and `type="reset"` secondary, `aria-invalid="true"` an error, `aria-current="page"` the current link, `disabled` disabled. Structure (`div`, `span`, `section`, `article`, `aside`, `header`, `footer`, `main`, `search`, `form`, `nav`, `hgroup`, `col`, `colgroup`) has no style: the layout is yours (`o-*`). A component on the same element (`.luz-btn`, `.luz-input`, `.luz-select`, `.luz-table`, `.luz-accordion`, `.luz-modal`, `.luz-meter`, `.luz-progress`, `.luz-code-block`) adds what needs markup or a role and never undoes what the element gives; it keeps its own declarations, because it must work outside `[data-luz]`.
- `luz.conditional.css` (`dist/luz.conditional.css`, exported `@luz-ds/core/conditional.css`): `luz.css` with the reset and the bare elements only inside `[data-luz]` (`html` is dropped and `body` becomes the zone root; tokens stay on `:root`; objects, components and utilities are not scoped). It is written by `scripts/build-core.js` through `scripts/css-scope.js`, a selector-scoping transform of its own, with no dependency; the sources of `generic/` and `elements/` are written for it (every selector in `:where()`, `*` or a vendor pseudo-element, no nesting). There is no `@scope`.
- Catalog JS: `catalog.js` is the presence loader: it scans the page once and loads a lazy chunk per element on it, and a chunk imports nothing. Read [dev/CATALOG-JS.md](./dev/CATALOG-JS.md) before touching `packages/catalog/src/*.js` or any JS in `apps/` (the ban on HTML sinks covers both), or adding a catalog element that needs a script.
- The site's colour mode: `<luz-theme-time>` (catalog) around core's `<luz-theme-mode>`, with core's `theme-boot.js` and catalog's `theme-time-boot.js` in the `<head>`. Read [dev/COLOR-MODE.md](./dev/COLOR-MODE.md) before touching the color mode, `data-mode`, `data-moment` or `apps/site/theme-light.css`. No app names another: `apps/site` names neither `apps/docs` nor `apps/landing`, and those two never name each other (`tests/apps-boundaries.test.js`).
- The docs app (`apps/docs`, the private `@luz-ds/docs-site`) is a consumer of catalog's patterns of a documentation site: the docs layout, the doc header, "On this page" (`.luz-page-rail`), Previous / Next (`.luz-pager`), the page footer, the example and Do and don't (`.luz-do-dont`) are catalog classes (files `components/docs-layout.css`, `doc-header.css`, `page-rail.css`, `pager.css`, `page-footer.css`, `example.css` and `do-dont.css`, linked through `apps/docs/catalog-patterns.css`), written by the generator and the pages; `apps/docs/reference.css` keeps only what teaches LUZ (galleries, swatches, scales, specimens, the Code / Design tabs, the helpers that hold a component still in a Do and don't stage, `.docs-stage__*`).
- Nothing in `packages/*/src` may reference docs-app hooks (`.docs-*`, `#demo-form`, …). Docs-only behavior lives in `apps/docs/reference.js` (and the modules it imports, such as `apps/docs/view.js`, the remembered Code / Design tab, and `apps/site/header.js`, the header shared with the home page, which both import with `apps/site/header.css`); the image placeholders are docs-only assets in `apps/docs/assets/placeholders/` (MIT `LICENSE` next to them, rendered by `pnpm placeholders:build`), and no package ships or points at them; the docs site generator in `scripts/docs-site/` is development tooling and never ships.
- `pnpm check:pack` verifies what each tarball ships against `packages/<name>/pack-files.txt`; after intentionally adding or removing a published file run `node scripts/check-pack.js --update`. `packages/<name>/released.json` is the record of the last release (`scripts/released.js`): the version commit writes it and nobody edits it; a docs page that teaches a file, an export or a class it lacks says "Not on npm yet" by itself.
- Releases: add a changeset (`pnpm changeset`); never run `npm publish` by hand.
- Legal audit: before a release to npm, `legal-auditor` (read-only, Sonnet 5.5) audits the repository, what it publishes and what the site serves (licences, copyright, AI-generated work, privacy, claims of compliance) and proposes fixes as text or diffs. It is advisory: it does not block a merge or a release, its report is private (`.claude/legal/`), and what it marks "consultar abogado" is never applied without a lawyer's read. Its cases are in `.claude/evals/legal/cases.json`.

---

## Common workflows

The steps are in `dev/`. Read the recipe before you start, not all of them; the test comes first in every one.

| When you | Read |
| --- | --- |
| Add or change a component, or write its docs page (Code and Design tabs, *Do and don't*, contrast table) | [Adding a new component](./dev/RECIPES.md#adding-a-new-component) |
| Deliver any JavaScript (the vanilla checklist) | [Adding a new component](./dev/RECIPES.md#adding-a-new-component), at its end |
| Add a semantic token or a primitive color | [Adding a new semantic token](./dev/RECIPES.md#adding-a-new-semantic-token) |
| Change a type or space scale (`--luz-type-base`, `--luz-type-ratio`, `--luz-space-unit`), a breakpoint or a motion token | [Modifying a type or space scale](./dev/RECIPES.md#modifying-a-type-or-space-scale) |
| Style a bare HTML element | [Adding a style for a bare HTML element](./dev/RECIPES.md#adding-a-style-for-a-bare-html-element) |
| Change the text of the home page (its catalogs, its `{n:…}` counts), or add a language to it | [Adding a language to the home page](./dev/LANGUAGES.md#adding-a-language-to-the-home-page) |
| Add a language to core's scripts or to the docs | [Adding a language to core's scripts](./dev/LANGUAGES.md#adding-a-language-to-cores-scripts) |
| Edit an English docs page that has a translation, or translate one | [Translating a docs page](./dev/LANGUAGES.md#translating-a-docs-page) |

**Before delivering anything, read [PRINCIPLES.md](./PRINCIPLES.md): its red lines are enforced by stylelint, ESLint, `pnpm check:size`, `pnpm check:strings`, `pnpm check:exceptions` and the Playwright suites (axe, no-JS, reduced motion, forced colors).**

**Building something with LUZ, or fixing what a project hit?** Add a line to [dev/FRICTION.md](./dev/FRICTION.md): what hurt, the kind of project (never its name) and the version.

---

## Not yet implemented (P2 backlog)

- `light-dark()` in `packages/tokens/src/semantic.css`: not before 2026-11-13, when it is expected to be Baseline Widely available (Newly since 2024-05-13). High contrast stays a block of its own, and `parseSemantic`, `check-contrast` and the consumer check must read it first. Decide the default (light, or the OS) before folding the blocks.
