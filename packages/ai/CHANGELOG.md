# @luz-ds/ai

## 0.4.0

### Minor Changes

- 6832062: New command: `npx @luz-ds/ai@latest upgrade`. It reads the versions of tokens, core, catalog and check in a project (`node_modules`, the lockfile, `package.json` or the CDN addresses of the pages), says when the three packages are not at one version, and lists what changes up to the latest: first what breaks or changes to the eye in the pieces the project uses, then the rest, then the commands to run. It only reads and asks nothing to the network: the changes come from the changelogs, inside the package. `--json` gives the same as one object. `doctor` now warns when the packages are old or at different versions, and points to it.
- 904fea7: **Breaking:** the skill `luz-money` and the command `luz-ai money scan` leave the package: ways to earn money from a project are not what a design system is for. 0.3.4 is the last version that has them. A copy already in a project keeps working and is never deleted: `init`, `doctor`, `list` and `lint` do not complain about it, and to take it out you delete its folder. To add it to another project, run `npx @luz-ds/ai@0.3.4 add luz-money`. A copy that asks for its scan is told the version that has it (`npx @luz-ds/ai@0.3.4 money scan --json`). A `luz` skill updated with `init --force` over one of 0.3.4 may keep the folder `assets/skills/luz-money` inside it: it is ignored.
- 34ace01: How to work with LUZ, by default. The luz skill has a new reference, `references/working.md`, with nine ways of working (W1 to W9) that its steps cite: the simplest thing first, a check after every step, a stop after three rounds on the same finding, one section at a time, a reviewer who is not the writer, and done means seen working. Every `init` now also writes a short LUZ section in `AGENTS.md` with the same in five points, so an assistant works that way when nobody types `/luz`; an `AGENTS.md` that exists is never touched, and the section is printed to add by hand unless the file already has it. `doctor` warns when a project has the skill and no section.
- 90a78d9: `/luz` offers the look when a site starts: Vejer, the default, or oslo in its two tones, azul or granate. `luz-ai new` (and `site new` and `magic`) take `--theme oslo` and `--tone azul|granate`: the starter page gets `data-theme` and `data-tone` on `<html>` and, after the tokens, the stylesheet of the theme and the small script of `@luz-ds/core` that writes the mode before the first paint. The skill has a new reference, `references/themes.md`, and `facts` lists the looks. `luz-check` no longer reads a theme file of tokens (`themes/oslo.min.css`) as tokens, so it neither counts it as the tokens nor warns `load/order` when it is linked after core.

### Patch Changes

- 147bb83: A neutral line after a legal review: the presets of the four kinds of site say to ask the person what a lawyer should review when the page has a form, prices, comments, accounts or a script from another origin, and not to write legal text.
- 0ada79d: The luz skill gives the same advice as the docs about the CSS of a project: write it outside any layer, where it wins over all of LUZ. It used to ask for `@layer site`. The starter pages no longer declare layers. A site that has `@layer luz, site;` keeps working as it is. The stacks reference links the tested starters for Astro, Vue and React, and the page that says which scripts an app starts after a render.
- 9d0e5c1: **Breaking:** two styles of the bare elements are gone, because a page with a design of its own had to undo them.
  
  - A bare `figure` has no background, padding or rounded corners. It keeps the space above and below. To get the frame back, write it in your own CSS: `figure { padding: var(--luz-space-sm); background: var(--luz-surface); border-radius: var(--luz-radius-md); }`. Or use the class `.luz-figure`, which has a frame with a line in the brand color.
  - A heading with no class has the text color of its section. On a page that sets nothing it is the same color as before. It changes inside an element with a text color of its own, and inside one with its own `data-theme` that does not set `color`: set `color: var(--luz-text-primary)` there, as its paragraphs already needed. To get the old color back everywhere: `h1, h2, h3, h4, h5, h6 { color: var(--luz-text-primary); }`.
  
  Also:
  
  - Each file of `@luz-ds/core/components/` works after the tokens alone, with no `base.css`, and styles no bare element: it carries the settings, the box and the shared rules its component needs. A page that already loads `base.css` or `luz.css` looks the same.
  - `luz.conditional.css` gives the elements with a `luz-` class their box outside `[data-luz]` too: border-box, with no margin or padding from the browser.
  - The button, with the class or bare, reads `--luz-btn-radius`, `--luz-btn-weight`, `--luz-btn-shadow`, `--luz-btn-shadow-active` and `--luz-btn-press` (how far it sinks when pressed; never with reduced motion or in forced colors). With none set it looks as before.
  - The docs have a page for it, "Use LUZ with your own design", with three levels: tokens only, tokens and the pieces you pick, and everything. The `/luz` skill uses the same three.
  
  `luz.min.css` is about 0.13 kB over its target of 11.50 kB: the button is in every page, and its properties replace the CSS each project wrote to undo it.
