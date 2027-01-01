/**
 * The design of what `/luz` and `/luz magic` write (.claude/crear-luz-ai/luz-ai-magic-informe.md, 2026-11-30): a run with a
 * smaller model wrote a page the check passed and a person found bad (one narrow column, seven buttons alike, forty checkboxes
 * in view, a sidebar for three anchors). The skill now carries what that model lacked: a design guide with recipes, the markup
 * of the components, criteria of done with a score, Magic as a procedure with an example, and an app starter with no sample
 * content. The lab grades the HTML side of the criteria (`design`).
 */
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { afterAll, describe, expect, it } from "vitest";
import { buildAiFiles } from "../scripts/build-ai-facts.js";
import { designFaults, grade, loadCases } from "../tools/ai-eval/src/grade.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SKILL = join(root, "packages/ai/skills/luz");
const read = (p) => readFileSync(join(SKILL, p), "utf-8");
const md = read("SKILL.md");
const section = (title) => new RegExp(`^## ${title}\\n([\\s\\S]*?)(?=\\n## |(?![\\s\\S]))`, "m").exec(md)?.[1] ?? "";
const classes = new Set(["core", "catalog"].flatMap((p) => JSON.parse(readFileSync(join(root, `packages/${p}/dist/classes.json`), "utf-8")).classes.map((c) => c.name)));
/** Every class a text names: in a class attribute, or as a word in backticks that starts like one of LUZ's. */
const named = (text) => [
  ...[...text.matchAll(/\bclass="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/)),
  ...[...text.matchAll(/`([^`\n]+)`/g)].flatMap((m) => m[1].split(/\s+/)),
].filter((c) => /^(?:luz|o|u)-[a-z0-9_-]+$/.test(c) && !c.startsWith("luz-agent-") && !/^luz-(?:check|ai|ds|theme|readme|migrate|translate|meta|license)$/.test(c));
const tmp = [];
afterAll(() => tmp.forEach((d) => rmSync(d, { recursive: true, force: true })));

describe("the references the skill reads to design a page", () => {
  it("are design.md, done.md, components.md and magic.md, each named from SKILL.md", () => {
    for (const f of ["design.md", "done.md", "components.md", "magic.md"]) expect(md, f).toContain(`references/${f}`);
  });

  it("design.md has the rules that can be checked and a recipe for each kind of page the report found missing", () => {
    const d = read("references/design.md");
    for (const r of ["One primary action per view", "Labels have one to three words", "No sidebar under four real destinations", "never break an identifier", "Never more than three full-width buttons", "there is no \"Generate\" button"]) expect(d, r).toMatch(new RegExp(r.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"));
    for (const r of ["Tool: settings and a result", "Dashboard", "List and detail", "Long form", "Landing page", "Landing page with an integrated service", "Article and documentation"]) expect(d, r).toMatch(new RegExp(`^### ${r}`, "m"));
    expect(d).toMatch(/^## What not to ship/m);
  });

  it("done.md has the criteria at the three widths and the score of nine points, 0 to 2, done at every 2 or with the reason of each 1", () => {
    const d = read("references/done.md");
    for (const w of ["390", "820", "1440"]) expect(d).toContain(w);
    const rows = d.slice(d.indexOf("## Score")).split("\n").filter((l) => /^\| [A-Z]/.test(l) && !l.startsWith("| Point"));
    expect(rows.map((l) => l.split("|")[1].trim())).toEqual(["Hierarchy", "Layout", "Main action", "Form", "Phone", "Answer", "Type", "Colour", "States"]);
    expect(d).toMatch(/0 \(missing\), 1 \(there, but weak\) or 2 \(right\)/);
    expect(d).toMatch(/Fix everything at 0/);
    expect(d).toMatch(/you are done when every point is 2, or when each point left at 1 has its reason written in the report/);
    expect(d).toMatch(/Open every picture and say in one line what you see in it/);
    expect(d).toMatch(/If `shot` found no browser or wrote no picture/);
    expect(d).toMatch(/`design\/primary-many`, `design\/sidebar-few`, `design\/form-crowded`\): a warning there is a point at 0/);
  });

  it("name no class that LUZ does not have: design, done, magic, components, the kinds and the reviewers", () => {
    const files = ["references/design.md", "references/done.md", "references/magic.md", "references/components.md", ...readdirSync(join(SKILL, "references/components")).map((f) => `references/components/${f}`), "references/reviewers.md", ...["landing", "blog", "app", "docs"].map((k) => `references/kinds/${k}.md`)];
    for (const f of files) expect(named(read(f)).filter((c) => !classes.has(c)), f).toEqual([]);
  });
});

