/**
 * LUZ — the facts and the starters of the `luz` skill (`.claude/plans/luz-ai-skill.md`, B.3).
 *
 * What the skill knows about this release is read from the repository and never typed. Under
 * `packages/ai/skills/luz/`:
 *
 *   assets/facts.json              the versions of the packages, the kinds of site and the stacks the skill offers
 *   assets/changes.json            what each release changed, from the CHANGELOG.md of tokens, core and catalog (scripts/changelog.js):
 *                                  the versions, whether it breaks, one line and the names of the pieces it is about, for `upgrade`
 *   assets/templates/<kind>.html.tpl a starter page per kind of site: the head (the stylesheets and scripts of the kind,
 *                                  in the order of the cascade) and the skeleton of its preset, with {{lang}} and
 *                                  {{title}} for the script to fill
 *   references/kinds/<kind>.md     what to ask for that kind of site: its preset (packages/ai/src/kinds), without its skeleton
 *   references/stacks.md           where each stack loads LUZ and which extensions the check reads
 *   references/themes.md           the looks a site can start with (Vejer, the default, and the opt-in ones of packages/ai/src/themes.json) and the flags
 *   assets/agents/luz-agent-accessibility.md   the reviewer of @luz-ds/check, built from its source (scripts/build-check.js)
 *   references/agents.md           the agents of luz-ai that the skill can add, from their own front matter
 *   references/skills.md           the small skills of luz-ai (assets/skills/<name>/), from their own front matter
 *   assets/examples/landing-service/  a sample landing with an integrated service that works (index.html.tpl, app.js): a
 *                                  text for the person's site, so `.tpl` as the starters (RL-12 reads the .html of packages/)
 *   references/components.md       the index of the components a page is built from (COMPONENTS below) and the token names
 *   references/needs.md            what LUZ has for each need, in plain words, from the front matter of the docs pages
 *   references/components/<id>.md  the markup to copy of each, from its docs page, and the stylesheet of catalog it needs
 *
 * A starter is a text for the person's own site, not a page of this repository, so it is `.html.tpl`: nothing here loads it,
 * and the CDN addresses in it are the packages' own (RL-12 reads the `.html` pages of packages/ and apps/).
 *
 * `tests/ai-start.test.js` fails when a file is not what this builds.
 *
 * Usage: node scripts/build-ai-facts.js (from the repo root) writes the files.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildAgent } from "./build-check.js";
import { entryNames, isBreaking, mergeReleases, summary } from "./changelog.js";
import { BASE, PUBLISHED } from "./luz-packages.js";
import { CASCADE, FITS_KINDS, fileKinds, isKindFile, kindPatterns } from "./docs-site/kinds.js";
import { FILES, catalogComponents, catalogFilesIn, minified } from "./docs-site/snippets.js";
import { decodeEntities } from "./docs-site/html.js";
import { needRows } from "./docs-site/needs.js";
import { scanSite } from "./docs-site/site.js";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SKILL = "packages/ai/skills/luz";
export { BY_NEED, SKILL_NEED };
export const FACTS_FILE = `${SKILL}/assets/facts.json`;
export const CHANGES_FILE = `${SKILL}/assets/changes.json`;

const readJson = (root, file) => JSON.parse(readFileSync(join(root, file), "utf-8"));

export function buildAiFacts({ root = repo } = {}) {
  const versions = Object.fromEntries(PUBLISHED.map((pkg) => [pkg, readJson(root, `packages/${pkg}/package.json`).version]));
  const stacks = readJson(root, "packages/ai/src/stacks.json").stacks.map(({ id, name, ext, page }) => ({ id, name, ext, page }));
  return { versions, kinds: [...FITS_KINDS], stacks, themes: themesFacts(root) };
}

/**
 * What changed in each release of tokens, core and catalog, newest first, for `upgrade`: { in: { package: version }, breaking,
 * text, names }. No `names` is a change to every page. A changelog is text for people: the skill carries one short
 * line of each entry, never the steps or the tables, and `upgrade` prints it as data.
 */
