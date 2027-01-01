# Testing

How to write and run the tests of LUZ. The rules they enforce are in [PRINCIPLES.md](../PRINCIPLES.md). [How LUZ is built](https://luzds.com/docs/get-started/how-luz-is-built/#tests-first) says why the test comes first.

## Quick start

```bash
pnpm install
pnpm build                  # dist/ is generated, and the dev server needs it
pnpm test:unit              # Vitest
pnpm exec playwright test --project=chromium --project=chromium-nojs
pnpm check:all              # everything, in order
```

Install the browser once with `pnpm test:ui:install`.

`pnpm check:examples` builds the starters of `examples/` (Astro, Vue, React) with the packages of this commit and opens them in Chromium. It needs the build and the npm registry, so it has a workflow of its own, `examples.yml`, which is not a required check.

`pnpm check:all` runs `scripts/qa-release.js`. It writes a report to `test-results/qa-release/`. Among its steps, `pnpm smoke:consumer` packs the tarballs and runs the `luz-ai`, `luz-check` and `luz-tokens` bins from them, so a broken tarball fails here, before the Version PR; it needs the build, so `--fast` runs it on the last build. Two flags make it faster:

```bash
pnpm check:all -- --skip-ui   # no Playwright
pnpm check:all -- --fast      # no build (not for a release)
```

While you work on a change, run only what it touches: `pnpm test:affected` lints the files changed since `HEAD`, runs `vitest related` on them and the Playwright specs that cover them (`chromium` and `chromium-nojs`), and stops at the first failure. `--dry` prints the commands; naming files or a spec (`pnpm test:affected tests/button.spec.js`) replaces the git diff. A source with no spec of its own is reported, not guessed. The full run above is for milestones and before a merge.

## Tests first

Every change to `packages/`, `apps/` or `scripts/` is committed as a test that fails without it (PRINCIPLES.md SR-9). The rule is about the history, not the order of work: exploring comes first.

1. Explore. Prototype the change in the working tree, try options, throw them away. No test yet, no commit.
2. When the shape is settled, write the test of what the change must do, before the first commit. Write it from the behaviour, not from the code you wrote.
3. Prove it red on the base: in a worktree of `HEAD` (`git worktree add`), copy only the test files and run them. Read the failure.
4. Prove it green in the working tree, with the change. Do not edit the test to get it green.
5. Commit the test alone: `test: what the change must do`. Then commit the change.

Before you push, `node scripts/check-red-commit.js <base> HEAD` does what CI does: it checks the `test:` commit out alone on top of the base and expects it to fail.

A bug fix starts with the test that reproduces the bug. In a pull request, CI checks the `test:` commit alone on top of the base and expects it to fail (`scripts/check-red-commit.js`). A change that no machine can check, such as the wording of a page, says so in its pull request.

### Prove the test is red for the right reason

A red test is only useful when it is red because the behaviour is missing. Check the failure message:

- It names the missing behaviour: a value that is not there yet, an element that does not exist yet, a rule that is not enforced yet.
- It is not an import error, a typo in a selector, a wrong URL or a timeout on a page that never loaded.
- It fails in the projects you expect. A no-JS test must fail with JavaScript off.

Then make the check go the other way. Write the smallest version of the change, or the expected value by hand, and see the test turn green. A test that passed before the change tests nothing: tighten it.

Never use `git stash`, `git checkout` or `git clean` to compare with the base in the shared tree. Use `git worktree` or `git show`.

## Which kind of test goes where

| You are testing | Write | File |
| --- | --- | --- |
| Logic, values, a generator, a build script, a page's structure or text read from source | A unit test (Vitest, Node, no browser) | `tests/<name>.test.js` |
| What a browser renders or does: layout, the keyboard, focus, a script, a theme, a viewport | A spec (Playwright) | `tests/<name>.spec.js` |
| The page with JavaScript off | A spec in the no-JS project | see [Without JavaScript](#without-javascript) |
| A page of the docs | A unit test of its structure and figures, and a spec if it behaves | `tests/docs-*.test.js`, `tests/docs-*.spec.js` |
| The look of a component demo | A visual spec | `tests/visual.spec.js` |
| A fixed page to load | A fixture | `tests/fixtures/` |
| A reader shared by several tests | A helper | `tests/helpers/` |

Vitest runs `tests/**/*.test.js`. Playwright runs `tests/**/*.spec.js`. A file with the wrong suffix is not run.

A component or pattern has both: a `.spec.js` for what it renders, the keyboard, the no-JS state and axe, and a `.test.js` for its values. Build the page of the test from a fixture in `tests/fixtures/` or from the docs page's demo. Docs pages and routes are found by `tests/helpers/docs-site.js`, so a new page is tested without editing a list.

The helpers you will meet:

| Helper | What it gives you |
| --- | --- |
| `design-tokens.js` | `contrast`, `formatRatio`, `resolveColor`, `tokensUsedBy`, `familyOf`, `evalLength`: figures computed from the sources |
| `html-dom.js` | A small element tree of a page, for unit tests of generated HTML (no jsdom) |
| `page-facts.js` | A docs page without its front matter: sections, tables, links |
| `docs-site.js` | The docs routes, and `routeOf(id)` to find a page by an id on it |
| `package-areas.js` | The docs area of each package of patterns |
| `known-tokens.js` | Every `--luz-*` token the sources declare |
| `scale-golden.js` | The type and space scales as literals. A deliberate change edits it and carries a changeset |
| `obscured.js` | `focusAndHitTest` and `ringBeyondInlineStart` |
| `settle.js` | `settled` and `faded`: wait until the page has stopped animating |
| `pixels.js` | Pixels of a screenshot, read in the page |
| `site-lights.js`, `site-loader.js` | The six lights of the site, and the loader's idle and network triggers |
| `check-*.js` | The harness for the rules of `@luz-ds/check` |

Read the head of a helper before you write another one.

## Minimum Automated Baseline

The least a release stands on, so it stays stable without heavy upkeep:

- Unit tests for the behaviour of each module in `packages/core/src/`.
- Specs for the critical flows of the documentation (`/docs/`, source in `apps/docs/pages/`).
- An axe scan of key pages and components (see [Accessibility](#accessibility)).

Suggested scope for the specs:

- Theme switch and persistence
- Sidebar open/close on mobile
- Modal open/close, Escape, focus restore
- Keyboard navigation in tabs and player controls
- Core responsive checks at 480px, 768px, 1024px

If you touch `packages/catalog/src/`, run `pnpm build` and check that the apps that use it still render.

Keep specs small and high-value. These tools are development-only dependencies, never runtime ones.

## Run the tests

Run one file, then one test, then both projects:

```bash
pnpm test:unit tests/docs-design.test.js
pnpm test:unit tests/docs-design.test.js -t "covers the 57 pages"

pnpm exec playwright test tests/navbar.spec.js --project=chromium
pnpm exec playwright test tests/navbar.spec.js -g "Escape" --project=chromium
pnpm exec playwright test tests/navbar.spec.js --project=chromium --project=chromium-nojs
```

Playwright starts the dev server itself (`pnpm dev`) and reuses one that is already running on port 5173. Run `pnpm build` first. `pnpm dev` builds `dist/` when a package has none, but it does not notice a stale one.

To see what happened:

```bash
pnpm exec playwright test tests/navbar.spec.js --project=chromium --headed
pnpm exec playwright test tests/navbar.spec.js --project=chromium --ui
pnpm exec playwright show-report
```

Always pass `--project=chromium --project=chromium-nojs` (or one of them). Without `--project`, `pnpm test:ui` also runs the `firefox` and `webkit` projects, which are not for everyday work: see [What is not in check:all](#what-is-not-in-checkall).

## Without JavaScript

PRINCIPLES.md red line 2: every page is usable with JavaScript off. The `chromium-nojs` project in `playwright.config.js` runs with `javaScriptEnabled: false`. It runs only the files in its `testMatch` list.

- `tests/nojs.spec.js` runs only in `chromium-nojs`. It visits every page and says what must still work.
- To run your spec in both projects, add `'**/<name>.spec.js'` to the `testMatch` of `chromium-nojs`. The `chromium` project runs the same file with JavaScript on.
- A spec in both projects that needs JavaScript skips itself:

```js
test.skip(({ javaScriptEnabled }) => javaScriptEnabled === false, 'needs JavaScript');
```

- A spec that is not in the list runs in `chromium` only. When it has a no-JS part, set it in the file, for one `describe`:

```js
test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  // …
});
```

## Accessibility

`tests/a11y.spec.js` runs axe on every page of the docs, the home page in each language and the 404 page, in three modes: `light`, `dark` and `high-contrast`. The component pages run again with the Design tab open, because axe skips hidden content. A serious or critical violation fails the test. Moderate and minor ones are attached to the report.

A spec that scans one fixture does the same:

```js
import AxeBuilder from '@axe-core/playwright';
import { faded } from './helpers/settle.js';

await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, mode);
await faded(page);   // the page fades between modes; axe would read a colour half way
const { violations } = await new AxeBuilder({ page })
  .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
  .analyze();
```

Axe finds about a third of the problems. Test the rest yourself in the spec: the keyboard (Tab order, Escape, Enter, Space, arrow keys), the focus ring, a viewport of 320 px with no sideways scroll, forced colours (`page.emulateMedia({ forcedColors: 'active' })`) and reduced motion.

### Keyboard Testing

- Tab through all interactive elements
- Escape closes modals/details
- Enter/Space activate buttons
- Arrow keys work in tabs/similar components
- Focus always visible

### Focus Testing

- All focusable elements have `:focus-visible` styles
- Focus order matches visual/logical order
- No focus traps (unless intended)

### Visual Testing

- Dark mode looks correct
- High contrast mode readable
- Responsive at 480px, 768px, 1024px

### A11y Checklist

Before you submit a component:

- [ ] Semantic HTML (no div abuse)
- [ ] Keyboard accessible
- [ ] Focus indicators visible (2px outline minimum)
- [ ] Color contrast ≥4.5:1
- [ ] ARIA labels/roles where needed
- [ ] Animations respect `prefers-reduced-motion`
- [ ] No flashing >3/second

The full list is in [DEFINITION-OF-DONE.md](./DEFINITION-OF-DONE.md).

### Hit test and obscured focus

WCAG 2.4.11: a focused control is not hidden by a sticky bar or rail. `tests/helpers/obscured.js` makes the test a pointer would make:

```js
import { focusAndHitTest, ringBeyondInlineStart } from './helpers/obscured.js';

const result = await focusAndHitTest(page.locator('.luz-copy-btn'));
expect(result.focused).toBe(true);
expect(result.covered, 'what is drawn over the control').toEqual([]);
```

- `focusAndHitTest(locator, { ends })` focuses the element, then asks `elementFromPoint` at its centre and 3 px inside both ends. `{ ends: false }` tests the centre only.
- `ringBeyondInlineStart(page)` reports how much of the focus ring a clipping ancestor hides. Focus the element with the keyboard first, then expect `hidden` to be 0 or less.

### Reduced motion and scroll checks

Core sets `scroll-behavior: smooth`, except under `prefers-reduced-motion`. A test that scrolls and then reads a position can read it half way. Do one of these:

```js
await page.emulateMedia({ reducedMotion: 'reduce' });   // before the check
await page.evaluate(() => window.scrollTo({ top: 600, behavior: 'instant' }));
```

Then wait for the page to stop moving with `settled(page)` or `faded(page)`. Do not use `waitForTimeout` as the wait.

## Docs tests: never type a ratio

The pages of the docs state ratios, values and token lists. A test recomputes each one from the source and fails on drift. When you write a page, compute the figure with `tests/helpers/design-tokens.js`; never type it.

```js
import { contrast, formatRatio, tokensUsedBy, familyOf } from './helpers/design-tokens.js';

formatRatio(contrast('dark', 'text-muted', 'surface'));   // a mode, a colour and what it sits on
tokensUsedBy(page);          // the --luz-* tokens a component's own CSS reads, for a docs page
familyOf('--luz-text-muted'); // [label, route] of the token page that documents it
```

`tests/docs-design.test.js` checks the Design tab of every component and pattern page. `tests/docs-site.test.js` checks the structure of the page. If a token changes, the page that states it fails with the page and the row: update the page, not the test.

## Size budgets

`budgets.json` holds the ceiling of every built file (minified, then gzipped). It is a red line: never raise a ceiling. The rows with `"warn": true` (the docs pages, `llms.txt` and `llms-full.txt`, the debug page; owner, 2026-11-02) only print a `!` warning over their ceiling and never fail; the numbers stay as the targets to optimise. The rows `core CSS` and `core conditional CSS` warn too (owner, 2026-12-31): going over one needs its reason in the changeset. If a file does not fit, make it smaller or remove something. `@luz-ds/catalog` is the exception (owner, 2026-11-02): it has no weight limit and no row; `check:size` prints the size of each of its files under "catalog (no limit, reported)" and fails only on its structural checks (SEC-CHUNK-1/2).

```bash
pnpm build
pnpm check:size
```

`check:size` also fails when `budgets.json` and the table in PRINCIPLES.md §8 disagree. A new file gets a new row in both, never a higher number.

## The generated site

Some files are made by a build and are never edited by hand. `dist/` and `docs/` (the Pages site) are git-ignored: CI builds them (`pnpm pages:build`), and `pages.yml` deploys the site on every push to `main`, so there is nothing to commit and nothing to compare. `check:ai` keeps the committed generated files honest. Run `pnpm pages:build` first.

```bash
pnpm check:ai          # manifests, llms.txt, examples and READMEs against their generators
```

- `check:ai` regenerates the files for AI agents in memory and compares bytes. It fails with one line per stale file and what to run.

`dist/` is not committed; do not edit it.

## Flaky or real

To see why a CI run failed without reading its logs, `pnpm ci:status` prints a table of its jobs and only the lines that say why each failed one failed (`scripts/ci-status.js`; it needs `gh`):

```bash
pnpm ci:status --pr 190            # the latest run of a pull request
pnpm ci:status --branch main --workflow Release --wait
pnpm ci:status 46158527076         # a run by id
```

A test that fails is real until you show it is not. Run it alone, on one worker:

```bash
pnpm exec playwright test tests/navbar.spec.js -g "Escape" --project=chromium --workers=1 --repeat-each=5
```

- It fails every time: the failure is real. Fix the code or the test.
- It passes alone and fails in the full run: look for shared state, a timing assumption (an animation, a theme fade, a lazy chunk) or a port. Wait for the state you need (`settled`, `faded`, `expect(…).toBeVisible()`), not for time.
- Do not add retries, widen a tolerance or skip the test to hide it. CI retries twice only so that a bad run shows up as flaky in the report.

Visual snapshots (`tests/visual.spec.js`) are Chromium on Linux only. Look at each changed PNG before you commit it. Make new ones with `--update-snapshots`.

## Linting and builds

```bash
pnpm lint:css     # stylelint: packages/ and apps/
pnpm lint:js      # ESLint: packages/, apps/, scripts/ and tests/
pnpm build        # tokens, core, catalog and check
pnpm pages:build  # build, then the Pages site into docs/
```

## What `check:all` runs

In this order. A failed step does not stop the next one.

1. `pnpm pages:build`: the packages and the Pages site (not with `--fast`)
2. `pnpm lint:css`
3. `pnpm lint:js`
4. `pnpm check:size`
5. `pnpm check:strings`
6. `pnpm check:exceptions`
7. `pnpm check:license`
8. `pnpm check:pack`
9. `pnpm check:contrast`
10. `pnpm check:ai`
11. `pnpm test:unit`
12. Playwright, `chromium` and `chromium-nojs` (not with `--skip-ui`)

After a deliberate change to what a package ships, run `node scripts/check-pack.js --update`.

## What CI runs, and when

A pull request to `main` has its verdict in 30 minutes at most, failures included (PRINCIPLES.md `SR-10`). The whole Playwright suite takes more than an hour on one runner, so CI splits it into shards that run side by side:

- **Pull request, and push to `dev`:** `ci.yml` runs lint, the dependency audit, the build, the unit tests and the checks, the red-commit proof, and the whole Playwright suite (`chromium` and `chromium-nojs`) through `ui-tests.yml`, in twelve shards. The required check `UI Tests (Playwright)` is green only when every shard is. Every job has a `timeout-minutes` of 25 at most, so a hang is a red check. A test is retried once; one that passes on the retry is listed as flaky in the run's summary (`scripts/ui-summary.js`), to be fixed.
- **Push to `main`:** `post-merge.yml` runs the same `ui-tests.yml`. A pull request does not have to be up to date with `main`, so two that are green on their own can break it together; a failure opens an issue labelled `post-merge-failure`, and the fix is another pull request.
- **Before every publish:** `release` (`publish.yml`) runs `ui-tests.yml` on the commit to be published, and `Publish to npm` waits for it.
- **Visual references, on demand:** `visual-references.yml` makes the reference screenshots on the runner's Linux image when a pull request has the label `visual`, or by hand. The comparison itself is part of the suite and blocks.

The summary of the shards gives the time of each one and warns when the slowest passes 20 minutes: add shards to the matrix of `ui-tests.yml` then. Never drop a check or skip a test to fit the 30 minutes. `pnpm test:affected` is for working locally.

## What is not in check:all

- **The `firefox` and `webkit` Playwright projects.** They run the whole suite once a week in CI, report only (`.github/workflows/browsers-weekly.yml`, 10 shards per browser, and by hand from Actions); a red run is read and goes to an issue or BROWSER-REVIEWS.md, and never holds a merge or a release. Do not run them for everyday work.
- **The Safari and Firefox reviews.** What has not been reviewed yet is in the "Open" section of [BROWSER-REVIEWS.md](./BROWSER-REVIEWS.md), one row for each `needs-browser-review` issue. When you change CSS, HTML or JS that those browsers have not seen, add a row. To help, pick an issue with that label, test the files it names and write what you see. A row is closed only when both browsers have reviewed it.
- **Assistive technology.** NVDA + Firefox, NVDA + Chrome, VoiceOver + WebKit and Orca + Firefox are driven from CI by Guidepup against the built site (`.github/workflows/screen-readers.yml`, `tests/screen-readers/`; run it by hand from Actions, and read the spoken phrases in the summary of each job). On a Linux desktop with Orca installed, `pnpm sr:local` builds the site and runs the Orca pair on it (Orca takes the keyboard and speaks while it runs). By hand (SR-6), Orca + Firefox, and VoiceOver + Safari and TalkBack + Chrome when a device is at hand, are a reminder that never blocks a release. Use `tests/manual/SR-6-evidence-template.md`, and state only the combinations that were used, each marked automated or by hand.

## Modals and dialogs

Use a native `<dialog>` opened with `showModal()`. The browser traps focus, closes on Escape, makes the page behind inert and returns focus to the opener. Do not write a focus trap, and do not test the browser: test that your markup opens and closes it.

```html
<button type="button" commandfor="my-dialog" command="show-modal">Open dialog</button>

<dialog class="luz-modal" id="my-dialog" aria-labelledby="my-dialog-title">
  <h2 id="my-dialog-title">Delete this draft</h2>
  <p>This cannot be undone.</p>
  <button type="button" commandfor="my-dialog" command="close">Cancel</button>
  <button type="button" commandfor="my-dialog" command="close">Delete draft</button>
</dialog>
```

`initModals()` only supplies the two commands in browsers that do not implement them yet.

## Troubleshooting

- **The dev server starts slowly, or serves old code.** `pnpm dev` runs `scripts/check-dist.js`, which builds only when a `dist/` is missing. Run `pnpm build` after you change a package.
- **Port 5173 is in use.** Stop the other server. Playwright reuses one that is already running.
- **`Cannot find module` or `ENOENT … playwright`.** Run `pnpm install`.
- **A browser is missing.** Run `pnpm test:ui:install`.