describe("components.md", () => {
  const index = read("references/components.md");
  const pieces = readdirSync(join(SKILL, "references/components")).sort();
  const text = [index, ...pieces.map((f) => read(`references/components/${f}`))].join("\n");

  it("is written by the generator from the docs pages, so it never drifts", () => {
    expect(buildAiFiles()["packages/ai/skills/luz/references/components.md"]).toBe(index);
  });

  it("is an index read whole and one file per piece read on demand: the index holds no markup, each piece is one block (informe-skills-luz.md, change 12)", () => {
    expect(index).not.toMatch(/```html/);
    expect(index.split("\n").length).toBeLessThan(150);
    expect(pieces.length).toBeGreaterThan(40);
    for (const f of pieces) {
      const id = f.replace(/\.md$/, "");
      expect(index, id).toContain(`- \`${id}\`: `);
      expect(read(`references/components/${f}`).match(/```html/g), f).toHaveLength(1);
    }
    expect(md).toContain("references/components/");
  });

  it("has the markup the report had to look for in the repository: the field, the select, the checkbox, the fieldset, the buttons, the table", () => {
    for (const c of ["luz-field", "luz-select", "luz-check-group", "luz-fieldset", "luz-btn--primary", "luz-table-wrap", "o-shell", "o-grid--split"]) expect(text, c).toContain(c);
    expect(text).not.toMatch(/<script\b/);
  });

  it("says the stylesheet of catalog a piece needs, and lists the tokens by family with no primitive", () => {
    expect(text).toMatch(/Needs `components\/sidebar\.css` of catalog/);
    expect(text).toMatch(/^- Space \(gaps, padding, margins\): `--luz-space-/m);
    expect(text).not.toMatch(/--luz-space-unit|--luz-type-ratio|--luz-[a-z]+-[0-9]{2,3}\b/);
  });

  it("is what R5 points to: a piece that is not there is the plain element", () => {
    const r5 = section("Rules").split("\n").find((l) => l.startsWith("- **R5**"));
    expect(r5).toMatch(/`references\/components\.md`/);
    expect(r5).toMatch(/is the plain HTML element, with no class/);
  });
});

describe("Magic and the steps", () => {
  const magic = section("Magic");
  const steps = section("Steps");
  const ref = read("references/magic.md");

  it("Magic works in the order of magic.md, says the spec with its decisions, and keeps the prototype small", () => {
    expect(magic).toMatch(/Work in the order of `references\/magic\.md`/);
    expect(magic).toMatch(/the five lines of the spec/);
    expect(magic).toMatch(/one view and one main action first/);
  });

  it("Magic fills the page from the recipe and the components, scores it with done.md, and asks luz-agent-ux when it is there", () => {
    expect(magic).toMatch(/recipe of `references\/design\.md` and the markup of `references\/components\.md`/);
    expect(magic).toMatch(/go through `references\/done\.md` and fix every point at 0/);
    expect(magic).toMatch(/helper called `luz-agent-ux` \(the agent of luz-ai, which only reads\), ask it to review the page and apply what it marks high priority, within R5 and R9/);
    expect(magic).toMatch(/with the score of `references\/done\.md`/);
  });

  it("magic.md decides the kind by what the visitor does, writes a spec of five lines, caps the script, and ends with an example", () => {
    expect(ref).toMatch(/\| Is the tool itself, used again and again: settings and a result, a dashboard, a back office \| app \|/);
    expect(ref).toMatch(/If none fits, take landing, the simplest/);
    expect(ref).toMatch(/^## 2\. Write a short spec/m);
    expect(ref).toMatch(/never more than five files of JavaScript/);
    expect(ref).toMatch(/^## Example/m);
    expect(ref.match(/^## \d\. /gm)).toHaveLength(8);
  });

  it("steps 6, 7 and 8 read the design, score the page and report the score", () => {
    expect(steps).toMatch(/6\. \*\*Fill in the page by editing the file\*\* \(R3, W1, W4, W5\)\. First read `references\/design\.md`/);
    expect(steps).toMatch(/remove a part the recipe does not use/);
    expect(steps).toMatch(/7\. \*\*Check and look\*\*[^\n]*`references\/done\.md`/);
    expect(steps).toMatch(/8\. \*\*Report\*\*[^\n]*the score of `references\/done\.md`/);
  });

  it("the reviewers have a design list, and a tool that needs a script says so in a noscript", () => {
    const r = read("references/reviewers.md");
    expect(r).toMatch(/^## Design$/m);
    expect(r).toMatch(/says in a `<noscript>` what does not work and why/);
    expect(r).toMatch(/`nav` when there is navigation/);
  });
});

describe("found by the lab with Haiku: an empty back office, and a converter whose result was below the first screen (2026-11-30)", () => {
  const magic = section("Magic");
  const design = read("references/design.md");
  const ref = read("references/magic.md");

  it("a prototype of an app or a tool is shown full: sample rows, marked as sample on the page, beside the empty state", () => {
    expect(magic).toMatch(/except the sample data of an app or a tool, marked as sample on the page/);
    expect(ref).toMatch(/Show the page full: an app or a tool gets a few rows of sample data, with a line on the page that says "Sample data"/);
  });

  it("the hero of a landing page with an integrated service is the tool, laid out by luz-tool, its result in the first screen", () => {
    const recipe = design.slice(design.indexOf("### Landing page with an integrated service"), design.indexOf("### Article and documentation"));
    expect(recipe).toMatch(/<section class="luz-hero" aria-labelledby="hero-title">/);
    expect(recipe).toMatch(/<div class="luz-tool">/);
    expect(recipe).toMatch(/result is in the first screen at 1440 px/);
  });

  it("shot is run with --target only, and a primary action below the first screen at 1440 px is a 0 to fix", () => {
    expect(magic).toMatch(/run `shot --target …`, and again after every change of the layout/);
    expect(ref).toMatch(/Give it --target and nothing else/);
    expect(ref).toMatch(/below the first screen at 1440 px, Layout is 0: move the result up/);
  });
});

describe("informe-skills-luz.md (2026-11-30): recipes for how a page looks and answers, not only what it must not do", () => {
  const design = read("references/design.md");
  const part = (title) => design.slice(design.indexOf(`## ${title}`), design.indexOf("\n## ", design.indexOf(`## ${title}`) + 3));

  it("chooses a direction before building: one of four compositions, the voice of the type and the density", () => {
    const d = part("Choose a direction first");
    for (const c of ["*Split*", "*Stacked*", "*Editorial*", "*Tool first*"]) expect(d, c).toContain(c);
    expect(d).toMatch(/voice of the type/);
    expect(d).toMatch(/density/);
  });

  it("gives the type with numbers: the step, the line height, the letter spacing and the longest line of each part", () => {
    const t = part("Typography");
    for (const row of ["Display title", "Page title", "Section title", "Lead", "Body", "Label over a section or a field", "Help text"]) expect(t, row).toMatch(new RegExp(`^\\| ${row}`, "m"));
    expect(t).toMatch(/`max-inline-size: 45ch`/);
    expect(t).toMatch(/`max-inline-size: 65ch`/);
    expect(t).toMatch(/--luz-text-base` \| 1\.6/);
  });

  it("gives one accent, the neutrals, one radius, one shadow, one width and one rhythm, all as tokens", () => {
    const c = part("Colour and rhythm");
    for (const token of ["--luz-surface-page", "--luz-surface", "--luz-divider", "--luz-text-primary", "--luz-brand-fill", "--luz-radius-md", "--luz-shadow-sm", "--luz-content-max"]) expect(c, token).toContain(token);
    expect(c).toMatch(/luz-theme skill/);
  });

  it("lists every state of interaction with its LUZ markup", () => {
    const s = part("States of interaction");
    for (const state of ["Copy", "Result made", "Empty", "No results", "Loading", "Error of the page", "Error of a field", "Disabled", "Focus", "Keyboard", "Less motion"]) expect(s, state).toMatch(new RegExp(`^\\| ${state} \\|`, "m"));
    expect(s).toMatch(/class="luz-copy-btn"/);
    expect(s).toMatch(/prefers-reduced-motion/);
  });

  it("answers each no with a way: a piece LUZ lacks, a size between steps, a brand, motion; and what replaces social proof", () => {
    const n = part("When LUZ has no piece for it");
    expect(n).toMatch(/a class of your own \(no `luz-`, `o-` or `u-` prefix\) in the project's own CSS, outside any layer/);
    expect(n).toMatch(/Never a copy of a LUZ component under another name/);
    const p = part("When there is no social proof");
    expect(p).toMatch(/figures about the product itself/);
    expect(p).toMatch(/privacy, said first/);
  });

  it("every class those recipes name exists, and the CSS of the type passes the check", () => {
    expect(named(design).filter((c) => !classes.has(c))).toEqual([]);
    expect(design).toContain("clamp(var(--luz-text-3xl), calc(var(--luz-text-2xl) + 3vw), calc(var(--luz-text-4xl) * 1.6))");
  });
});

describe("the landing starter and its sample page with an integrated service (informe-skills-luz.md, changes 8 and 13)", () => {
  const tpl = read("assets/templates/landing.html.tpl");
  const page = read("assets/examples/landing-service/index.html.tpl");
  const js = read("assets/examples/landing-service/app.js");

  it("the starter has no picture that does not exist", () => {
    expect(tpl).not.toMatch(/shop\.jpg|<img\b/);
  });

  it("the sample page works before its script: the example, its result and its status are in the HTML, the limit under the field", () => {
    expect(page).toMatch(/<textarea[^>]*maxlength="10000"[^>]*>The quick brown fox/);
    expect(page).toMatch(/<output id="result"[^>]*>The Quick Brown Fox/);
    expect(page).toMatch(/<p id="status" role="status">43 characters, Title Case\.<\/p>/);
    expect(page).toMatch(/Up to 10,000 characters\./);
    expect(page).toMatch(/<div class="luz-tool">/);
    expect(page).toMatch(/<noscript>/);
    expect(page).not.toContain("…");
  });

  it("its script answers every action: Copied, and the text selected with a word on the keyboard when the clipboard is refused", () => {
    expect(js).toMatch(/copy\.textContent = "Copied"/);
    expect(js).toMatch(/press Ctrl\+C, or Cmd\+C on a Mac/);
    expect(js).not.toMatch(/innerHTML|eval\(|fetch\(/);
  });

  it("the page passes the check, and its facts stand where social proof would", () => {
    // A text for the person's site, so .tpl (RL-12): checked as the index.html it becomes
    const d = mkdtempSync(join(tmpdir(), "luz-service-"));
    tmp.push(d);
    writeFileSync(join(d, "index.html"), page);
    const r = spawnSync(process.execPath, [join(root, "packages/check/dist/luz-check.js"), d], { encoding: "utf-8" });
    expect(r.status, r.stdout).toBe(0);
    expect(r.stdout).toMatch(/0 blocking and 0 warnings/);
    expect(page).toMatch(/0 bytes uploaded/);
    expect(read("references/kinds/landing.md")).toMatch(/show facts the page can prove/);
  });
});

describe("the app starter", () => {
  const tpl = read("assets/templates/app.html.tpl");
  const kind = read("references/kinds/app.md");

  it("has no sample content: no brand, no person, no order, only marks to fill in", () => {
    expect(tpl).not.toMatch(/Bodega|Ana Ruiz|INV-0042|1,204|Latest orders/);
    expect(tpl).toMatch(/<h1 class="luz-dashboard__title">…<\/h1>/);
  });

  it("says what to remove: the sidebar under four views, the account menu with no accounts", () => {
    expect(tpl).toMatch(/<!-- the sidebar, from four views up: under four, remove it and the toggle below -->/);
    expect(tpl).toMatch(/<!-- the account menu: remove it when there are no accounts -->/);
  });

  it("the kind says a tool of one view has no sidebar, and how its script is written", () => {
    expect(kind).toMatch(/A tool of one view \(settings and a result\) is an app with no sidebar/);
    expect(kind).toMatch(/^### JavaScript/m);
    expect(kind).toMatch(/`createElement` and `textContent`, never `innerHTML`/);
    expect(kind).toMatch(/`<noscript>`/);
  });
});

describe("the lab grades the design the HTML shows", () => {
  it("has a magic case for each kind of page the recipes cover, each graded by design, with no question before the write", () => {
    const cases = loadCases(root).filter((c) => /^magic-/.test(c.id));
    expect(cases.map((c) => c.id)).toEqual(["magic-tool", "magic-dashboard", "magic-blog", "magic-docs", "magic-converter"]);
    for (const c of cases) {
      expect(c.prompt, c.id).toMatch(/^\/luz magic /);
      expect(c.checks, c.id).toEqual(expect.arrayContaining(["luz-check", "design", "only-target", "no-placeholder"]));
      expect(c.transcript, c.id).not.toContain("asked-before-write");
    }
    expect(cases.find((c) => c.id === "magic-blog").lang).toBe("es");
  });

  const page = (body) => `<!doctype html><html lang="en"><head><title>T</title></head><body>${body}</body></html>`;
  const field = (label) => `<label for="a">${label}</label><input id="a">`;

  it("passes one primary action, short labels, a sidebar of four links and a long form in fieldsets", () => {
    const links = '<a class="luz-sidebar__link" href="a/">A</a>'.repeat(4);
    const form = `<form><fieldset>${field("Country").repeat(8)}</fieldset><button class="luz-btn luz-btn--primary">Make</button></form>`;
    expect(designFaults(page(`<nav class="luz-sidebar">${links}</nav><main>${form}</main>`))).toEqual([]);
  });

  it("finds two primary actions, a long label, a sidebar of three links, eight loose controls and a sample of the starter", () => {
    const faults = designFaults(page(`<nav class="luz-sidebar">${'<a class="luz-sidebar__link" href="#a">A</a>'.repeat(3)}</nav>
      <form>${field("Phone (national number with leading 0, not routable)")}${field("B").repeat(7)}</form>
      <a class="luz-btn luz-btn--primary" href="a/">A</a><a class="luz-btn luz-btn--primary" href="b/">B</a><img src="shop.jpg" alt="">`));
    expect(faults).toEqual([
      "2 primary actions",
      'a label of more than five words: "Phone (national number with leading 0, not routable)"',
      "a sidebar of 3 links",
      "a form of 8 controls with no fieldset or details",
      "left from the starter: shop.jpg",
    ]);
  });

  it("is a check of the case magic-tool, the description of the report, with no question before the write", () => {
    const c = loadCases(root).find((x) => x.id === "magic-tool");
    expect(c.prompt).toMatch(/^\/luz magic .*fake QA data by country and category/);
    expect(c.checks).toEqual(expect.arrayContaining(["luz-check", "design", "only-target"]));
    expect(c.transcript).not.toContain("asked-before-write");
    const d = mkdtempSync(join(tmpdir(), "luz-design-"));
    tmp.push(d);
    mkdirSync(join(d, "site"));
    writeFileSync(join(d, "site/index.html"), page('<main><h1>Fake data</h1><button class="luz-btn luz-btn--primary">A</button><button class="luz-btn luz-btn--primary">B</button></main>'));
    const report = grade("magic-tool", d, { root });
    expect(report.checks.find((x) => x.id === "design")).toMatchObject({ ok: false, detail: "site/index.html: 2 primary actions" });
  });
});