export function buildAiChanges({ root = repo } = {}) {
  const logs = Object.fromEntries(BASE.map((pkg) => [pkg, readFileSync(join(root, "packages", pkg, "CHANGELOG.md"), "utf-8")]));
  return mergeReleases(logs).map((entry) => {
    const breaking = isBreaking(entry);
    const text = summary(entry, breaking ? 320 : 160).replaceAll("**", "");
    return { in: entry.in, breaking, text, names: entryNames(entry) };
  });
}

const CDN = "https://cdn.jsdelivr.net/npm";
const versionOf = (root, pkg) => readJson(root, `packages/${pkg}/package.json`).version;

/**
 * The looks a starter can have: Vejer, the default, which is the value of the tokens (no tone, nothing to link), then each
 * opt-in theme of packages/ai/src/themes.json, with its tones and the lines of the head that load it. The file and the
 * tones must be in @luz-ds/tokens: a theme or a tone that the package lacks fails here, not in a person's page.
 */
function themesFacts(root) {
  const source = readJson(root, "packages/ai/src/themes.json");
  const at = (pkg) => `@luz-ds/${pkg}@${versionOf(root, pkg)}`;
  const opt = source.themes.map((theme) => {
    const css = readFileSync(join(root, "packages/tokens/src/themes", `${theme.id}.css`), "utf-8");
    const built = `themes/${theme.id}.min.css`;
    if (!existsSync(join(root, "packages/tokens/dist", built))) throw new Error(`build-ai-facts: packages/tokens/dist/${built} is missing, which packages/ai/src/themes.json names: run pnpm build`);
    const [first, ...others] = theme.tones.map((tone) => tone.id);
    // The default tone has no selector of its own; each other tone is a block of the file
    for (const tone of others) if (!css.includes(`[data-tone="${tone}"]`)) throw new Error(`build-ai-facts: themes/${theme.id}.css has no block for the tone "${tone}", which packages/ai/src/themes.json names`);
    for (const tone of new Set([...css.matchAll(/\[data-tone="([a-z-]+)"\]/g)].map((m) => m[1]))) if (!theme.tones.some((t) => t.id === tone)) throw new Error(`build-ai-facts: themes/${theme.id}.css has a tone "${tone}" that packages/ai/src/themes.json lacks`);
    // The theme names no font and sets no mode of its own: with no data-mode a page stays light, so the page also gets the
    // package's script that writes the mode of the visitor's system before the first paint
    if (!existsSync(join(root, "packages/core/dist/theme-boot.min.js"))) throw new Error("build-ai-facts: packages/core/dist/theme-boot.min.js is missing: run pnpm build");
    return {
      id: theme.id,
      name: theme.name,
      tones: theme.tones.map((tone) => tone.id),
      tone: first,
      head: [`<link rel="stylesheet" href="${CDN}/${at("tokens")}/dist/${built}">`, `<script src="${CDN}/${at("core")}/dist/theme-boot.min.js"></script>`],
    };
  });
  return [{ id: source.default.id, name: source.default.name, tones: [], tone: null, head: [] }, ...opt];
}

/** The text of the preset of a kind, with the one placeholder it has resolved, from its own file. */
function kindSection(kind, root) {
  const catalogFile = readJson(root, "packages/catalog/dist/classes.json").classes.find((c) => c.name === "luz-nav-toggle")?.files?.[0];
  if (!catalogFile) throw new Error("build-ai-facts: no classes.json lists a file for luz-nav-toggle, which the presets name");
  const text = readFileSync(join(root, "packages/ai/src/kinds", `${kind}.md`), "utf-8").trim().replace(/\{\{nav-toggle-css\}\}/g, catalogFile);
  const left = text.search(/\{\{|\}\}/);
  if (left !== -1) throw new Error(`build-ai-facts: a placeholder is left in packages/ai/src/kinds/${kind}.md, line ${text.slice(0, left).split("\n").length}`);
  const end = text.indexOf("\n## ", 1);
  return (end === -1 ? text : text.slice(0, end)).trimEnd();
}

const FENCE = /```html\n([\s\S]*?)\n```/;

