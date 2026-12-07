/**
 * Statements of the repository's own documents that must stay true (analysis 2026-12-07: #259, #260, #267, #270).
 *
 *  - PRINCIPLES.md section 8 and budgets.json name no command, folder or row that is gone (`pnpm check:prompts`,
 *    `<home-light>`, "the five prompts").
 *  - AGENTS.md lists every lazy chunk the catalog loader starts and the catalog exports (embed and chart too).
 *  - SECURITY.md says, for each published package, the minor that gets security fixes, and it is the one in its package.json.
 *  - Every pnpm override is bounded (no `>=`), and dev/OVERRIDES.md gives its advisory and a date to review it.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PUBLISHED } from "../scripts/luz-packages.js";
import { repo } from "./helpers/page-facts.js";

const read = (path) => readFileSync(`${repo}/${path}`, "utf-8");

describe("PRINCIPLES.md section 8 and budgets.json", () => {
  const principles = read("PRINCIPLES.md");
  const budgets = read("budgets.json");

  it("do not name `pnpm check:prompts`, `<home-light>` or the five prompts, which are gone", () => {
    expect(principles).not.toMatch(/check:prompts/);
    expect(principles).not.toMatch(/home-light|home light|apps\/landing\/light/);
    expect(budgets).not.toMatch(/five prompts/);
  });

  it("have no sentence that stops in a double full stop", () => {
    expect(principles).not.toMatch(/[a-z]\.\. /);
  });
});

describe("AGENTS.md: the catalog chunks", () => {
  const agents = read("AGENTS.md");
  const exported = Object.keys(JSON.parse(read("packages/catalog/package.json")).exports)
    .map((key) => /^\.\/(embed|chart|search|cookie-consent|theme-time|timeline|sidebar)$/.exec(key)?.[1])
    .filter(Boolean);

  it("sees the chunks the catalog exports", () => {
    expect(exported).toEqual(expect.arrayContaining(["embed", "chart", "search"]));
  });

  for (const name of exported) {
    it(`names ${name}.js in the layering paragraph and in the "Catalog JS" bullet`, () => {
      const layering = agents.split("\n").find((l) => l.startsWith("`tokens` is standalone")) ?? "";
      const bullet = agents.split("\n").find((l) => l.startsWith("- Catalog JS:")) ?? "";
      if (["embed", "chart"].includes(name)) expect(layering, "layering paragraph").toMatch(new RegExp(`\\b${name}\\b`));
      expect(bullet, "Catalog JS bullet").toContain(`\`${name}.js\``);
    });
  }
});

describe("SECURITY.md: supported versions", () => {
  const security = read("SECURITY.md");
  const table = security.slice(security.indexOf("## Supported Versions"), security.indexOf("## Security Best Practices"));

  for (const name of PUBLISHED) {
    it(`has a row for @luz-ds/${name} with the minor of its package.json`, () => {
      const [major, minor] = JSON.parse(read(`packages/${name}/package.json`)).version.split(".");
      const row = table.split("\n").find((l) => l.includes(`@luz-ds/${name}`)) ?? "";
      expect(row, `a row for @luz-ds/${name}`).not.toBe("");
      expect(row).toContain(`${major}.${minor}.x`);
    });
  }
});

describe("pnpm overrides", () => {
  const overrides = JSON.parse(read("package.json")).pnpm.overrides;
  // A missing file is an assertion below, not a crash of the whole file
  const doc = (() => { try { return read("dev/OVERRIDES.md"); } catch { return ""; } })();

  it("are bounded: none accepts a future major", () => {
    for (const [name, range] of Object.entries(overrides)) expect(range, name).not.toMatch(/^\s*>=?/);
  });

  for (const name of Object.keys(overrides)) {
    it(`dev/OVERRIDES.md says why ${name} is pinned and when to review it`, () => {
      const row = doc.split("\n").find((l) => l.includes(`\`${name}\``)) ?? "";
      expect(row, `a row for ${name}`).not.toBe("");
      expect(row).toMatch(/GHSA-[0-9a-z]{4}-[0-9a-z]{4}-[0-9a-z]{4}/);
      expect(row).toMatch(/\b20\d\d-\d\d-\d\d\b/);
    });
  }
});
