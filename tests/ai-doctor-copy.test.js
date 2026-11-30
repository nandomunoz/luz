/**
 * `doctor` says when the `luz` skill a project has is not the one of the luz-ai it is run from (informe-skills-luz.md,
 * change 1, 2026-11-30): a project kept working with an old copy, with no design guide and no `shot`, and nothing told
 * it. Run as `npx @luz-ds/ai@latest doctor`, the copy it is compared with is the one just published.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = join(root, "packages/ai/skills/luz/scripts/luz.mjs");
const tmp = [];
afterAll(() => tmp.forEach((d) => rmSync(d, { recursive: true, force: true })));
const run = (script, args, cwd) => {
  const r = spawnSync(process.execPath, [script, ...args], { encoding: "utf-8", cwd });
  return { code: r.status, out: r.stdout, err: r.stderr };
};
const project = () => {
  const d = mkdtempSync(join(tmpdir(), "luz-doctor-"));
  tmp.push(d);
  expect(run(SCRIPT, ["init", "--target", "claude"], d).code).toBe(0);
  return d;
};
const behind = (warnings) => warnings.filter((w) => /is not the one of luz-ai/.test(w));

describe("doctor and the copy of the luz skill", () => {
  it("says nothing when the project's copy is the one of this luz-ai", () => {
    const d = project();
    expect(behind(JSON.parse(run(SCRIPT, ["doctor", "--json"], d).out).warnings)).toEqual([]);
  });

  it("warns when the copy differs, names the files and says how to bring it up to date", () => {
    const d = project();
    const old = join(d, ".claude/skills/luz/references/done.md");
    writeFileSync(old, readFileSync(old, "utf-8").replace("## Score", "## Old score"));
    const [warning] = behind(JSON.parse(run(SCRIPT, ["doctor", "--json"], d).out).warnings);
    expect(warning).toMatch(/^the luz skill in \.claude\/skills is not the one of luz-ai \d+\.\d+\.\d+ \(references\/done\.md\)/);
    expect(warning).toMatch(/tell the person, who updates it with npx @luz-ds\/ai@latest init --target claude --force/);
  });

  it("warns when the copy lacks a file this luz-ai has, as an old copy lacks design.md", () => {
    const d = project();
    rmSync(join(d, ".claude/skills/luz/references/design.md"));
    expect(behind(JSON.parse(run(SCRIPT, ["doctor", "--json"], d).out).warnings)[0]).toMatch(/references\/design\.md/);
  });

  it("says nothing when it is run from that very copy", () => {
    const d = project();
    const own = join(d, ".claude/skills/luz/scripts/luz.mjs");
    expect(behind(JSON.parse(run(own, ["doctor", "--json"], d).out).warnings)).toEqual([]);
  });
});
