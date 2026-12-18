/**
 * Physical properties and pixels in the CSS of core and catalog (analysis 2026-12-07, #271). The width queries are held
 * to the breakpoint scale by tests/breakpoint-convention.test.js (DR-17); this file holds the other two findings.
 *
 *   - SR-4, logical properties: stylelint.config.js disallows left, right, top, bottom, width, height (and their min,
 *     max, margin, padding, border and scroll forms), not only the ones on the inline axis. overflow-x and overflow-y
 *     stay: overflow-inline and overflow-block are not in every engine.
 *   - DR-19, a pixel is for a line: scripts/stylelint/no-px-literal.js fails on a px literal outside a border, an
 *     outline and the hairline of one pixel, unless scripts/stylelint/px-allowed.js lists it with its reason.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import stylelint from "stylelint";
import { describe, expect, it } from "vitest";
import { repo } from "./helpers/page-facts.js";

const read = (path) => readFileSync(join(repo, path), "utf-8");
const COMPONENT = join(repo, "packages/core/src/components/probe.css");
const CATALOG = join(repo, "packages/catalog/src/components/probe.css");

/** The warnings the repository's own stylelint config gives to a rule written in a file at `path`. */
async function lint(declarations, path = COMPONENT) {
  const { results } = await stylelint.lint({
    code: `.luz-probe {\n${declarations}\n}\n`,
    codeFilename: path,
    configFile: join(repo, "stylelint.config.js"),
  });
  return results[0].warnings.map((w) => `${w.rule}: ${w.text}`);
}

describe("SR-4: a property of the block axis or a size is logical", () => {
  const physical = [
    "width: 10rem",
    "min-width: 10rem",
    "max-width: 10rem",
    "height: 10rem",
    "min-height: 10rem",
    "max-height: 10rem",
    "top: 0",
    "bottom: 0",
    "margin-top: var(--luz-space-md)",
    "margin-bottom: var(--luz-space-md)",
    "padding-top: var(--luz-space-md)",
    "padding-bottom: var(--luz-space-md)",
    "border-top: 1px solid",
    "border-bottom-width: 2px",
    "scroll-margin-top: var(--luz-space-xl)",
    "scroll-padding-bottom: var(--luz-space-xl)",
    // the inline axis was already disallowed
    "left: 0",
    "margin-left: var(--luz-space-md)",
    "border-right: 1px solid",
  ];
  it.each(physical)("fails on %s", async (declaration) => {
    const warnings = await lint(`  ${declaration};`);
    expect(warnings.filter((w) => w.startsWith("property-disallowed-list"))).toHaveLength(1);
  });

  const logical = [
    "inline-size: 10rem",
    "min-inline-size: 10rem",
    "max-block-size: 10rem",
    "inset-block-start: 0",
    "margin-block-end: var(--luz-space-md)",
    "padding-block: var(--luz-space-md)",
    "border-block-start: 1px solid",
    "scroll-margin-block-start: var(--luz-space-xl)",
    "overflow-x: auto",
    "overflow-y: auto",
  ];
  it.each(logical)("passes %s", async (declaration) => {
    expect(await lint(`  ${declaration};`)).toEqual([]);
  });

  it("lets a line be excused with a reason, as stylelint does for any rule", async () => {
    const css = "  /* stylelint-disable-next-line property-disallowed-list -- the engine draws it */\n  width: var(--luz-scrollbar-size);";
    expect(await lint(css)).toEqual([]);
  });

  it("is kept by the sources: the only physical size left in core is the scrollbar, and it says why", () => {
    const reset = read("packages/core/src/generic/_reset.css");
    expect(reset.match(/stylelint-disable-next-line property-disallowed-list --/g)).toHaveLength(2);
    for (const file of ["packages/catalog/src/components/sidebar.css", "packages/catalog/src/components/search.css"]) {
      expect(read(file), file).not.toMatch(/^\s*(min-)?(width|height)\s*:|^\s*border-(top|bottom)\s*:|^\s*(margin|scroll-margin)-(top|bottom)\s*:/m);
    }
  });
});