/**
 * The tags of a starter page's head: tokens, core and the catalog files of the kind (what its preset names, the base of
 * every starter and the patterns that fit the kind) that `body` uses, in the order of the cascade, then the scripts of the
 * packages. A file the page does not use yet is linked with the piece that needs it: luz-check says when one is missing
 * (load/package-missing) and when one is linked for nothing (unused/stylesheet).
 */
function headLinks(kind, root, body, { theme = false } = {}) {
  const at = (pkg) => `@luz-ds/${pkg}@${versionOf(root, pkg)}`;
  const components = catalogComponents({ root });
  const kinds = fileKinds(root);
  const { base } = readJson(root, "packages/ai/src/starter.json");
  const preset = readFileSync(join(root, "packages/ai/src/kinds", `${kind}.md`), "utf-8");
  const own = kindPatterns(kind, root, components).files;
  const place = (file) => CASCADE.indexOf(file.replace(/^components\/|\.css$/g, ""));
  const catalogFiles = [...new Set([...[...base, ...catalogFilesIn(preset, components).filter((file) => !isKindFile(file, kinds))].sort(), ...own])].sort((a, b) => place(a) - place(b));
  const needed = new Set(catalogNeeds(root, body));
  const stylesheets = (pkg) => (pkg === "catalog" ? catalogFiles.filter((file) => needed.has(file)).map(minified) : [FILES[pkg].css]);
  return [
    // The line of a theme, which the script writes or drops: it goes after the tokens and before core, where luz-check reads the order
    ...BASE.flatMap((pkg) => [...stylesheets(pkg).map((file) => `<link rel="stylesheet" href="${CDN}/${at(pkg)}/dist/${file}">`), ...(theme && pkg === "tokens" ? ["{{theme-head}}"] : [])]),
    ...BASE.filter((pkg) => FILES[pkg].js).map((pkg) => `<script type="module" src="${CDN}/${at(pkg)}/dist/${FILES[pkg].js}"></script>`),
  ];
}

/** One starter page per kind. */
function template(kind, root) {
  const body = kindSection(kind, root).match(FENCE)?.[1];
  const links = body ? headLinks(kind, root, body, { theme: true }) : [];
  if (!links.length) throw new Error("build-ai-facts: a preset has no links or no skeleton to start a page from");
  return [
    "<!doctype html>",
    '<html lang="{{lang}}"{{theme-attrs}}>',
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    "<title>{{title}}</title>",
    // The layer statement comes before the first stylesheet of LUZ (luz-check load/layer-statement)
    "<style>@layer luz, site;</style>",
    ...links,
    "</head>",
    body,
    "</html>",
    "",
  ].join("\n");
}

/**
 * The sample page of a landing with an integrated service (informe-skills-luz.md, change 8): a page that works, with a
 * value already loaded, the limit in view and a copy that answers, to copy and change. Its head is the landing starter's,
 * with its script; its body and its script are packages/ai/src/examples, never a version typed there.
 */
function serviceExample(root) {
  const body = readFileSync(join(root, "packages/ai/src/examples/landing-service.html"), "utf-8").trim();
  const head = ['<!doctype html>', '<html lang="en">', "<head>", '<meta charset="utf-8">', '<meta name="viewport" content="width=device-width, initial-scale=1">', "<title>Case converter</title>", "<style>@layer luz, site;</style>", ...headLinks("landing", root, body), '<script type="module" src="app.js"></script>', "</head>"];
  return { html: [...head, body, "</html>", ""].join("\n"), js: readFileSync(join(root, "packages/ai/src/examples/landing-service.js"), "utf-8") };
}

/** What to ask for a kind of site: its preset, the skeleton replaced by the file that holds it. */
function kindReference(kind, root) {
  const section = kindSection(kind, root).replace(FENCE, `The skeleton of the page is \`assets/templates/${kind}.html.tpl\`: \`site new --kind ${kind}\` writes it, and you fill it in.`);
  return `${section}\n`;
}

