# LUZ — Versioning, deprecation and leaving beta

> **Not in force yet.** LUZ is in beta. **Nothing in this file is enforced before 1.0**: until then any release may break anything, always with a changeset that explains how to migrate (PRINCIPLES.md section 9). This file says what will apply from 1.0, so the public API can be frozen on purpose, and the checklist at the end says when that happens. A breaking change in beta may follow "How something is deprecated" below where it costs nothing; it is never promised.
>
> **"1.0" is a name for the first stable release, not a version number.** The packages start at 0.1.0, so the release that leaves beta will be whatever version comes next. The word is the one the project uses for "semantic versioning starts to bind".

**Why a file of its own and not a section of PRINCIPLES.md.** PRINCIPLES.md is the rules a contributor must not break; changing it needs its own changeset so the rules never erode. This file is a contract with the people who install LUZ: what they can rely on across a release. It changes when the API changes, and it is read by a different person at a different moment. PRINCIPLES.md section 9 links here.

---

## One version for three packages

`@luz-ds/tokens`, `@luz-ds/core` and `@luz-ds/catalog` always share one version (changesets `fixed`), and the peer ranges are literal: while LUZ is in 0.x, one caret per minor (`^0.5.0 || ^0.6.0 || ^0.7.0`), and from 1.0.0 one per major (`^1.0.0`). The range says what installs, not what was tested together: install the three at the same version. From 1.0.0, a breaking change in one is a major for all three, so a consumer never mixes a tokens `3` with a core `4`.

---

## What is public API

Everything below is public from 1.0. Everything not in this list is internal and may change in any release.

| Surface | Public | Not public |
| --- | --- | --- |
| **Tokens** | Every `--luz-*` custom property declared at root scope (`:root`, `html` or a `[data-theme]` rule), in any package: names, meaning and the roles they play (semantic tokens in the three base modes, primitives, space, type, radius, shadow, the font roles such as `--luz-font-body`, breakpoints and motion, and the settings of core such as `--luz-z-modal`), including the three size knobs `--luz-type-base`, `--luz-type-ratio` and `--luz-space-unit` (set them on `:root`, in rem). The DTCG file's group and token names | Custom properties a component declares for itself, in a selector other than the root (`--luz-seek`, `--luz-seek-to`) |
| **Classes** | `.luz-*`, `.o-*`, `.u-*`, in the markup the docs show, with their elements and modifiers (`--`, `__`) | `.is-*` state mirrors, selectors inside a component's CSS, descendant selectors the docs do not show |
| **Attributes** | `data-theme`, `data-mode`, `data-luz-themes`, `data-luz-*`, `data-luz-label-*`, `data-copy`, `data-copy-from`, and the ARIA the docs require | Attributes the docs site's own scripts use (`data-docs-*`) |
| **JS** | Every export of `@luz-ds/core` and `@luz-ds/catalog` named in the docs, in dev/CORE-JS.md and in dev/CATALOG-JS.md: the module paths (`@luz-ds/core/i18n/<code>` among them: its default export is a dictionary, an object of strings keyed as English), the function names and their arguments and return values (`loadLocales()` among them: what it fetches and that it never rejects); the elements `<luz-search>`, `<luz-cookie-consent>`, `<luz-theme-mode>`, `<luz-theme-time>` and `<luz-timeline>` and the markup they expect, and the chunk files `catalog.min.js` loads (`search.min.js`, `cookie-consent.min.js`, `theme-time.min.js`, `theme-time-bar.min.js`, `timeline.min.js`, `sidebar.min.js`) | Anything not exported, and any export the docs do not name |
| **Events** | The `luz-theme-mode:change` event, bubbling, that `<luz-theme-mode>` dispatches, with the `mode`, `auto` and `user` of its detail | Timing and order of internal updates |
| **Layers** | The names `luz`, `luz.tokens`, `luz.themes`, `luz.settings`, `luz.generic`, `luz.elements`, `luz.objects`, `luz.components`, `luz.utilities`, `luz.catalog`, `luz.print`, and their order | The rules inside a layer |
| **Text** | The i18n keys of `@luz-ds/core/i18n` and the `data-luz-label-*` attributes that override them; `loadLocales()` and the `@luz-ds/core/i18n/<code>` dictionaries of the languages LUZ ships | The wording of a string |
| **Packages** | The `exports` map of each package, the paths of the files it publishes, and the `luz-tokens` command: its arguments, its exit codes and its `--json` shape | The files under `scripts/`, `tests/` and `apps/` |
| **Manifests** | `classes.json` of each package (its `schema` number, and the names, kinds and layers it lists) and `custom-elements.json` of catalog (the Custom Elements Manifest schema it declares; core defines no tag), as shipped in the package and copied to `/manifests/` on the site | Anything a manifest holds that its schema does not name |
| **Commands** | The `luz-check` command of `@luz-ds/check`: its arguments, its exit codes, the rule ids in its text and in its `--json` shape, and the `agent` subcommand that prints the accessibility reviewer | The wording of a message, which is English and may be rewritten, and the text of the reviewer |

