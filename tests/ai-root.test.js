/**
 * H2 (security-auditor, 2026-12-04): the eval lab lets a model run the luz skill's script, and the script took --dir,
 * --target, --out and the paths of lint anywhere, so a model in the folder of a run could read or write outside it.
 * When LUZ_AI_ROOT names a folder, every path the script is given resolves inside it (by its real path, so a symbolic
 * link cannot lead out) or the script stops with exit 2 and writes nothing. The lab sets it to the folder of the run.
 * Without the variable the script behaves as before.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { createSandbox } from "../tools/ai-eval/src/sandbox.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = join(root, "packages/ai/skills/luz/scripts/luz.mjs");
const tmp = [];
const dir = () => {
  const d = realpathSync(mkdtempSync(join(tmpdir(), "luz-root-")));
  tmp.push(d);
  return d;
};
afterAll(() => tmp.forEach((d) => rmSync(d, { recursive: true, force: true })));

const run = (cwd, args, env = {}) => spawnSync(process.execPath, [SCRIPT, ...args], { cwd, encoding: "utf-8", env: { ...process.env, ...env } });

describe("LUZ_AI_ROOT keeps the script inside one folder", () => {
  const box = dir();
  const outside = dir();
  writeFileSync(join(outside, "SKILL.md"), "---\nname: x\ndescription: y\n---\n");
  // a page on each side, so shot stops for the folder and not for a missing page; no browser is started
  writeFileSync(join(outside, "index.html"), "<!doctype html><title>x</title>");
  writeFileSync(join(box, "index.html"), "<!doctype html><title>x</title>");
  symlinkSync(outside, join(box, "door"));
  const env = { LUZ_AI_ROOT: box, LUZ_BROWSER: "/nonexistent" };

  const refused = [
    ["init --dir outside", ["init", "--target", "claude", "--dir", outside]],
    ["add --dir outside", ["add", "luz-agent-accessibility", "--for", "claude", "--dir", outside]],
    ["remove --dir outside", ["remove", "luz-agent-accessibility", "--dir", outside]],
    ["list --dir outside", ["list", "--dir", outside]],
    ["doctor --dir outside", ["doctor", "--dir", outside]],
    ["money scan --dir outside", ["money", "scan", "--dir", outside]],
    ["lint of a file outside", ["lint", join(outside, "SKILL.md")]],
    ["new --target outside", ["new", "--name", "Acme", "--kind", "landing", "--stack", "vanilla", "--target", join(outside, "acme")]],
    ["shot --target outside", ["shot", "--target", outside]],
    ["shot --out outside", ["shot", "--target", ".", "--out", join(outside, "shots")]],
    ["a symbolic link that leads out", ["init", "--target", "claude", "--dir", "door"]],
    ["a relative path that climbs out", ["init", "--target", "claude", "--dir", "../" + outside.split("/").pop()]],
  ];
  for (const [name, args] of refused) {
    it(`refuses ${name} with exit 2 and writes nothing outside`, () => {
      const before = readdirSync(outside).sort();
      const r = run(box, args, env);
      expect(r.status, r.stdout + r.stderr).toBe(2);
      expect(r.stderr).toMatch(/LUZ_AI_ROOT/);
      expect(readdirSync(outside).sort()).toEqual(before);
    });
  }

  it("still works inside the folder, by a relative or an absolute path", () => {
    const r = run(box, ["init", "--target", "claude", "--dir", "."], env);
    expect(r.status, r.stderr).toBe(0);
    expect(existsSync(join(box, ".claude/skills/luz/SKILL.md"))).toBe(true);
    mkdirSync(join(box, "sub"));
    expect(run(box, ["list", "--dir", join(box, "sub")], env).status).toBe(0);
    expect(run(box, ["lint", ".claude/skills/luz/SKILL.md"], env).status).toBe(0);
    expect(run(box, ["money", "scan"], env).status).toBe(0);
  });

  it("refuses a run started outside the folder with no path at all", () => {
    const r = run(outside, ["list"], env);
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/LUZ_AI_ROOT/);
  });

  it("changes nothing when the variable is not set", () => {
    const other = dir();
    const r = run(box, ["init", "--target", "claude", "--dir", other], { LUZ_AI_ROOT: "" });
    expect(r.status, r.stderr).toBe(0);
    expect(existsSync(join(other, ".claude/skills/luz/SKILL.md"))).toBe(true);
  });
});

describe("the eval lab sets LUZ_AI_ROOT to the folder of the run", () => {
  it("is in the environment a run gets", () => {
    const sb = createSandbox({ caseDef: { id: "root", fixture: {} }, root, credentials: null });
    try {
      expect(sb.env.LUZ_AI_ROOT).toBe(sb.dir);
    } finally {
      sb.cleanup();
    }
  });
});
