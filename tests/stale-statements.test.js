/**
 * Statements of the repository's own documents that must stay true (analysis 2026-12-07: #259, #260, #267, #270).
 *
 *  - PRINCIPLES.md section 8 and budgets.json name no command, folder or row that is gone (`pnpm check:prompts`,
 *    `<home-light>`, "the five prompts").
 *  - dev/CATALOG-JS.md lists every lazy chunk the catalog loader starts and the catalog exports (embed and chart too).
 *  - SECURITY.md says, for each published package, the minor that gets security fixes, and it is the one in its package.json.
 *  - SECURITY.md has one table of versions, VERSIONING.md states the peer ranges the packages declare and the EN 301 549 mapping
 *    as published, DESIGN.md names no package that is gone, and PRINCIPLES.md sends known issues where they are kept.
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

describe("AGENTS.md and dev/CATALOG-JS.md: the catalog chunks", () => {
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
      const bullet = read("dev/CATALOG-JS.md").split("\n").find((l) => l.startsWith("- Catalog JS:")) ?? "";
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

describe("the rule documents do not contradict each other or the packages", () => {
  it("SECURITY.md calls no old minor current: it has one table of versions, with its header", () => {
    const security = read("SECURITY.md");
    const table = security.slice(security.indexOf("## Supported Versions"), security.indexOf("## Security Best Practices"));
    expect(table).not.toMatch(/\|\s*Current\s*\|/);
    expect(table.match(/^\|?-{3,}.*\|/gm)).toHaveLength(1);
  });

  it("VERSIONING.md describes the peer ranges as the packages write them, one caret per minor", () => {
    expect(JSON.parse(read("packages/catalog/package.json")).peerDependencies["@luz-ds/core"]).toMatch(/^\^0\.\d+\.0( \|\| \^0\.\d+\.0)+$/);
    const section = read("VERSIONING.md").split("## One version for three packages")[1].split("\n---")[0];
    expect(section).not.toContain("literal (`^X.0.0`)");
    expect(section).toContain("||");
  });

  it("VERSIONING.md says the EN 301 549 mapping is published, while its page exists", () => {
    expect(read("apps/docs/pages/accessibility-map.html")).toMatch(/301 549/);
    const row = read("VERSIONING.md").split("\n").find((l) => l.startsWith("| 3 | The EN 301 549 mapping"));
    expect(row).toContain("**Done");
    expect(row).toContain("/docs/accessibility-map/");
  });

  it("DESIGN.md puts no package that is gone out of its scope", () => {
    expect(read("DESIGN.md")).not.toMatch(/packages for one kind of site \(`landing`/);
  });

  it("PRINCIPLES.md sends known issues to the accessibility statement and EXCEPTIONS.md, not to an empty CHANGELOG.md", () => {
    const rule = read("PRINCIPLES.md").split("\n").find((l) => l.startsWith("- **Known issues are public.**"));
    expect(rule).not.toContain("CHANGELOG.md");
    expect(rule).toContain("accessibility statement");
    expect(rule).toContain("EXCEPTIONS.md");
  });

  it("EXCEPTIONS.md is one table: no blank line cuts its rows", () => {
    expect(read("EXCEPTIONS.md")).not.toMatch(/^\| EX-.*\n\n\| EX-/m);
  });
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