function stacksReference(root) {
  const rows = readJson(root, "packages/ai/src/stacks.json").stacks.map((s) => {
    // A stack's text points at the tags of a page; here they are the starter page's
    const load = s.load.replace("the tags above, in every page", "the `<link>` and `<script>` tags of the starter page, in every page");
    return `- ${s.name} (\`${s.id}\`): ${load}.${s.ext ? ` Check it with \`--ext ${s.ext}\`.` : ""}`;
  });
  return ["# Where each stack loads LUZ", "", ...rows, ""].join("\n");
}

/**
 * The looks a site can start with, as a reference: the lists come from packages/ai/src/themes.json and the facts, and the
 * flags are the script's. Prose only; the lines of the head and the versions are the packages' own and never written here.
 */
const code = (text) => "`" + text + "`";

function themesReference(root) {
  const source = readJson(root, "packages/ai/src/themes.json");
  const facts = themesFacts(root);
  const [fallback, ...opt] = facts;
  const flags = opt.map((t) => code("--theme " + t.id) + " (with " + code("--tone " + t.tones.join(" | ")) + ", " + code(t.tone) + " when it is left out)").join(", ");
  const toneLine = (t) => t.tones.map((tone) => code(tone.id) + (tone.id === facts.find((x) => x.id === t.id).tone ? " (default)" : "") + ", " + tone.about).join("; ");
  return [
    "# The look of the site",
    "",
    "The person chooses the look in the first round, and the plan names it. " + fallback.name + " is LUZ's own and the default: nothing to link and no attribute. The others are opt-in files of " + code("@luz-ds/tokens") + ".",
    "",
    "## The looks",
    "",
    "- " + code(fallback.id) + " (default): " + source.default.about + ".",
    ...source.themes.map((t) => "- " + code(t.id) + ": " + t.about + ". Tones: " + toneLine(t) + ". A tone is one look in two colours; the person picks one for the whole page."),
    "",
    "## What the script writes",
    "",
    code("site new") + " (and " + code("new") + " and " + code("magic") + ") take " + flags + ". With neither, the page is " + fallback.name + ". " + code("--tone") + " without its theme is an error.",
    "",
    "- For " + opt.map((t) => code(t.id)).join(", ") + ": " + code("data-theme") + " and " + code("data-tone") + " on " + code("<html>") + ", and in the " + code("<head>") + ", after the tokens and before core, the stylesheet of the theme and the small script of " + code("@luz-ds/core") + " that writes " + code("data-mode") + " from the visitor's system before the first paint (the starter has no colour switch, and without the script the theme stays light).",
    "- The versions and the addresses are in the page the script wrote: take the lines from there, never from memory.",
    "",
    "## Working on a page that has one",
    "",
    "- Keep the attributes of " + code("<html>") + " and the lines of the head. A sample page you copy into the site (the landing with a service) has none: keep the ones the starter page had.",
    "- Use the same tokens as with the default look (" + code("references/design.md") + "). The theme changes their values, never the markup: no class of its own and no colour typed in the page.",
    "- The three modes are the theme's: light, dark and high contrast. High contrast is one for both tones.",
    "- A brand of its own is not a tone: it is a theme made with the luz-theme skill.",
    "- Look at the page in light and in dark with " + code("shot") + " before you say it is done: the page follows the visitor's system.",
    "",
  ].join("\n");
}

/** name, description and tools of an agent or a skill, from its front matter (a value in quotes is JSON). */
function frontOf(text) {
  const block = text.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
  const field = (key) => {
    const v = block.match(new RegExp(`^${key}:[ ]*(.*)$`, "m"))?.[1]?.trim() ?? "";
    return v.startsWith('"') ? JSON.parse(v) : v;
  };
  return { name: field("name"), description: field("description"), tools: field("tools") };
}

// What the person says matters to them, and the agent for it: the choice the skill offers. The names are checked
// against the agents the package has (tests/ai-start.test.js), so an agent renamed or removed fails there.
const BY_NEED = [
  ["Usable by everyone, with a keyboard, a screen reader or a small screen", "luz-agent-accessibility"],
  ["Easy to understand and to use, and good to look at", "luz-agent-ux"],
  ["Fast to load and quick to answer, on a phone too", "luz-agent-optimiza"],
  ["Found by search engines and cited by AI assistants", "luz-agent-seogeo"],
  ["Clear about personal data, cookies and the other legal points of a site in the European Union", "luz-agent-legal"],
];

// The same for the small skills: what the person says matters, and the skill for it (checked against the folders)
const SKILL_NEED = [
  ["A README in plain, specific language, with true facts", "luz-readme"],
  ["The colours, fonts and corners of their own brand on LUZ, in light, dark and high contrast", "luz-theme"],
  ["A site that already exists, moved to LUZ one page at a time", "luz-migrate"],
  ["Pages or catalogs of strings in another language, with a glossary and a translation a person still has to review", "luz-translate"],
  ["The head of the pages and the files around it (description, social cards, structured data, robots.txt, sitemap) written correctly", "luz-meta"],
  ["The MIT licence and the notices of third-party work next to what the project publishes", "luz-license"],
];

function skillsReference(root) {
  const dir = join(root, SKILL, "assets", "skills");
  const skills = readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort().map((n) => frontOf(readFileSync(join(dir, n, "SKILL.md"), "utf-8")));
  return [
    "# The skills of luz-ai",
    "",
    "Small skills of one task each, apart from the agents, which review. Offer the one that fits what the person says matters to them. Never offer one they do not need. A skill has no field.",
    "",
    "## By what matters to the person",
    "",
    ...SKILL_NEED.map(([need, name]) => `- ${need}: \`${name}\`.`),
    "",
    "## Skills",
    "",
    "`skill add <name>` (or `add <name>`) writes the skill folder in `.agents/skills` and in `.claude/skills`. Once added, the person asks the assistant for it by name.",
    "",
    ...skills.map((s) => `- \`${s.name}\`: ${s.description}`),
    "",
  ].join("\n");
}