describe("DR-19: a pixel is for a line (luz/no-px-literal)", () => {
  const strays = [
    "inline-size: 24px",
    "block-size: 18px",
    "min-block-size: 80px",
    "border-radius: 4px",
    "border-start-start-radius: 4px",
    "transform: translateY(8px)",
    "letter-spacing: 0.5px",
    "box-shadow: 0 0 0 3px red",
    "max-inline-size: min(90vw, 600px)",
    "--luz-probe-size: 6px",
    "padding: calc(var(--luz-space-md) - 2px)",
  ];
  it.each(strays)("fails on %s", async (declaration) => {
    const warnings = await lint(`  ${declaration};`);
    expect(warnings.filter((w) => w.startsWith("luz/no-px-literal"))).toHaveLength(1);
  });

  const lines = [
    "border: 2px solid var(--luz-divider)",
    "border-block-end: 3px solid",
    "border-width: 0 2px 2px 0",
    "border-inline-start-width: 2px",
    "outline: 2px solid var(--luz-focus-ring)",
    "outline-offset: -2px",
    "text-decoration-thickness: 2px",
    "stroke-width: 2px",
    "margin: -1px",
    "inline-size: 1px",
    "padding: calc(var(--luz-space-md) - 1px)",
    "inline-size: 3rem",
    "block-size: var(--luz-control-md)",
    "border-radius: var(--luz-radius-md)",
  ];
  it.each(lines)("passes %s", async (declaration) => {
    expect(await lint(`  ${declaration};`)).toEqual([]);
  });

  it("lets a line be excused with a reason", async () => {
    const css = "  /* stylelint-disable-next-line luz/no-px-literal -- a logo that is drawn at this size */\n  inline-size: 28px;";
    expect(await lint(css)).toEqual([]);
  });

  it("reads catalog too, and leaves the settings and the theme template, which define the values", async () => {
    expect(await lint("  inline-size: 24px;", CATALOG)).toHaveLength(1);
    expect(await lint("  --luz-sidebar-width: 256px;", join(repo, "packages/core/src/settings/_settings.css"))).toEqual([]);
    expect(await lint("  --luz-shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.4);", join(repo, "packages/core/src/themes/_template.css"))).toEqual([]);
  });

  describe("the list of the pixels that are still sizes (scripts/stylelint/px-allowed.js)", async () => {
    const { PX_ALLOWED } = await import("../scripts/stylelint/px-allowed.js").catch(() => ({ PX_ALLOWED: null }));

    it("exists, and every entry of it carries its reason", () => {
      expect(PX_ALLOWED, "scripts/stylelint/px-allowed.js exports PX_ALLOWED").toBeTruthy();
      const entries = Object.entries(PX_ALLOWED).flatMap(([file, rows]) => rows.map((row) => [file, ...row]));
      expect(entries.length).toBeGreaterThan(50);
      for (const [file, declaration, reason] of entries) {
        expect(file, declaration).toMatch(/^packages\/(core|catalog)\/src\/.+\.css$/);
        expect(declaration, file).toMatch(/^[a-z-]+: .*\d+(\.\d+)?px/);
        expect(reason, `${file} ${declaration}`).toMatch(/\S{3,} \S{3,}/);
      }
    });

    it("lets an entry through in its own file and nowhere else", async () => {
      const [file, [[declaration]]] = Object.entries(PX_ALLOWED ?? { none: [["x: 1px"]] }).map(([f, rows]) => [f, rows]).find(([, rows]) => rows.length) ?? [];
      expect(file).toBeTruthy();
      expect(await lint(`  ${declaration};`, join(repo, file))).toEqual([]);
      expect(await lint(`  ${declaration};`, join(repo, "packages/catalog/src/components/probe.css"))).toHaveLength(1);
    });

    it("is exact: every px literal of the sources is in it, and every entry of it is still in the sources", async () => {
      const files = Object.keys(PX_ALLOWED ?? {});
      const { results } = await stylelint.lint({
        files: ["packages/core/src/components/**/*.css", "packages/core/src/elements/**/*.css", "packages/core/src/objects/**/*.css", "packages/catalog/src/**/*.css"].map((g) => join(repo, g)),
        config: { plugins: [join(repo, "scripts/stylelint/no-px-literal.js")], rules: { "luz/no-px-literal": [true, { allow: {} }] } },
      });
      const found = new Set();
      for (const r of results) {
        const file = r.source.slice(repo.length + 1).replaceAll("\\", "/");
        for (const w of r.warnings) found.add(`${file} | ${w.text.match(/"([^"]+)"/)?.[1]}`);
      }
      const listed = new Set(files.flatMap((f) => PX_ALLOWED[f].map(([declaration]) => `${f} | ${declaration}`)));
      expect([...found].filter((k) => !listed.has(k)).sort(), "a px literal that is not in the list").toEqual([]);
      expect([...listed].filter((k) => !found.has(k)).sort(), "an entry that is no longer in the sources").toEqual([]);
    });
  });

  describe("DESIGN.md writes the convention as DR-19", () => {
    const text = read("DESIGN.md");
    const body = text.split(/^### DR-19\b/m)[1]?.split(/^#{2,3} /m)[0] ?? "";

    it("has the rule, in its fields, naming the tokens that stand for a size", () => {
      expect(body, "DR-19").toBeTruthy();
      for (const field of ["Rule", "Why", "Tokens", "Look at", "Exceptions"]) expect(body, field).toMatch(new RegExp(`^\\*\\*${field}:\\*\\*`, "m"));
      expect(body).toMatch(/--luz-control-md/);
      expect(body).toMatch(/--luz-space-md/);
    });

    it("says in its Exceptions where the list is, with its date, and that it is not a luz-exception", () => {
      const exceptions = body.split(/^\*\*Exceptions:\*\*/m)[1] ?? "";
      expect(exceptions).toMatch(/px-allowed\.js/);
      expect(exceptions).toMatch(/\((proposed|decided) 20\d\d-\d\d-\d\d\)/);
      expect(exceptions).not.toMatch(/luz-exception|EX-\d+/);
    });
  });
});