- ddd523b: The block "For AI agents" of every README tells an agent to add the accessibility reviewer with `npx @luz-ds/ai@latest add luz-agent-accessibility --for claude` (`--dry-run` shows it first, and it never overwrites a file that exists), instead of a redirect into `.claude/agents/`, which overwrote a file that was already there without a word.
- 6307db0: The first round of `/luz` also asks the name of the site and the folder to write it in, which the later steps and `site new --name` already relied on.
- 53542bb: The luz skill has a reference for the icon-only button (`.luz-btn--icon`), and the one of the toast names the module that shows it, `@luz-ds/core/toast`.
- 6eab046: A theme starts from eight values. `@luz-ds/core/themes/_template-small.css` is a new template: the page, the surface, two texts, the divider, your colour as a link and as a button, and the text on it, each with its light and its dark side (`light-dark()`). The other tokens derive from them with `color-mix()`; status, code and chart colours are LUZ's own. `_template.css`, with every token in three blocks, stays as it was.
  
  **High contrast for every theme.** LUZ's high-contrast values now also answer to `data-mode="high-contrast"`, so a theme that does not write that mode gets LUZ's, where it used to stay light. A theme that writes it, such as oslo or one made from `_template.css`, looks the same. If yours sets only some tokens under `[data-theme="…"]`, those still win in high contrast: add `:not([data-mode="high-contrast"])` to the selector to leave the mode to LUZ.
  
  `luz-tokens check-contrast`:
  
  - measures `color-mix()` in `srgb` and `oklab`, `light-dark()`, `var()` inside them and your own properties, and reads `:not([data-mode="…"])`;
  - names the token to change in each pair that fails, and says when the value is LUZ's own because the theme left it;
  - warns about a colour under a `--luz-*` name LUZ does not have, with the closest one (`unknown` in `--json`);
  - counts the pairs that fail (it said "undefined").
  
  `luz-check` measures the same, and says when a page names a theme that no file it read sets, so its contrast was not measured. The `luz-theme` skill starts from the small template.

## 0.3.4

### Patch Changes

- 34f0cbb: Under `LUZ_AI_ROOT` `luz-ai` also stops at what it only looks at when a symbolic link leads out of the folder: the size of an `AGENTS.md` in `doctor`, the existence of a reference of a skill, and a usual place of skills. Unset, nothing changes.

## 0.3.3

### Patch Changes

- 5a80ac6: When `LUZ_AI_ROOT` names a folder, `luz-ai` reads and writes only inside it: the folder it runs from, `--dir`, `--target` of `new`, `magic` and `shot`, `--out`, the paths of `lint`, and every file of the project it reads below them (a skill folder, a reference, a copy compared by `doctor`) must resolve inside it by their real path, or it stops with exit 2; `shot` with no `--out` puts its pictures inside it. Unset, nothing changes. The eval lab sets it to the folder of a run.

## 0.3.2

### Patch Changes

- 2a02865: Every command the README, the luz skill and its help, the `luz-money` skill and the text luz-ai writes into a project's `AGENTS.md` tell a person or an assistant to run says `npx @luz-ds/ai@latest`. npx keeps the copy it fetched the first time and runs it again for a name with no version, so a person who tried luz-ai before got an old one: the pieces of 0.2, without `luz-money`, and `money` was "not a command". The README says why, once.

## 0.3.1

### Patch Changes

- 8e13583: `luz-money`: four rows of its platform list were read on the official pages and now say what those pages say: Spain is a supported business location of Stripe Managed Payments (digital products only, access by review), the payouts of GitHub Sponsors are in its Additional Terms (which do not mention fiscal hosts), the Sovereign Tech Fund takes applications only through its own platform, and the Modelo 238 of DAC7 has its page in the Spanish legal list. Ko-fi and thanks.dev stay marked as unverified.