Markup is part of the API: a class that no longer does what the docs showed is a break, even if its name did not change.

---

## What a version number means (from 1.0)

**Major:** something a consumer relied on stops working, or means something else.
**Minor:** something new that cannot break existing use.
**Patch:** a fix that makes a thing do what it was documented to do.

### By surface

| Change | Version |
| --- | --- |
| Rename or remove a token, a class, an attribute, an export or a layer | **Major** |
| Change what a token means (a role, not a value), or reorder layers | **Major** |
| Change a function's arguments or return value in a way that breaks a call | **Major** |
| Add a token, a class, an attribute, an export, a component or a layer | **Minor** |
| Add an optional argument or a new value of an option | **Minor** |
| Add a new LUZ theme or a new mode | **Minor** |
| Change the value of a token so that a component looks visibly different (a hue, a size, a space step) | **Minor** |
| Change the value of a token with no visible difference to a person, or to restore a contrast ratio it should have had | **Patch** |
| Change a value in a way that can break a layout that relied on it (a width, a breakpoint, a control height) | **Major** |
| Fix a bug against the documented behavior, including an accessibility defect | **Patch** |
| Make a component more accessible in a way that changes its markup requirement | **Major**, with a **Minor** alias if the old markup can keep working |

A contrast or accessibility fix is never held back for a major: where a value change is needed to meet the standard, it ships as a patch and says so in the changeset.

---

## How something is deprecated

A deprecation has four steps. Nothing is removed in a minor or a patch.

1. **Announce it** in the changeset (under "Deprecated", with the replacement) and in the docs: the page of the component says so under *Known issues*.
2. **Warn where a script can.** A JS export that is deprecated writes one `console.warn` per page, on first use, in the form `[luz] <name> is deprecated since <version>; use <replacement>`. It warns when the deprecated thing is used, never when the module loads. CSS cannot warn: a deprecated class, token or layer is announced in the changeset and on its docs page, and nowhere else.
3. **Keep an alias for at least one minor release.** The old token, class or export keeps working and does the same as its replacement. For a token, the old name is declared as `var(--luz-new-name)`. For a class, the old selector joins the new rule's selector list.
4. **Remove it in the next major**, and say so in that release's changeset with how to migrate.

The shortest life of a deprecated name is one minor release. A security or accessibility defect that cannot be fixed without breaking something is the one exception, and the changeset says why.

---

## Leaving beta: the checklist

LUZ leaves beta when every line is ticked and the maintainer says it is stable. The status is a reading of the repository on 2026-10-11, not a promise: re-check it before any release.