function agentsReference(root) {
  const dir = join(root, SKILL, "assets");
  const agents = readdirSync(join(dir, "agents")).filter((f) => f.endsWith(".md")).sort().map((f) => frontOf(readFileSync(join(dir, "agents", f), "utf-8")));
  return [
    "# The agents of luz-ai",
    "",
    "Offer the one that fits what the person says matters to them. Never offer one they do not need. `agent list` gives the fields of each agent. Every agent is named `luz-agent-<word>`, the word being what it looks after.",
    "",
    "## By what matters to the person",
    "",
    ...BY_NEED.map(([need, name]) => `- ${need}: \`${name}\`.`),
    "",
    "## Agents",
    "",
    "`agent add <name> --for <assistants>` writes it for Claude Code, Gemini CLI or Codex. An agent with no field is written as it is. A field left out of one that has fields stays `[ADAPT: …]`, and the agent stops and asks until it is filled.",
    "",
    ...agents.map((a) => `- \`${a.name}\` (tools: ${a.tools}): ${a.description}`),
    "",
  ].join("\n");
}

// The components a page is built from, by the id of the block "Copy the markup" on their docs page (code-<id>), with the line
// that says when to use each. The markup is read from the page, so it is never typed twice: a block renamed or removed fails
// the build, and a class in it that no classes.json has fails tests/ai-design.test.js.
const COMPONENTS = [
  ["Layout", "components/layout.html", [
    ["objects-page", "A page: the header, the main content in a centred column, the footer."],
    ["objects-shell", "An app: a sidebar and the main area. Only with four destinations or more."],
    ["objects-actions", "Two columns that stack on a phone, and a row of two or three actions."],
    ["objects-grid", "As many equal columns as fit, none narrower than 16rem."],
    ["objects-list", "A list of cards laid out as a grid."],
    ["objects-media", "An icon or a picture next to its text."],
  ]],
  ["Forms", "components/form-inputs.html", [["text", "A text field: label, control, help text and error."]]],
  ["Forms", "components/form-addresses.html", [["email", "An e-mail address."]]],
  ["Forms", "components/form-other.html", [["number", "A number, with its unit in the label."]]],
  ["Forms", "components/form-dates.html", [["date", "A date."]]],
  ["Forms", "components/form-inputs.html", [["textarea", "A text of several lines."]]],
  ["Forms", "components/form-other.html", [["range", "A value on a scale, with its output."]]],
  ["Choices", "components/form-choice.html", [
    ["select", "One option of a list longer than five."],
    ["checkbox", "Several options of a short list, in a group."],
    ["radio", "One option of two to five, all visible."],
    ["switch", "A setting that takes effect at once."],
  ]],
  ["Groups of fields", "components/form-field-parts.html", [
    ["fieldset", "Related fields under one legend."],
  ]],
  ["Actions", "components/button.html", [
    ["button", "The one main action of the view: primary. The others are secondary, outline or ghost."],
    ["button-link", "A link that looks like a button: it goes somewhere, it does not act."],
    ["button-icon-only", "A square button with only an icon, named by hidden text; aria-pressed when it is on or off."],
  ]],
  ["Actions", "components/dropdown.html", [["dropdown", "A menu of actions behind one button."]]],
  ["Actions", "components/copy-button.html", [["copy", "Copies a text, and says it did."]]],
  ["Content", "components/card.html", [["card", "One item of a set: a title, a short text, an action."]]],
  ["Content", "components/table.html", [
    ["table", "Rows and columns of data, with a horizontal scroll inside its wrapper."],
    ["table-sort", "A table the reader sorts by a column."],
  ]],
  ["Content", "components/accordion.html", [["accordion", "Sections the reader opens one at a time: options that are rarely changed."]]],
  ["Content", "components/tabs.html", [["tabs", "Two to five views of the same thing, one at a time."]]],
  ["Content", "components/code.html", [["code-block", "A block of code or of generated text."]]],
  ["Content", "components/figure.html", [["figure", "A picture, a chart or a code sample with its caption."]]],
  ["Content", "components/prose.html", [["prose", "Running text written elsewhere (Markdown, a CMS)."]]],
  ["Content", "components/tag.html", [["tag", "A short label of a category."], ["badge", "A count or a status next to a name."]]],
  ["Feedback", "components/alert.html", [["alert", "A message that stays: a result, a warning, an error of the whole form."]]],
  ["Feedback", "components/toast.html", [["toast", "A short message after an action, that goes away. The module `@luz-ds/core/toast` shows it: `showToast(message)`."]]],
  ["Feedback", "components/progress.html", [["progress", "How far a task has gone."]]],
  ["Feedback", "components/meter.html", [["meter", "A measure within a known range."]]],
  ["Feedback", "components/modal.html", [["modal", "A question that must be answered before going on. Rarely the right choice."]]],
  ["Navigation", "components/breadcrumb.html", [["breadcrumb", "Where the page is in a tree of three levels or more."]]],
  ["Navigation", "components/pagination.html", [["pagination", "The pages of a long list."]]],
  ["Navigation", "components/skip-link.html", [["skip-link", "The first link of every page, to the main content."]]],
  ["Catalog: the parts of a page", "catalog/site-header.html", [["site-header", "The header of a site: the name and its links."]]],
  ["Catalog: the parts of a page", "catalog/navbar.html", [["navbar", "The links of the header, folded behind a button on a phone."]]],
  ["Catalog: the parts of a page", "catalog/hero.html", [["hero", "The top of a landing page: the headline, the benefit, one action."]]],
  ["Catalog: the parts of a page", "catalog/section.html", [["section", "A section of a landing page with its title."]]],
  ["Catalog: the parts of a page", "catalog/stat.html", [["stat", "A figure and what it counts."]]],
  ["Catalog: the parts of a page", "catalog/page-header.html", [["page-header", "The title and the lead of an inner page."]]],
  ["Catalog: the parts of a page", "catalog/faq.html", [["faq", "Questions and answers."]]],
  ["Catalog: the parts of a page", "catalog/site-footer.html", [["site-footer", "The footer of a site."]]],
  ["Catalog: apps", "catalog/sidebar.html", [["sidebar", "The navigation of an app with four views or more."]]],
  ["Catalog: apps", "catalog/app-bar.html", [["app-bar", "The bar at the top of an app: the product and the account."]]],
  ["Catalog: apps", "catalog/dashboard.html", [["dashboard", "Panels of figures and data."]]],
  ["Catalog: apps", "catalog/tool.html", [["tool", "A page that is a tool: the settings and the result, side by side when both fit."]]],
  ["Catalog: apps", "catalog/bar-list.html", [["bar-list", "Named values compared as bars."]]],
];

