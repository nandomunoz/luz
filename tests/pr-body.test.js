/**
 * `scripts/pr-body.js` writes the draft of a pull request's description from git, so an agent only writes the
 * prose it cannot know (AGENTS.md section 8): the commits of the branch, the files it touches grouped by area,
 * whether its first commit is a red `test:` commit (SR-9), the changesets it adds, and the reminders of what only
 * a person checks. The sections a person fills ("Why") are left as a marked gap.
 */
import { describe, expect, it } from "vitest";
import { areaOf, draft, parseArgs } from "../scripts/pr-body.js";

const COMMITS = [
  { hash: "aaa1111", subject: "test: the menu opens on Enter" },
  { hash: "bbb2222", subject: "fix: the menu opens on Enter" },
];
const FILES = ["tests/menu.spec.js", "packages/core/src/components/menu.css", "packages/core/src/menu.js", "apps/docs/pages/components/menu.html", ".changeset/quiet-menu.md", ".github/workflows/ci.yml", "README.md"];

describe("areaOf", () => {
  it("groups a file by the part of the repository it is in", () => {
    expect(areaOf("packages/core/src/menu.js")).toBe("core");
    expect(areaOf("packages/catalog/src/components/x.css")).toBe("catalog");
    expect(areaOf("apps/docs/pages/a.html")).toBe("docs site");
    expect(areaOf("tests/a.spec.js")).toBe("tests");
    expect(areaOf(".github/workflows/ci.yml")).toBe("CI");
    expect(areaOf("scripts/a.js")).toBe("scripts");
    expect(areaOf(".changeset/a.md")).toBe("changesets");
    expect(areaOf("README.md")).toBe("docs");
  });
});

describe("draft", () => {
  const text = draft({ commits: COMMITS, files: FILES });

  it("starts with a title from the last commit and a gap for the why", () => {
    expect(text.split("\n")[0]).toBe("# fix: the menu opens on Enter");
    expect(text).toMatch(/## Why\n\n<!-- TODO/);
  });

  it("lists the commits, oldest first, and the files by area", () => {
    expect(text).toMatch(/- `aaa1111` test: the menu opens on Enter\n- `bbb2222` fix: the menu opens on Enter/);
    expect(text).toMatch(/\*\*core\*\*: `packages\/core\/src\/components\/menu\.css`, `packages\/core\/src\/menu\.js`/);
  });

  it("says the first commit is a red test commit when it is, and that one is missing when it is not", () => {
    expect(text).toMatch(/Red commit first: yes \(`aaa1111`\)/);
    const none = draft({ commits: [{ hash: "c", subject: "fix: x" }], files: ["packages/core/src/a.js"] });
    expect(none).toMatch(/Red commit first: \*\*missing\*\*/);
    const notNeeded = draft({ commits: [{ hash: "c", subject: "docs: x" }], files: ["README.md"] });
    expect(notNeeded).toMatch(/Red commit first: not needed/);
  });

  it("names the changesets, and says when a package change has none", () => {
    expect(text).toContain("Changesets: `.changeset/quiet-menu.md`");
    const none = draft({ commits: COMMITS, files: ["packages/core/src/a.js"] });
    expect(none).toMatch(/Changesets: \*\*none\*\*/);
  });

  it("ends with the reminders of what only a person checks, which never block", () => {
    expect(text).toMatch(/## Reminders \(never block\)/);
    expect(text).toMatch(/screen reader/i);
  });
});

describe("parseArgs", () => {
  it("takes the base, origin/main by default", () => {
    expect(parseArgs([])).toEqual({ base: "origin/main" });
    expect(parseArgs(["--base", "main"])).toEqual({ base: "main" });
    expect(() => parseArgs(["--x"])).toThrow(/--x/);
  });
});
