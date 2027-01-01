/**
 * The CHANGELOGs say what a release asks of a project (FRICTION.md, 2026-12-31: "nothing says whether an upgrade affects
 * a project"): `scripts/changelog.js` reads them for the READMEs, for `luz-ai upgrade` and for the page Upgrade LUZ.
 * A visible change has the same mark as a break, `**Breaking:**`, and two that shipped without it have it now.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const FILE = join(root, "scripts/changelog.js");
const lib = existsSync(FILE) ? await import("../scripts/changelog.js") : {};
const log = (pkg) => readFileSync(join(root, "packages", pkg, "CHANGELOG.md"), "utf-8");
/** The text of one version of a CHANGELOG. */
const release = (pkg, version) => log(pkg).split(/^## /m).find((part) => part.startsWith(`${version}\n`)) ?? "";

const LOG = `# @luz-ds/core

## 0.3.0

### Minor Changes

- aaaaaaa: The menu is a list. More of the story.

  **Breaking:** \`.luz-menu\` needs a \`ul\`. Write one.

- bbbbbbb: \`.luz-card__media\`: a card with a picture.

### Patch Changes

- Updated dependencies [aaaaaaa]:
  - @luz-ds/tokens@0.3.0

## 0.2.0

### Major Changes

- ccccccc: \`old.css\` is gone.
`;

describe("scripts/changelog.js", () => {
  it("reads the versions, newest first, and each bullet with its commit and its section", () => {
    const versions = lib.parseChangelog(LOG);
    expect(versions.map((v) => v.version)).toEqual(["0.3.0", "0.2.0"]);
    expect(versions[0].entries[0]).toEqual({ section: "Minor Changes", hash: "aaaaaaa", text: "The menu is a list. More of the story.\n\n**Breaking:** `.luz-menu` needs a `ul`. Write one." });
    expect(lib.parseChangelog(null)).toEqual([]);
  });

  it("tells a break by its section, by a line that starts Breaking: and by a bold mark, and no other bullet", () => {
    const [{ entries }, old] = lib.parseChangelog(LOG);
    expect(entries.map(lib.isBreaking)).toEqual([true, false, false]);
    expect(old.entries.map(lib.isBreaking)).toEqual([true]);
    for (const text of ["Breaking: x is y.", "A.\n\n**Breaking:** b.", "**Breaking.** c."]) expect(lib.isBreaking({ section: "Minor Changes", text }), text).toBe(true);
    expect(lib.isBreaking({ section: "Minor Changes", text: "This is not breaking: it is new." })).toBe(false);
  });

  it("sums an entry up in one line where the sentence that breaks is never the part that is cut", () => {
    const [{ entries }] = lib.parseChangelog(LOG);
    expect(lib.summary(entries[0])).toBe("The menu is a list. **Breaking:** `.luz-menu` needs a `ul`. Write one.");
    const long = { section: "Minor Changes", text: `${"A long story of words ".repeat(12)}ends.\n\n**Breaking:** write \`x\`.` };
    const line = lib.summary(long, 120);
    expect(line.length).toBeLessThanOrEqual(120);
    expect(line).toMatch(/… \*\*Breaking:\*\* write `x`\.$/);
  });

  it("never cuts a text inside code", () => {
    expect(lib.clip("Write `a very long piece of code here` now", 20)).not.toMatch(/^[^`]*`[^`]*$/);
  });

  it("names the pieces a change is about, as blocks, files, hooks and functions, and none when it is about every page", () => {
    expect(lib.namesIn("`.luz-card__media` and `<luz-chart type=\"line\">`, `components/hero.min.css`, `data-luz-sort` and `initTabs()`")).toEqual(["data-luz-sort", "hero.css", "initTabs", "luz-card", "luz-chart"]);
    expect(lib.namesIn("`luz.css` is lighter, `luz-check` knows it, and `--luz-space-md` is the same")).toEqual([]);
  });

  it("merges the note a changeset leaves in several packages into one", () => {
    const merged = lib.mergeReleases({ tokens: LOG, core: LOG.replace(/## 0\.2\.0[\s\S]*$/, "") });
    expect(merged.map((e) => [e.hash, e.in])).toEqual([["aaaaaaa", { tokens: "0.3.0", core: "0.3.0" }], ["bbbbbbb", { tokens: "0.3.0", core: "0.3.0" }], ["ccccccc", { tokens: "0.2.0" }]]);
  });
});

describe("the CHANGELOGs mark every change a person sees", () => {
  it("0.4.0: a page that names no mode can come out dark, and how to keep it light", () => {
    for (const pkg of ["tokens", "core", "catalog"]) expect(release(pkg, "0.4.0"), pkg).toMatch(/^ {2}\*\*Breaking:\*\* a page that names no mode can come out dark[^\n]*`<html data-theme="light">`/m);
  });

  it("0.5.0: the light sidebar is no longer a dark panel, and how to keep it", () => {
    for (const pkg of ["tokens", "core"]) expect(release(pkg, "0.5.0"), pkg).toMatch(/^ {2}\*\*Breaking:\*\* in light and in high contrast `\.luz-sidebar` is no longer a dark panel[^\n]*`--luz-sidebar-\*`/m);
  });

  it("0.5.0 does not say that dropping the vh lines changes nothing", () => {
    const line = release("core", "0.5.0").split("\n").find((l) => l.includes("`vh` lines"));
    expect(line).toBeTruthy();
    expect(line).not.toContain("no visual change");
    expect(line).toMatch(/Chrome before 108, Firefox before 101, Safari before 15\.4/);
  });
});

describe("the vh line before dvh in core", () => {
  it("the bare dialog and the full-screen modal have it, for a browser with no dvh", () => {
    const css = (file) => readFileSync(join(root, "packages/core/src", file), "utf-8");
    expect(css("elements/interactive.css")).toMatch(/max-block-size: 90vh;[^\n]*\n\s*max-block-size: 90dvh;/);
    expect(css("components/modal.css")).toMatch(/block-size: 100vh;[^\n]*\n\s*block-size: 100dvh;/);
  });
});
