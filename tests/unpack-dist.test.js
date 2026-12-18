/**
 * The `dist` job of publish.yml builds with the dev dependencies and hands its output to the `version` job, which
 * holds a write token, as a tarball. `scripts/unpack-dist.js` is the only way the version job opens it: it takes
 * nothing but regular files and folders under `packages/<published package>/dist/`, so a build that went wrong
 * cannot overwrite a script, a manifest or a changeset next to the token (security-auditor, issue #255).
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync, linkSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const script = join(root, "scripts/unpack-dist.js");
const base = mkdtempSync(join(tmpdir(), "luz-unpack-"));
afterAll(() => rmSync(base, { recursive: true, force: true }));

let n = 0;
/** Lays out `files` (path -> text) in a fresh folder, lets `extra` add links, packs `entries`, and unpacks into a fresh destination. */
function run({ files, extra = () => {}, entries, tarArgs = [] }) {
  const id = ++n;
  const src = join(base, `src${id}`);
  const dest = join(base, `dest${id}`);
  mkdirSync(src, { recursive: true });
  mkdirSync(dest, { recursive: true });
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(src, path)), { recursive: true });
    writeFileSync(join(src, path), text);
  }
  extra(src);
  const tgz = join(base, `dist${id}.tgz`);
  execFileSync("tar", ["-czf", tgz, ...tarArgs, "-C", src, ...entries]);
  const out = spawnSync("node", [script, tgz, dest], { encoding: "utf-8" });
  return { ...out, dest };
}

describe("scripts/unpack-dist.js", () => {
  it("unpacks the dist folders of the published packages", () => {
    const r = run({
      files: { "packages/core/dist/luz.css": "a{}", "packages/tokens/dist/classes.json": "{}", "packages/ai/dist/skills/luz/SKILL.md": "x" },
      entries: ["packages"],
    });
    expect(r.status, r.stderr).toBe(0);
    expect(readFileSync(join(r.dest, "packages/core/dist/luz.css"), "utf-8")).toBe("a{}");
    expect(existsSync(join(r.dest, "packages/ai/dist/skills/luz/SKILL.md"))).toBe(true);
  });

  it("refuses a file outside packages/<package>/dist, and unpacks nothing", () => {
    for (const bad of ["scripts/release-sync.js", "package.json", ".changeset/x.md", "packages/core/package.json", "packages/core/src/a.css", "packages/other/dist/a.js", "node_modules/.bin/changeset"]) {
      const r = run({ files: { "packages/core/dist/luz.css": "a{}", [bad]: "evil" }, entries: ["packages/core/dist", bad] });
      expect(r.status, bad).not.toBe(0);
      expect(r.stderr, bad).toMatch(/not allowed|unexpected/i);
      expect(existsSync(join(r.dest, bad)), bad).toBe(false);
      expect(existsSync(join(r.dest, "packages/core/dist/luz.css")), bad).toBe(false);
    }
  });

  it("refuses a path that climbs out with ..", () => {
    const r = run({ files: { "packages/core/dist/luz.css": "a{}", "x/evil.js": "evil" }, entries: ["packages/core/dist/luz.css", "packages/core/dist/../../../x/evil.js"], tarArgs: ["--absolute-names"] });
    expect(r.status).not.toBe(0);
    expect(existsSync(join(r.dest, "x/evil.js"))).toBe(false);
  });

  it("refuses an absolute path", () => {
    const r = run({ files: { "packages/core/dist/luz.css": "a{}" }, entries: ["packages/core/dist/luz.css"], tarArgs: ["--absolute-names", "--transform", "s,^packages,/tmp/luz-unpack-abs,"] });
    // GNU tar only; where the flag is not there the pack itself fails and the test has nothing to say
    expect(r.status).not.toBe(0);
  });

  it("refuses a symbolic link and a hard link, even one under dist/", () => {
    const sym = run({
      files: { "packages/core/dist/luz.css": "a{}" },
      extra: (src) => symlinkSync("../../../package.json", join(src, "packages/core/dist/link")),
      entries: ["packages"],
    });
    expect(sym.status).not.toBe(0);
    expect(sym.stderr).toMatch(/link|not allowed/i);
    const hard = run({
      files: { "packages/core/dist/luz.css": "a{}" },
      extra: (src) => linkSync(join(src, "packages/core/dist/luz.css"), join(src, "packages/core/dist/hard")),
      entries: ["packages"],
    });
    expect(hard.status).not.toBe(0);
    expect(existsSync(join(hard.dest, "packages"))).toBe(false);
  });

  it("fails on a missing or unreadable tarball", () => {
    const r = spawnSync("node", [script, join(base, "nope.tgz"), join(base, "d")], { encoding: "utf-8" });
    expect(r.status).not.toBe(0);
  });
});

describe("publish.yml: the version job opens the artifact with the script", () => {
  const workflow = readFileSync(join(root, ".github/workflows/publish.yml"), "utf-8");
  it("runs node scripts/unpack-dist.js dist.tgz, and never a bare tar -x", () => {
    expect(workflow).toMatch(/run: node scripts\/unpack-dist\.js dist\.tgz\s*$/m);
    expect(workflow).not.toMatch(/tar -x/);
  });
});

describe("scripts/build-check.js", () => {
  it("loads esbuild only when it builds, so importing it (the facts do) runs no dev dependency", () => {
    const code = readFileSync(join(root, "scripts/build-check.js"), "utf-8");
    expect(code).not.toMatch(/^import[^\n]*from "esbuild"/m);
    expect(code).toMatch(/await import\("esbuild"\)/);
  });
});
