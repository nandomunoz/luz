/**
 * The design of what `/luz` and `/luz magic` write (.claude/crear-luz-ai/luz-ai-magic-informe.md, 2026-11-30): a run with a
 * smaller model wrote a page the check passed and a person found bad (one narrow column, seven buttons alike, forty checkboxes
 * in view, a sidebar for three anchors). The skill now carries what that model lacked: a design guide with recipes, the markup
 * of the components, criteria of done with a score, Magic as a procedure with an example, and an app starter with no sample
 * content. The lab grades the HTML side of the criteria (`design`).
 */
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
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
].filter((c) => /^(?:luz|o|u)-[a-z0-9_-]+$/.test(c) && !c.startsWith("luz-agent-") && !/^luz-(?:check|ai|ds)$/.test(c));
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

  it("done.md has the criteria at the three widths and the score of six points, 0 to 2, with every 0 fixed", () => {
    const d = read("references/done.md");
    for (const w of ["390", "820", "1440"]) expect(d).toContain(w);
    const rows = d.slice(d.indexOf("## Score")).split("\n").filter((l) => /^\| [A-Z]/.test(l) && !l.startsWith("| Point"));
    expect(rows.map((l) => l.split("|")[1].trim())).toEqual(["Hierarchy", "Layout", "Main action", "Form", "Phone", "Answer"]);
    expect(d).toMatch(/0 \(missing\), 1 \(there, but weak\) or 2 \(right\)/);
    expect(d).toMatch(/Fix everything at 0/);
    expect(d).toMatch(/If `shot` found no browser or wrote no picture/);
    expect(d).toMatch(/`design\/primary-many`, `design\/sidebar-few`, `design\/form-crowded`\): a warning there is a point at 0/);
  });

  it("name no class that LUZ does not have: design, done, magic, components, the kinds and the reviewers", () => {
    const files = ["references/design.md", "references/done.md", "references/magic.md", "references/components.md", "references/reviewers.md", ...["landing", "blog", "app", "docs"].map((k) => `references/kinds/${k}.md`)];
    for (const f of files) expect(named(read(f)).filter((c) => !classes.has(c)), f).toEqual([]);
  });
});

describe("components.md", () => {
  const text = read("references/components.md");

  it("is written by the generator from the docs pages, so it never drifts", () => {
    expect(buildAiFiles()["packages/ai/skills/luz/references/components.md"]).toBe(text);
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
    expect(steps).toMatch(/6\. \*\*Fill in the page by editing the file\*\* \(R3\)\. First read `references\/design\.md`/);
    expect(steps).toMatch(/remove a part the recipe does not use/);
    expect(steps).toMatch(/7\. \*\*Check\*\*[^\n]*`references\/done\.md`/);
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
    expect(magic).toMatch(/run `shot --target …` once/);
    expect(ref).toMatch(/Give it --target and nothing else/);
    expect(ref).toMatch(/below the first screen at 1440 px, Layout is 0: move the result up/);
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