## 0.3.0

### Minor Changes

- 85b76f6: New small skill `luz-money`: it reads a repository and reports the ways it could earn money, for an open source project (sponsors, paid support, open core, a hosted service, grants, funding by dependents) and for a commercial one (subscription, pay-once licence, digital products, services), ranked by how well each fits, with a roadmap, the mistakes to avoid and what to review with an accountant. Then it sets up what the person chooses after their go: `.github/FUNDING.yml`, a sponsors section in the README, `SUPPORT.md` or a pricing page. It promises no income and is not legal or tax advice. Add it with `/luz add luz-money`.
  
  New command `luz-ai money scan`: the facts the skill reads (the licence and whether the OSI approves it, the kind of project, whether it uses LUZ, what it already has to be paid, a CLA or a DCO, whether the folder is a git repository). It reads files only, runs no program, uses no network and prints no word of any file. The skill runs `git shortlog` for the authors, and `gh repo view` for the stars only when the person agrees.

### Patch Changes

- 517678e: `luz-money` is for a project made with LUZ, not for LUZ itself (`money scan` says `luzItself`, and the skill stops). It asks its questions before the report and the plan, never asks for the go in the same message, and writes only `.github/FUNDING.yml` when the person chooses no piece. It loads less: the models are two files, one per branch, with no case or income figure; the platforms say who sells, the conditions and the official page, with no fee that ages; the licence safeguards are said once. A first step no longer asks to write a commercial licence, and the pricing page is made with LUZ, as the other pages of the project.
- f6faffc: `luz-money`, after a legal review: `money scan` no longer reads a GPL-3.0 licence as AGPL-3.0 (the GNU licences are told by their title); the income of a model is an indication and not a forecast, and the report says so; a tax treatment is no longer said as a fact; the skill never invents a promise (response times, guarantees, refund terms) in `SUPPORT.md` or a pricing page and leaves a `TODO:`; it says its files were drafted by an AI and that the person answers for what they publish; a row of `platforms.md` says only what its page says; and the authors are counted with `git shortlog -sn`, so no e-mail of a contributor reaches the assistant.
- 21d0c65: `luz-agent-seogeo` reviews the metadata of sharing as a point of its own: Open Graph, the image (1200 x 630, JPEG or PNG, with width, height and alt), `og:url` against the canonical, `og:locale`, `twitter:card`, the lengths of the title and the description, and that every tag is in the HTML the server sends, for Facebook, LinkedIn, WhatsApp, X, Telegram, Slack and the other networks that read them. `luz-meta` writes them from the same new section of its `references/head.md` ("Sharing: what each network reads"), and asks the person for the image and the Twitter handles instead of inventing them.

## 0.2.0

### Minor Changes

- 686c90b: The `luz` skill gets the craft of a page, not only its rules (from a report on how the landings made by hand differ from the ones made by the skill):
  
  - `references/design.md` adds a direction to choose before building (four compositions, the voice of the type, the density), the type with numbers (step, line height, letter spacing and longest line of each part), one accent and the neutrals as tokens, one radius, one shadow, one width and one rhythm, every state of interaction with its LUZ markup, a way to do with LUZ what each rule forbids, and what replaces social proof.
  - Looking is no longer optional: after every change of the layout the skill runs `shot`, opens each picture and says in one line what it sees; `done.md` scores nine points (type, colour and states added) and ends at every 2 or with the reason of each 1.
  - `shot` serves the site to the browser on localhost, so module scripts run in the pictures, and `--click <selector>` takes a second picture after a click.
  - `doctor` says when the project's copy of the skill is not the one of the luz-ai it is run from: `npx @luz-ds/ai@latest doctor` finds an old copy.
  - `assets/examples/landing-service/` is a landing with an integrated service that works, to copy and change; the landing starter has no picture that does not exist.
  - `references/components.md` is an index, and each piece is a file of `references/components/`, read only when the page needs it.
