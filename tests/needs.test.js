/**
 * The index by need (dev/FRICTION.md, "An agent rebuilt pieces LUZ already
 * has"): who needs "a confirmation before deleting" does not know the name
 * modal, and the A–Z index only helps with the name.
 *
 * One source, the `needs` key in the front matter of each page of core and
 * catalog (scripts/docs-site/needs.js says its form), and four readers of it,
 * which must say the same (red line 19): the page /docs/get-started/find/,
 * llms.txt, references/components.md of the luz skill and the site's search.
 * With it, the check as a tool of the project: proposed, never installed.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { renderLlmsTxt } from "../scripts/docs-site/ai.js";
import { buildSearchIndex, renderPage, scanSite } from "../scripts/docs-site/site.js";
import { buildAiFiles } from "../scripts/build-ai-facts.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(root, path), "utf8");
const site = scanSite(join(root, "apps/docs"), root);
/** A list of classes and the keyframes: reference pages, with no piece to choose. */
const NO_PIECE = new Set(["apps/docs/pages/catalog/classes.html", "apps/docs/pages/components/keyframes.html"]);
const pages = [...site.byRoute.values()].filter((page) => ["components", "catalog"].includes(page.meta.area) && page.meta.files && !NO_PIECE.has(page.file));

const NEEDS = "scripts/docs-site/needs.js";
/** The module, or a failure that says it is not there. */
async function needsModule() {
  if (!existsSync(join(root, NEEDS))) expect.fail(`${NEEDS} does not exist`);
  return import(/* @vite-ignore */ `../${NEEDS}`);
}
const rows = async () => (await needsModule()).needRows(site);

describe("the needs of the pages", () => {
  it("every page of a component of core or of catalog says what it is for", () => {
    expect(pages.length).toBeGreaterThan(50);
    expect(pages.filter((page) => !page.meta.needs).map((page) => page.file)).toEqual([]);
  });

  it.skipIf(!existsSync(join(root, "packages/catalog/dist/classes.json")))("names only classes and elements that LUZ has", async () => {
    const manifest = (pkg, file) => JSON.parse(read(`packages/${pkg}/dist/${file}.json`));
    const names = new Set(["core", "catalog"].flatMap((pkg) => manifest(pkg, "classes").classes.map(({ name }) => `.${name}`)));
    const tags = new Set(["core", "catalog"].flatMap((pkg) => manifest(pkg, "custom-elements").modules.flatMap((m) => m.declarations ?? []).map(({ tagName }) => tagName)));
    const wrong = (await rows()).filter(({ piece }) => (piece.startsWith(".") && !names.has(piece)) || (piece.startsWith("<luz-") && !tags.has(piece.slice(1, -1).split(" ")[0])));
    expect(wrong.map(({ need, piece }) => `${need} = ${piece}`)).toEqual([]);
  });

  it("says each need once", async () => {
    const needs = (await rows()).map(({ need }) => need.toLowerCase());
    expect(needs.filter((need, i) => needs.indexOf(need) !== i)).toEqual([]);
  });

  it.each([
    ["a confirmation", /confirm|dialog/i, ".luz-modal"],
    ["a file field", /\bfile\b/i, null],
    ["figures of a column that line up", /amount|figures|numbers/i, null],
  ])("answers what the agents of the log rebuilt: %s", async (_, need, piece) => {
    const found = (await rows()).filter((row) => need.test(row.need));
    expect(found.length).toBeGreaterThan(0);
    if (piece) expect(found.map((row) => row.piece)).toContain(piece);
  });

  it.each(["modal", "snackbar", "chip", "badge", "drawer", "dropdown", "popup"])("has the name another system uses, %s, in llms.txt", (name) => {
    expect(renderLlmsTxt(site, { siteUrl: "https://luzds.com/" }).split("## By need")[1]?.split("\n## ")[0].toLowerCase()).toMatch(new RegExp(`\\b${name}s?\\b`));
  });
});