| # | Criterion | Status | How it is checked |
| --- | --- | --- | --- |
| 1 | Every red line (RL-1 to RL-18) has a check that fails when it is broken, and the list of which check covers which line is written down | **Done, with limits**: the table is in PRINCIPLES.md ("Which check covers which red line"), kept in step by `tests/red-line-map.test.js`, and each row says what its check does not see | The table and the test |
| 2 | SR-6 done for every component: tested by hand with NVDA + Firefox, VoiceOver + Safari, TalkBack + Chrome and Orca + Firefox, with the evidence kept | **Open**: no assistive technology has been used on any release (the accessibility statement says so) | One filled `tests/manual/SR-6-evidence-template.md` per component |
| 3 | The EN 301 549 mapping is published, clause by clause | **Done** on 2026-11-07: `/docs/accessibility-map/` gives each WCAG 2.2 A and AA criterion its clause and the tests that check it; it covers clause 9 (web) | The page, and `tests/stale-statements.test.js` |
| 4 | The browser review pending list is empty: Safari and Firefox have both reviewed every component and file | **Open**: it was done on 2026-10-11 (Firefox 155 and WebKit 26.6 and 27.2 reviewed every row, the must-fix findings were fixed) and it reopens with every change to CSS or JS; the rows waiting for review are in the "Open" section of `dev/BROWSER-REVIEWS.md` | The "Open" section and the `needs-browser-review` issues of `dev/BROWSER-REVIEWS.md`, and the security audit's OK (AGENTS.md section 6) |
| 5 | The contrast check for a consumer's own colors is published and documented | **Built, not released**: `npx @luz-ds/tokens check-contrast` and the page `/docs/tokens/contrast/` exist in the repository | A release that contains them |
| 6 | The cascade layers are documented and their names are frozen | **Built, not released**: the Cascade layers page and `tests/layers.*` exist | A release that contains them |
| 7 | No open issue of high severity: no blocker or serious accessibility defect, no broken export, no red-line breach | **Unknown**: the issue tracker has not been read for this | The GitHub issues, with the labels `accessibility` and `bug` |
| 8 | Public API frozen: the list above is complete and each item has a test or a docs page that names it | **Open** | A review of the table above against the packages |
| 9 | The backlog of AGENTS.md is done or removed on purpose | **Done**: what is left in AGENTS.md is `light-dark()`, dated 2026-11-13; the dropdown shipped and a context menu on right click is out on purpose (RL-3) | AGENTS.md |
| 10 | The Pages site builds from the sources, and the full QA run passes (`pnpm qa:release`) | **Passes** on 2026-10-11: the Pages build was green; run `pnpm qa:release` again before the release | The QA report |
| 11 | The consumer smoke test passes against the packed tarballs, from a CDN-style path too | **Passes** today (`pnpm smoke:consumer`) | The script |
| 12 | Known issues of the accessibility statement are each registered in EXCEPTIONS.md with the WCAG criterion, or fixed | **Partly**: EX-003 (tooltip, SC 1.4.13) and EX-008 (docs captions need JavaScript, SC 1.2.2) are registered; screen reader testing (SR-6) is driven from CI, and by hand it is a reminder, so it needs no exception. Not registrable, because they touch red lines: the modal's open button does nothing without JavaScript in a browser with no `command` support (RL-2), and a MIDI player needs JavaScript (RL-2). Those two are a decision, not an exception | The statement and EXCEPTIONS.md |

When the table is all ticked, the next major is the stable release, and from it the sections above apply.

---

## Until 1.0

- Versions keep counting up (the packages start at 0.1.0). **Every major in beta is allowed to break any surface above**, each with a changeset that says how to migrate.
- No deprecation window is promised. Where an alias is cheap, it is kept.
- This file is documentation of intent: no script, no review and no release depends on it before 1.0.

---

## Supported

What you can expect to work, and what gets a fix.

- **Browsers:** the ones that have every feature LUZ uses at Baseline Widely available, which is the date rule of [PRINCIPLES.md](./PRINCIPLES.md): a feature that became Baseline less than 30 months ago is an enhancement with a fallback, never a requirement. Safari and Firefox are reviewed by hand before a release; the open reviews are in [dev/BROWSER-REVIEWS.md](./dev/BROWSER-REVIEWS.md).
- **Node.js (the tools, not the CSS or the browser scripts):** the active LTS and the maintenance LTS releases. The packages you load in a page need no Node.js at all.
- **Fixes:** only the latest minor of 0.x gets fixes. If you are on an older 0.x minor, upgrade first; the changeset of each release says how to migrate.