- f7f27e7: The `luz` skill now designs the page as well as validating it: `references/design.md` (rules you can check, and recipes for a tool, a dashboard, a list and detail, a long form, a landing page and an article), `references/done.md` (criteria at 390, 820 and 1440 px and a score of six points, 0 to 2, that the report gives), `references/components.md` (the markup to copy of the components and the token names, written from the docs pages by the build) and `references/magic.md` (`/luz magic` as eight steps, with a rule for the kind, a spec of five lines, a size limit and a whole example). A new command, `luz-ai shot --target <folder>`, takes pictures of a page at 390, 820 and 1440 px with the browser of the machine (Chrome, Chromium or Edge, or `LUZ_BROWSER`), headless, and measures each (sideways scroll, length in screens, where the first primary action is, `…` left); it writes only into a new folder of its own, starts only a program named as one of those browsers, opens the page with no flag that widens what it may read, and keeps only the measures it asked for; it is the one program the script runs, and the skill never sets `LUZ_BROWSER` itself. The skill runs it after the check, in step 7 and in `/luz magic`, and reads its files with the assistant's own tools, never with `cat` or `node --check`. The app starter has no sample content, and says what to remove under four views; the app preset says how a tool's script is written, and the review lists have a design list.

### Patch Changes

- 8625bed: `/luz magic` shows an app or a tool full, with a few rows of sample data marked as sample on the page beside its empty state, and builds the hero of a landing page with an integrated service as the tool itself (`luz-tool`), so its result is in the first screen. `shot` is run with `--target` only, and a primary action below the first screen at 1440 px is a point at 0 to fix.

## 0.1.0

### Minor Changes

- 90e1b13: First release of `@luz-ds/ai`: the `luz` skill (`/luz`) for AI assistants. `npx @luz-ds/ai init --target claude` (or `codex`, `gemini`, `cursor`, `agents-md`) puts the skill where your assistant reads it. The skill asks what you want to make with LUZ, writes a starter page for a landing page, a blog, an app or a documentation site (plain HTML or Astro) that `@luz-ds/check` reads without a finding (it does not test accessibility), and finishes it with you, writing nothing until you say go.

  The one executable, `luz-ai`, also lists and adds the five agents of luz-ai, for Claude Code, Gemini CLI and Codex, with the fields you give it filled in: `luz-agent-accessibility`, `luz-agent-ux` (design and UX), `luz-agent-seogeo` (SEO and GEO) and `luz-agent-legal` (legal and privacy in the European Union, not legal advice), which read and propose, and `luz-agent-optimiza` (speed and Core Web Vitals), which edits files after you agree to its changes and is not written for Gemini CLI yet; adds six small skills of one task each, `luz-readme` (the README of the repository, in plain, specific language without the stock phrases of machine-written text), `luz-theme` (a brand theme over the tokens), `luz-migrate` (moving a site onto LUZ step by step), `luz-translate` (a translation a person still reviews), `luz-meta` (the head and the SEO files) and `luz-license` (the MIT licence and third-party notices; it asks once whether you hold the rights to publish under MIT, and writes nothing if you do not or are not sure), with `luz-ai skills`, `luz-ai add <name>`, `luz-ai list` (what the project has) and `luz-ai remove <name>` (takes one piece out, only the files luz-ai wrote); `luz-ai init --all` installs the skill, the agents and the skills together, and `/luz magic <description>` builds a whole prototype site from one prompt, with no question, into a new folder; checks the front matter of skills and agents; and diagnoses a project. What it writes keeps the MIT notice of LUZ (a `LICENSE` in the folder of each skill, an `SPDX-License-Identifier: MIT` header comment in each agent, and a shorter comment in the starter page that says the content you add is yours), and the README that `luz-readme` writes ends with one line that says an AI drafted it. It makes no network request, runs no program, installs nothing, and never writes over a file or through a symbolic link unless you say so.

### Patch Changes

- 91baef2: The documentation about the luz skill has an area of its own, `/docs/ai/` (the page about working with AI, the commands of `/luz`, its agents and skills, and the recipes of each kind of site), and the pages of "Kinds of site" and the prompts for AI are gone. `@luz-ds/check` points its rules at `/docs/ai/#rules`. `@luz-ds/ai` builds its starter pages and its references from its own sources (`packages/ai/src`), the same ones as before.
- ff6500a: The site is at luzds.com: the links of the READMEs and the documentation URL of each rule of `luz-check` point there, not to nandomunoz.github.io/luz/.
- 04acff8: The repository moved to github.com/nandomunoz/luz: the `repository`, `homepage` and `bugs` of every package, and the links of the READMEs, point there.