describe("parseNeeds()", () => {
  const body = '<h2 id="variants">Variants</h2> <code>luz-badge</code> <code>&lt;luz-search&gt;</code>';
  const at = { file: "x.html", body };

  it("reads the need, the piece and the part of the page", async () => {
    const { parseNeeds } = await needsModule();
    expect(parseNeeds("a count on a button = .luz-badge #variants; a search = <luz-search>", at)).toEqual([
      { need: "a count on a button", piece: ".luz-badge", id: "variants" },
      { need: "a search", piece: "<luz-search>", id: "" },
    ]);
    expect(parseNeeds(undefined, at)).toEqual([]);
  });

  it.each([
    ["with no piece", "a count on a button", /x\.html/],
    ["with an id the page does not have", "a count = .luz-badge #nope", /#nope/],
    ["with a piece the page never names", "a count = .luz-gone", /luz-gone/],
  ])("fails the build on an entry %s", async (_, value, message) => {
    const { parseNeeds } = await needsModule();
    expect(() => parseNeeds(value, at)).toThrow(message);
  });

  it("belongs to the pages of core and catalog only", async () => {
    const { parseNeeds } = await needsModule();
    expect(() => parseNeeds("a count = .luz-badge", { ...at, area: "tokens" })).toThrow(/needs/);
  });
});

describe("one source, four readers", () => {
  const text = (html) => html.replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&quot;", '"').replaceAll("&#39;", "'").replaceAll("&amp;", "&");

  it("the page Find a piece has every need, in tables by area and group", async () => {
    const page = site.byRoute.get("/docs/get-started/find/");
    expect(page, "the page /docs/get-started/find/").toBeDefined();
    const html = text(String(renderPage(page, site)));
    expect((await rows()).filter(({ need, piece }) => !html.includes(need) || !html.includes(piece)).map(({ need }) => need)).toEqual([]);
  });

  it("llms.txt has every need with the link of its page", async () => {
    const txt = renderLlmsTxt(site, { siteUrl: "https://luzds.com/" });
    expect((await rows()).filter(({ need, page, id }) => !txt.includes(`[${need}](https://luzds.com${page.route}${id ? `#${id}` : ""})`)).map(({ need }) => need)).toEqual([]);
  });

  it("references/components.md of the skill has every need", async () => {
    const [, file] = Object.entries(buildAiFiles({ root })).find(([path]) => path.endsWith("references/components.md")) ?? [];
    expect((await rows()).filter(({ need }) => !String(file).includes(`- ${need}`)).map(({ need }) => need)).toEqual([]);
    expect(read("packages/ai/skills/luz/SKILL.md")).toContain('look for the need in its section "By need"');
  });

  it("the search of the site finds them", async () => {
    const index = JSON.stringify(buildSearchIndex(site));
    expect((await rows()).filter(({ need }) => !index.includes(JSON.stringify(need).slice(1, -1))).map(({ need }) => need)).toEqual([]);
  });
});

describe("the check as a tool of the project", () => {
  const INSTALL = "@luz-ds/check";

  it("Install LUZ has a section for it, with the command and the script", () => {
    const html = read("apps/docs/pages/get-started/index.html");
    expect(html).toContain('<h2 id="check"');
    expect(html).toContain(`pnpm add -D ${INSTALL}`);
    expect(html).toContain("&quot;check:luz&quot;");
  });

  it.each(["tokens", "core", "catalog", "check", "ai"])("the README of %s tells an agent to propose it, and to wait for a yes", (name) => {
    const block = read(`packages/${name}/README.md`).split("<!-- luz:ai-agents:start -->")[1];
    const line = block.split("\n").find((l) => l.includes(`npm install --save-dev ${INSTALL}`));
    expect(line).toContain("propose");
    expect(line).toContain("only when the person says yes");
    expect(line).toContain('"check:luz"');
  });

  it("the skill offers it as a line the person can refuse, and never installs it without a yes", () => {
    const line = read("packages/ai/skills/luz/SKILL.md").split("\n").find((l) => l.includes(`npm install --save-dev ${INSTALL}`));
    expect(line).toContain("can refuse");
    expect(line).toContain("Do neither unless the person says yes");
  });

  it("the skill leaves unused/stylesheet for the end: a starter page links the files of its kind, for the sections to come", () => {
    expect(read("packages/ai/skills/luz/references/levels.md")).toMatch(/remove the ones the page does not use: the check names each one with `unused\/stylesheet`/);
    expect(read("packages/ai/skills/luz/SKILL.md")).toContain("Only `unused/stylesheet` waits until the page is finished");
  });

  it("every text that gives an agent the upgrade command says to ask the person first", () => {
    const texts = { "llms.txt": renderLlmsTxt(site, { siteUrl: "https://luzds.com/" }), "packages/core/README.md": read("packages/core/README.md"), "packages/catalog/README.md": read("packages/catalog/README.md") };
    for (const [name, all] of Object.entries(texts)) {
      const lines = all.split("\n").filter((l) => l.includes("npx @luz-ds/ai@latest upgrade"));
      for (const line of lines) expect(line, name).toMatch(/ask the person first/i);
    }
  });
});