---

## Publishing

The three packages are versioned together (same version number) with [changesets](https://github.com/changesets/changesets) and published by GitHub Actions. Nobody publishes from a local machine.

**Workflow:**

1. Make your changes on a branch and describe them:
   ```bash
   pnpm changeset
   ```
   Pick the bump (patch / minor / major) and write the changelog entry. Commit the generated `.changeset/*.md` file with your PR.

2. Merge the PR into `main`. The Release workflow (`.github/workflows/publish.yml`) opens or updates a **"chore(release): version packages"** PR that bumps the versions and writes the changelogs. The same step (`pnpm release:version`) writes the new versions in the CDN URLs of the install pages and their translations (`scripts/release-sync.js`), in the pinned `@luz-ds/<name>@<version>` of the READMEs, SECURITY.md and the quick reference, in the `npx @luz-ds/check@<version>` and `npx @luz-ds/tokens@<version>` an agent is told to run (so a release of the tool nobody read never runs by itself), and in the "For AI agents" block of each README. It also writes `packages/<name>/released.json`, the record of what the release ships, for each package whose version moved: from then on the docs drop the notice "Not on npm yet" of what it has, and the CDN tags carry its hashes (the site says so some minutes before the publish is approved). `scripts/publish.js` publishes nothing when a tarball is not the one of its record. So that PR passes the same CI as any other. A test that reads a changeset reads `tests/helpers/release-notes.js`, which finds it in `.changeset/` or, once the PR has consumed it, in the CHANGELOG.

3. Merge that PR when you want to release. The workflow then:
   - runs lint, audit, build, unit tests and the tarball contract check
   - packs the tarballs in a job with no publish rights and uploads them with their sha256
   - waits for approval in the `release` environment
   - publishes every version that is not on npm yet, tokens first, with provenance, from the tarballs it verified (it builds nothing)
   - tags the commit `v<version>` when tokens, core and catalog went out, in a job of its own that installs nothing; a release of a tool alone has no tag

Publishing uses npm trusted publishing (OIDC), so there is no npm token to manage.

### What blocks a release

Almost all of a release is automated. Two steps need a person: merging the pull requests, and approving the `release` environment, the one blocking step, kept so that nothing reaches npm without the maintainer.

- **Blocks:** CI (lint, size, strings, exceptions, pack, contrast, unit tests, the Chromium Playwright suite), `pnpm check:i18n --strict`, the full UI run of the publish workflow, and the approval of `release`.
- **Warns, never blocks:** what only a person can check. A screen reader by hand and on a real device (VoiceOver with Safari, TalkBack), the rows still open in [BROWSER-REVIEWS.md](./dev/BROWSER-REVIEWS.md), translations not yet read (`reviewed: false`), and the legal review of changed legal, privacy or accessibility texts. They are listed as reminders; a release may go out with them open, and the accessibility statement names only what was actually tested.
- **Automated where a machine can:** the screen readers a machine can drive, and the checks of what is mechanical (licences, stale records), run as scripts in CI, not by an agent (AGENTS.md section 8).

### Before opening a PR

```bash
pnpm build
pnpm test:unit
pnpm check:pack
```

`pnpm check:pack` compares what each package would publish against `packages/<name>/pack-files.txt`. If you add or remove a published file on purpose, update the snapshots with `node scripts/check-pack.js --update` and commit them.

### Dependency ranges between packages

`@luz-ds/core` and `@luz-ds/catalog` declare the layers below them as `peerDependencies` with literal ranges (`^0.1.0 || ^0.2.0 || ^0.3.0`: the range holds the next minor too, or changesets takes every dependent to 1.0.0). Do not use the `workspace:` protocol there; changesets updates the ranges on a major release.
