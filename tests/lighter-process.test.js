/**
 * A lighter process (owner, 2026-12-31), so the effort of LUZ goes to what the projects made with it ask for:
 *   - the ceilings of `core CSS` and `core conditional CSS` are warnings, and a piece goes to core or catalog by what it is for;
 *   - a red line has no exception in code, and only the owner amends one, with a date and a changeset;
 *   - AGENTS.md fits in what an assistant reads (Codex: 32 KiB): the long recipes are in dev/, each with a line that says when;
 *   - dev/FRICTION.md is the register of what hurt when something was built with LUZ;
 *   - @luz-ds/ai no longer carries luz-money, and a project that has a copy keeps it with no complaint.
 */
import { afterAll, describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { releaseNotes } from "./helpers/release-notes.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(root, path), "utf-8");
const DATE = "2026-12-31";

describe("the ceilings of core's CSS are warnings, and the others are not", () => {
  const { budgets } = JSON.parse(read("budgets.json"));
  const WARNED = ["core CSS", "core conditional CSS (luz.css with the reset and the elements inside [data-luz])"];

  it("both rows carry warn, with the numbers they had", () => {
    for (const name of WARNED) expect(budgets.find((b) => b.name === name), name).toMatchObject({ ideal: 8960, max: 11776, warn: true });
  });

  it("no other row of a package carries warn: tokens, core's scripts and the check CLI stay hard", () => {
    const warned = budgets.filter((b) => b.warn && b.file?.startsWith("packages/")).map((b) => b.name);
    expect(warned).toEqual(WARNED);
  });

  it("red line 17 and section 8 say so, with the date, why, and that going over needs its reason in the changeset", () => {
    const lines = read("PRINCIPLES.md").split("\n");
    const rl17 = lines.find((line) => /^17\.\s+\*\*/.test(line));
    const section8 = lines.find((line) => line.startsWith("**The ceilings of core's CSS are warnings"));
    expect(section8, "a paragraph of section 8").toBeTruthy();
    for (const text of [rl17, section8]) {
      expect(text).toContain(DATE);
      expect(text).toMatch(/reason in the changeset/);
    }
    expect(section8).toMatch(/by what it is for/);
    expect(section8).toContain(".luz-tool");
  });

  it("the guides say the same: AGENTS.md, dev/TESTING.md and the comment of budgets.json", () => {
    for (const file of ["AGENTS.md", "dev/TESTING.md", "budgets.json"]) expect(read(file), file).toMatch(/core conditional CSS[^\n]*2026-12-31/);
  });
});

describe("what a red line is", () => {
  it("has no exception in code, and only the owner amends one, with a date and a changeset", () => {
    const line = read("PRINCIPLES.md").split("\n").find((l) => l.startsWith("- **Red lines (`RL-n`)**"));
    expect(line).toMatch(/No exception in code/);
    expect(line).toMatch(/Only the owner amends one, with a date in the line and a changeset/);
    const heading = read("PRINCIPLES.md").split("\n## Red lines\n")[1].trim().split("\n")[0];
    expect(heading).toMatch(/No exception in code/);
    expect(heading).toMatch(/only the owner amends/i);
  });

  it("the nineteen lines are still there, in their order", () => {
    const list = read("PRINCIPLES.md").split("\n## Red lines\n")[1].split("\n### ")[0];
    expect([...list.matchAll(/^(\d+)\. /gm)].map((m) => Number(m[1]))).toEqual(Array.from({ length: 19 }, (_, i) => i + 1));
  });
});

describe("AGENTS.md fits in what an assistant reads", () => {
  const agents = read("AGENTS.md");

  it("is under 32 KiB, the most Codex reads", () => {
    expect(Buffer.byteLength(agents)).toBeLessThan(32 * 1024);
  });

  it("sends the reader to each file of dev/ it was split into, and each one exists and is not empty", () => {
    for (const file of ["dev/RECIPES.md", "dev/LANGUAGES.md", "dev/CATALOG-JS.md", "dev/COLOR-MODE.md", "dev/FRICTION.md"]) {
      expect(agents, file).toContain(`](./${file}`);
      expect(existsSync(join(root, file)) && read(file).length, file).toBeGreaterThan(500);
    }
  });

  it("every link to a file of the repository leads to one", () => {
    for (const [, path] of agents.matchAll(/\]\(\.\/([^)#]+)/g)) expect(existsSync(join(root, path)), path).toBe(true);
  });
});

describe("dev/FRICTION.md", () => {
  const text = existsSync(join(root, "dev/FRICTION.md")) ? read("dev/FRICTION.md") : "";
  const rows = text.split("\n").filter((line) => /^\| \d{4}-\d{2}-\d{2} \|/.test(line));

  it("is one table: date, what hurt, kind of project, LUZ version, state", () => {
    expect(text).toMatch(/^\| Date \| What hurt \| Kind of project \| LUZ version \| State \|$/m);
    expect(rows.length).toBeGreaterThanOrEqual(12);
    for (const row of rows) expect(row.split(/(?<!\\)\|/).length, row).toBe(7);
  });

  it("says to name the kind of project, never the project", () => {
    expect(text).toMatch(/never its name/);
  });
});

describe("@luz-ds/ai no longer carries luz-money", { timeout: 60_000 }, () => {
  const skill = join(root, "packages/ai/skills/luz");
  const script = join(skill, "scripts/luz.mjs");
  const run = (args, file = script) => {
    const r = spawnSync(process.execPath, [file, ...args], { encoding: "utf-8", timeout: 20000 });
    return { code: r.status, out: r.stdout, err: r.stderr };
  };
  const tmp = [];
  afterAll(() => tmp.forEach((d) => rmSync(d, { recursive: true, force: true })));
  /** A project with luz-money in both skill folders, as luz-ai 0.3.4 wrote it. */
  const project = () => {
    const dir = mkdtempSync(join(tmpdir(), "luz-lighter-"));
    tmp.push(dir);
    for (const place of [".agents/skills", ".claude/skills"]) {
      mkdirSync(join(dir, place, "luz-money"), { recursive: true });
      writeFileSync(join(dir, place, "luz-money/SKILL.md"), "---\nname: luz-money\ndescription: Reads a repository made with LUZ.\n---\n\n# luz-money\n\nA copy.\n");
    }
    return dir;
  };

  it("is in no file of the package but the changelog, the script's note of what left and the record of the release that had it", () => {
    const files = readdirSync(join(root, "packages/ai"), { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile())
      .map((e) => join(e.parentPath, e.name))
      .filter((path) => !/[\\/](dist|node_modules)[\\/]/.test(path) && !/CHANGELOG\.md$|luz\.mjs$|released\.json$/.test(path));
    expect(files.filter((path) => path.includes("luz-money") || readFileSync(path, "utf-8").includes("luz-money"))).toEqual([]);
    expect(JSON.parse(run(["skills", "--json"]).out).map((s) => s.name)).not.toContain("luz-money");
  });

  it("add, remove and money say it left, the last version that has it, and that a copy keeps working; exit 2 and nothing touched", () => {
    const dir = project();
    for (const args of [["add", "luz-money", "--dir", dir], ["skill", "add", "luz-money", "--dir", dir], ["remove", "luz-money", "--dir", dir], ["money", "scan", "--json", "--dir", dir]]) {
      const r = run(args);
      expect(r.code, args.join(" ")).toBe(2);
      expect(r.err, args.join(" ")).toMatch(/luz-money[^\n]*0\.3\.4/);
      expect(r.err, args.join(" ")).toMatch(/keeps working/);
    }
    for (const place of [".agents/skills", ".claude/skills"]) expect(existsSync(join(dir, place, "luz-money/SKILL.md")), place).toBe(true);
  });

  it("doctor and init pass in a project that has a copy, say nothing of it and leave it", () => {
    const dir = project();
    const init = run(["init", "--target", "claude,codex", "--all", "--dir", dir, "--json"]);
    expect(init.code, init.err).toBe(0);
    expect(init.out).not.toContain("luz-money");
    const doctor = run(["doctor", "--dir", dir, "--json"]);
    const report = JSON.parse(doctor.out);
    expect(doctor.code).toBe(0);
    expect([...report.warnings, ...report.problems.map((p) => p.message)].filter((m) => m.includes("luz-money"))).toEqual([]);
    expect(existsSync(join(dir, ".claude/skills/luz-money/SKILL.md"))).toBe(true);
  });

  it("a luz skill updated over an older one, where the folder of luz-money stays inside it, is the current one for doctor, and it does not offer luz-money", () => {
    const dir = project();
    expect(run(["init", "--target", "claude", "--dir", dir]).code).toBe(0);
    const copy = join(dir, ".claude/skills/luz");
    cpSync(join(dir, ".claude/skills/luz-money"), join(copy, "assets/skills/luz-money"), { recursive: true });
    expect(JSON.parse(run(["doctor", "--dir", dir, "--json"]).out).warnings.filter((w) => /is not the one of luz-ai/.test(w))).toEqual([]);
    expect(run(["skills"], join(copy, "scripts/luz.mjs")).out).not.toContain("luz-money");
  });

  it("the changeset is a minor of @luz-ds/ai, breaking, with the last version that has it", () => {
    const note = releaseNotes(root).find((n) => /\*\*Breaking:\*\*[^\n]*luz-money/.test(n.text));
    expect(note, "a changeset, or its note in the changelog").toBeTruthy();
    expect(note.text).toContain("0.3.4");
    expect(note.text).toMatch(/keeps working/);
  });
});