/** The block "Copy the markup" whose code has the id `code-<id>` on a docs page, decoded. */
function markupOf(root, page, id) {
  const html = readFileSync(join(root, "apps/docs/pages", page), "utf-8");
  const m = new RegExp(`<pre\\b[^>]*\\bdata-lang="html"[^>]*>\\s*<code id="code-${id}">([\\s\\S]*?)</code>\\s*</pre>`).exec(html);
  if (!m) throw new Error(`build-ai-facts: apps/docs/pages/${page} has no html block with the id code-${id}, which COMPONENTS names`);
  const code = decodeEntities(m[1]).trim();
  if (/<script\b|\son[a-z]+\s*=/i.test(code)) throw new Error(`build-ai-facts: code-${id} of ${page} has a script: pick a block of markup only`);
  return code;
}

/** The stylesheets of catalog a block of markup needs: the files of its luz- classes that only catalog has, and of its elements. */
function catalogNeeds(root, code) {
  const core = new Set(readJson(root, "packages/core/dist/classes.json").classes.map((c) => c.name));
  const files = new Map(readJson(root, "packages/catalog/dist/classes.json").classes.filter((c) => !core.has(c.name)).map((c) => [c.name, c.files ?? []]));
  const used = new Set([...code.matchAll(/\bclass="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/)));
  for (const { tagName, stylesheet } of readJson(root, "packages/catalog/dist/custom-elements.json").modules.flatMap((m) => m.declarations ?? [])) if (stylesheet && !files.has(tagName)) files.set(tagName, [stylesheet]);
  for (const [, tag] of code.matchAll(/<(luz-[a-z-]+)/g)) used.add(tag);
  return [...new Set([...used].flatMap((name) => files.get(name) ?? []))].sort();
}

/** The names of the tokens a site's own CSS reads, by family: the semantic ones and the steps, never a primitive or a knob. */
function tokenNames(root) {
  const css = readFileSync(join(root, "packages/tokens/dist/luz-tokens.css"), "utf-8");
  const primitives = Object.keys(readJson(root, "packages/tokens/tokens.json").color ?? {});
  const knobs = new Set(["--luz-space-unit", "--luz-type-base", "--luz-type-ratio"]);
  const names = [...new Set([...css.matchAll(/(--luz-[a-z0-9-]+)\s*:/g)].map((m) => m[1]))]
    .filter((n) => !knobs.has(n) && !primitives.some((f) => new RegExp(`^--luz-${f}-[0-9]+$`).test(n)) && !/^--luz-(mq|code|sidebar)-/.test(n));
  const FAMILIES = [
    ["Space (gaps, padding, margins)", /^--luz-space-/],
    ["Type sizes", /^--luz-text-(?:xs|sm|base|md|lg|xl|[0-9]xl)$/],
    ["Fonts", /^--luz-font-/],
    ["Text colours", /^--luz-text-/],
    ["Surfaces and lines", /^--luz-(?:surface|divider|outline|input)/],
    ["Brand", /^--luz-brand-/],
    ["States", /^--luz-color-/],
    ["Radius, shadow and focus", /^--luz-(?:radius|shadow|focus)/],
    ["Sizes of controls", /^--luz-control-/],
    ["Motion", /^--luz-(?:duration|easing)-/],
    ["Charts", /^--luz-chart-/],
  ];
  // Each name in the first family it matches: a size of type is never listed again with the colours of text
  const left = new Set(names);
  return FAMILIES.map(([title, re]) => {
    const list = [...left].filter((n) => re.test(n));
    list.forEach((n) => left.delete(n));
    return [title, list];
  }).filter(([, list]) => list.length);
}

/**
 * The index by need of the docs (scripts/docs-site/needs.js), one line a need: the piece, its stylesheet in catalog, and its
 * page. It covers what LUZ has, not only the blocks of this folder: an agent looks here before it writes a piece of its own.
 */
function needLines(root) {
  return needRows(scanSite(join(root, "apps/docs"), root)).map(({ need, piece, id, page, sheet }) => {
    const names = page.meta.keywords ? ` (${page.meta.keywords})` : "";
    const link = sheet && sheet !== piece ? `, ${code(sheet)}` : "";
    return `- ${need}${names}: ${code(piece)}${link}, ${page.route.slice("/docs/".length)}${id ? `#${id}` : ""}`;
  });
}

/**
 * What a page is built from, as an index (references/components.md, read whole) and one file per piece
 * (references/components/<id>.md, read when the page needs that piece): a landing reads a handful of pieces, not all of them.
 */
function componentsReferences(root) {
  const index = [
    "# Components to copy",
    "",
    "The pieces a page is built from, as LUZ documents them. This file is the index: open the file of a piece only when the page needs it, `references/components/<id>.md`, and copy its block, changing its words, never its classes. A piece that is not here is the plain HTML element, with no class, and a class of your own in `@layer site` for its look (R5). A piece of catalog needs its stylesheet linked after core: the starter page links the ones it uses, and the file of the piece names it.",
    "",
  ];
  const pieces = {};
  let group = "";
  for (const [title, page, entries] of COMPONENTS) {
    if (title !== group) index.push(...(group ? [""] : []), `## ${title}`, "");
    group = title;
    for (const [id, when] of entries) {
      const code = markupOf(root, page, id);
      const needs = catalogNeeds(root, code);
      index.push(`- \`${id}\`: ${when}`);
      pieces[id] = [`# ${id}`, "", when, ...(needs.length ? ["", `Needs ${needs.map((f) => `\`${f}\``).join(" and ")} of catalog.`] : []), "", "```html", code, "```", ""].join("\n");
    }
  }
  index.push("", "## Tokens", "", "A site's own CSS reads these names, in the layer `site`, and never a value typed again. The values are LUZ's: never redefine one in a page.", "");
  for (const [title, list] of tokenNames(root)) index.push(`- ${title}: ${list.map((n) => `\`${n}\``).join(", ")}`);
  index.push("");
  return { index: index.join("\n"), pieces };
}

/** What LUZ has for each need: to look in before a piece of one's own is written. */
function needsReference(root) {
  return ["# What LUZ has for each need", "", "Look here before you write a piece of your own. Each line is a need, other names for it in brackets, the class or the element LUZ has for it, the stylesheet of catalog to link when it is a piece of catalog, and its page in the docs of LUZ. Its markup, when it has a file, is in `references/components/`.", "", ...needLines(root), ""].join("\n");
}

/** Every generated file of the skill, by path under the repository. */
export function buildAiFiles({ root = repo } = {}) {
  const facts = buildAiFacts({ root });
  const files = { [FACTS_FILE]: `${JSON.stringify(facts, null, 2)}\n` };
  files[CHANGES_FILE] = `[\n${buildAiChanges({ root }).map((change) => `  ${JSON.stringify(change)}`).join(",\n")}\n]\n`;
  for (const kind of facts.kinds) {
    files[`${SKILL}/assets/templates/${kind}.html.tpl`] = template(kind, root);
    files[`${SKILL}/references/kinds/${kind}.md`] = kindReference(kind, root);
  }
  files[`${SKILL}/references/stacks.md`] = stacksReference(root);
  files[`${SKILL}/references/themes.md`] = themesReference(root);
  // The one accessibility agent is the reviewer of @luz-ds/check, from the same source (.claude/agents/accessibility-engineer.md)
  files[`${SKILL}/assets/agents/luz-agent-accessibility.md`] = buildAgent();
  files[`${SKILL}/references/agents.md`] = agentsReference(root);
  files[`${SKILL}/references/skills.md`] = skillsReference(root);
  const service = serviceExample(root);
  files[`${SKILL}/assets/examples/landing-service/index.html.tpl`] = service.html;
  files[`${SKILL}/assets/examples/landing-service/app.js`] = service.js;
  const { index, pieces } = componentsReferences(root);
  files[`${SKILL}/references/components.md`] = index;
  files[`${SKILL}/references/needs.md`] = needsReference(root);
  for (const [id, text] of Object.entries(pieces)) files[`${SKILL}/references/components/${id}.md`] = text;
  return files;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const [file, text] of Object.entries(buildAiFiles())) {
    mkdirSync(dirname(join(repo, file)), { recursive: true });
    writeFileSync(join(repo, file), text);
  }
}
