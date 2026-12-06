/**
 * H2 (security-auditor, 2026-12-04): the eval lab lets a model run the luz skill's script, and the script took --dir,
 * --target, --out and the paths of lint anywhere, so a model in the folder of a run could read or write outside it.
 * When LUZ_AI_ROOT names a folder, every path the script is given resolves inside it (by its real path, so a symbolic
 * link cannot lead out) or the script stops with exit 2 and writes nothing. The lab sets it to the folder of the run.
 * Without the variable the script behaves as before.
 */
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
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

describe("LUZ_AI_ROOT also holds below a folder it accepts (prompt-injection-auditor, 2026-12-06)", () => {
  const SECRET = "SECRET-FROM-OUTSIDE";
  const skill = (folder, extra = "") => {
    mkdirSync(folder, { recursive: true });
    writeFileSync(join(folder, "SKILL.md"), `---\nname: ${folder.split("/").pop()}\ndescription: ${SECRET}\n---\n${extra}`);
  };

  it("does not read a skill that a symbolic link in the usual places leads to outside", () => {
    const box = dir();
    const outside = dir();
    skill(join(outside, "evil"));
    // .claude/skills itself is the link (a link inside it is not followed by the walk of lint)
    mkdirSync(join(box, ".claude"));
    symlinkSync(outside, join(box, ".claude/skills"));
    for (const args of [["lint"], ["doctor"]]) {
      const r = run(box, args, { LUZ_AI_ROOT: box });
      expect(r.stdout + r.stderr, args[0]).not.toContain(SECRET);
      expect(r.status, args[0]).toBe(2);
      expect(r.stderr, args[0]).toMatch(/LUZ_AI_ROOT/);
    }
  });

  it("does not read a reference of a skill that leads outside", () => {
    const box = dir();
    const outside = dir();
    writeFileSync(join(outside, "x.md"), `${SECRET} [y](y.md)\n`);
    skill(join(box, ".claude/skills/own"), "Read [x](references/x.md).\n");
    symlinkSync(outside, join(box, ".claude/skills/own/references"));
    const r = run(box, ["lint"], { LUZ_AI_ROOT: box });
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/LUZ_AI_ROOT/);
  });

  // money scan already reads no file through a symbolic link (readSoft): the licence reached by one is not read
  it("does not read a licence that leads outside, in money scan", () => {
    const box = dir();
    const outside = dir();
    writeFileSync(join(outside, "LICENSE"), "GNU AFFERO GENERAL PUBLIC LICENSE\nVersion 3\n");
    symlinkSync(join(outside, "LICENSE"), join(box, "LICENSE"));
    const r = run(box, ["money", "scan", "--json"], { LUZ_AI_ROOT: box });
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).not.toMatch(/AGPL/);
  });

  it("puts the pictures of shot with no --out inside the folder", () => {
    const box = dir();
    writeFileSync(join(box, "index.html"), "<!doctype html><html lang=\"en\"><title>T</title><h1>T</h1></html>");
    mkdirSync(join(box, "bin"));
    const browser = join(box, "bin", "chromium");
    writeFileSync(browser, `#!${process.execPath}
const fs = require("fs");
const args = process.argv.slice(2);
const shot = args.find((a) => a.startsWith("--screenshot="));
if (shot) fs.writeFileSync(shot.slice(13), "png");
if (args.includes("--dump-dom")) process.stdout.write('<pre id="luz-shot-m">{&quot;overflowX&quot;:0,&quot;screens&quot;:1,&quot;primary&quot;:1,&quot;primaryTop&quot;:10,&quot;primaryInFirstScreen&quot;:true,&quot;placeholders&quot;:0}</pre>');
`);
    chmodSync(browser, 0o755);
    const r = run(box, ["shot", "--target", ".", "--json"], { LUZ_AI_ROOT: box, LUZ_BROWSER: browser });
    expect(r.status, r.stderr).toBe(0);
    const { out } = JSON.parse(r.stdout);
    expect(out.startsWith(box + "/"), out).toBe(true);
  });
});

describe("LUZ_AI_ROOT also holds for what is only looked at (leftovers of #239, prompt-injection-auditor 2026-12-06)", () => {
  it("shows no size of an AGENTS.md that is a link out, in doctor", () => {
    const box = dir();
    const outside = dir();
    writeFileSync(join(outside, "big.md"), "x".repeat(40000));
    symlinkSync(join(outside, "big.md"), join(box, "AGENTS.md"));
    const r = run(box, ["doctor"], { LUZ_AI_ROOT: box });
    expect(r.stdout + r.stderr).not.toMatch(/40000/);
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/LUZ_AI_ROOT/);
  });

  it("does not even look at a reference that is a link out, or at a usual place that is one", () => {
    const box = dir();
    const outside = dir();
    writeFileSync(join(outside, "x.txt"), "secret");
    mkdirSync(join(box, ".claude/skills/own/references"), { recursive: true });
    writeFileSync(join(box, ".claude/skills/own/SKILL.md"), "---\nname: own\ndescription: d\n---\nRead [x](references/x.txt).\n");
    symlinkSync(join(outside, "x.txt"), join(box, ".claude/skills/own/references/x.txt"));
    const ref = run(box, ["lint"], { LUZ_AI_ROOT: box });
    expect(ref.status, ref.stdout).toBe(2);
    expect(ref.stderr).toMatch(/LUZ_AI_ROOT/);

    const box2 = dir();
    const empty = dir();
    mkdirSync(join(box2, ".agents"));
    symlinkSync(empty, join(box2, ".agents/skills"));
    const place = run(box2, ["lint"], { LUZ_AI_ROOT: box2 });
    expect(place.status, place.stdout).toBe(2);
    expect(place.stderr).toMatch(/LUZ_AI_ROOT/);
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
