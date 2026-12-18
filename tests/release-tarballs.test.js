/**
 * The tarballs of a release are built in the `dist` job (no id-token) and published by the `publish` job (which
 * has one): `scripts/pack-release.js` packs every published package and writes SHA256SUMS next to them, and
 * `scripts/publish.js --from <dir>` publishes only what `verifyRelease()` accepts: the digest of SHA256SUMS the
 * `dist` job passed as a job output, the sha256 of each tarball, exactly the published packages, and the name and
 * version inside each tarball equal to the manifest of this commit (issue #254).
 */
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { PUBLISHED } from "../scripts/luz-packages.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const tmp = [];
const mk = (prefix) => {
  const d = mkdtempSync(join(tmpdir(), prefix));
  tmp.push(d);
  return d;
};
afterAll(() => tmp.forEach((d) => rmSync(d, { recursive: true, force: true })));

const sha = (buf) => createHash("sha256").update(buf).digest("hex");
const manifest = (dir) => JSON.parse(readFileSync(join(root, "packages", dir, "package.json"), "utf-8"));

/** A release folder with a small tarball per published package, as scripts/pack-release.js lays it out. */
function release({ tweak = {} } = {}) {
  const out = mk("luz-release-");
  const lines = [];
  for (const dir of PUBLISHED) {
    const { name, version } = manifest(dir);
    const stage = mk("luz-stage-");
    mkdirSync(join(stage, "package"));
    writeFileSync(join(stage, "package/package.json"), JSON.stringify({ name: tweak.name?.[dir] ?? name, version: tweak.version?.[dir] ?? version }));
    mkdirSync(join(out, dir));
    const file = `${name.replace(/^@/, "").replace("/", "-")}-${version}.tgz`;
    execFileSync("tar", ["-czf", join(out, dir, file), "-C", stage, "package"]);
    lines.push(`${sha(readFileSync(join(out, dir, file)))}  ${dir}/${file}`);
  }
  writeFileSync(join(out, "SHA256SUMS"), lines.join("\n") + "\n");
  return { out, sums: sha(readFileSync(join(out, "SHA256SUMS"))), lines };
}

const load = () => import("../scripts/release-tarballs.js");

describe("verifyRelease()", () => {
  it("accepts a release folder whose digests, packages, names and versions are right, and returns a tarball per package", async () => {
    const { verifyRelease } = await load();
    const { out, sums } = release();
    const tarballs = verifyRelease(out, { expected: sums });
    expect([...tarballs.keys()]).toEqual(PUBLISHED);
    for (const file of tarballs.values()) expect(existsSync(file)).toBe(true);
  });

  it("refuses a missing, malformed or different digest of SHA256SUMS (the one the dist job passed as an output)", async () => {
    const { verifyRelease } = await load();
    const { out, sums } = release();
    expect(() => verifyRelease(out, {})).toThrow(/digest of SHA256SUMS/i);
    expect(() => verifyRelease(out, { expected: "abc" })).toThrow(/digest of SHA256SUMS/i);
    expect(() => verifyRelease(out, { expected: sums.replace(/^./, (c) => (c === "0" ? "1" : "0")) })).toThrow(/does not match/i);
  });

  it("refuses a tarball that is not the one SHA256SUMS lists", async () => {
    const { verifyRelease } = await load();
    const { out, sums, lines } = release();
    const [, file] = lines[1].split("  ");
    writeFileSync(join(out, file), "not the tarball that was packed");
    expect(() => verifyRelease(out, { expected: sums })).toThrow(/sha256/i);
  });

  it("refuses SHA256SUMS that lists a package twice, misses one, or adds one", async () => {
    const { verifyRelease } = await load();
    for (const edit of [(l) => [...l, l[0]], (l) => l.slice(1), (l) => [...l, `${"0".repeat(64)}  evil/evil-1.0.0.tgz`]]) {
      const { out, lines } = release();
      const text = edit(lines).join("\n") + "\n";
      writeFileSync(join(out, "SHA256SUMS"), text);
      expect(() => verifyRelease(out, { expected: sha(text) })).toThrow(/exactly|lists|twice/i);
    }
  });

  it("refuses a line that climbs out of the folder, an absolute path, a malformed line and a link", async () => {
    const { verifyRelease } = await load();
    const edits = [
      (l) => l.map((x, i) => (i === 0 ? x.replace(/ {2}.*$/, "  ../x.tgz") : x)),
      (l) => l.map((x, i) => (i === 0 ? x.replace(/ {2}.*$/, "  /etc/passwd") : x)),
      (l) => l.map((x, i) => (i === 0 ? x.replace(" ", "") : x)),
      (l) => l.map((x, i) => (i === 0 ? x.toUpperCase() : x)),
    ];
    for (const edit of edits) {
      const { out, lines } = release();
      const text = edit(lines).join("\n") + "\n";
      writeFileSync(join(out, "SHA256SUMS"), text);
      expect(() => verifyRelease(out, { expected: sha(text) })).toThrow();
    }
    const { out, sums, lines } = release();
    const [, file] = lines[0].split("  ");
    const real = join(out, "real.tgz");
    writeFileSync(real, readFileSync(join(out, file)));
    rmSync(join(out, file));
    symlinkSync(real, join(out, file));
    expect(() => verifyRelease(out, { expected: sums })).toThrow(/regular file|link/i);
  });

  it("refuses a tarball whose name or version is not the manifest of this commit, even when its digest is listed", async () => {
    const { verifyRelease } = await load();
    const dir = PUBLISHED[0];
    for (const tweak of [{ version: { [dir]: "99.0.0" } }, { name: { [dir]: "@luz-ds/other" } }]) {
      const { out, sums } = release({ tweak });
      expect(() => verifyRelease(out, { expected: sums })).toThrow(/name|version|manifest/i);
    }
  });
});

describe.skipIf(!existsSync(join(root, "packages/core/dist/luz.css")))("scripts/pack-release.js", () => {
  it("packs every published package, writes SHA256SUMS, prints its digest, and what it writes passes verifyRelease()", async () => {
    const { verifyRelease } = await load();
    const out = mk("luz-pack-");
    const r = spawnSync(process.execPath, [join(root, "scripts/pack-release.js"), out], { cwd: root, encoding: "utf-8" });
    expect(r.status, r.stderr).toBe(0);
    const digest = r.stdout.trim().split("\n").at(-1);
    expect(digest).toMatch(/^[0-9a-f]{64}$/);
    expect(digest).toBe(sha(readFileSync(join(out, "SHA256SUMS"))));
    expect([...verifyRelease(out, { expected: digest }).keys()]).toEqual(PUBLISHED);
    // sha256sum reads the same file (the format of coreutils)
    expect(spawnSync("sha256sum", ["-c", "SHA256SUMS"], { cwd: out, encoding: "utf-8" }).status).toBe(0);
  }, 120000);
});

describe("scripts/publish.js --from", () => {
  // As publish-guard.test.js: a copy of scripts/ and the manifests, and an empty PATH, so nothing real is reached
  function copy() {
    const d = mk("luz-publish-from-");
    cpSync(join(root, "scripts"), join(d, "scripts"), { recursive: true });
    for (const name of PUBLISHED) {
      mkdirSync(join(d, "packages", name), { recursive: true });
      writeFileSync(join(d, "packages", name, "package.json"), JSON.stringify(manifest(name)));
    }
    return d;
  }
  const run = (d, args, env = {}) => spawnSync(process.execPath, [join(d, "scripts/publish.js"), "--dry-run", ...args], { cwd: d, encoding: "utf-8", env: { PATH: "", ...env } });

  it("needs the digest of SHA256SUMS in LUZ_TARBALLS_SHA256 and stops before the registry without it", () => {
    const d = copy();
    const { out } = release();
    const r = run(d, ["--from", out]);
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/LUZ_TARBALLS_SHA256/);
    expect(r.stderr).toMatch(/Nothing was published/);
  });

  it("stops when the folder is not what the digest says, before the registry", () => {
    const d = copy();
    const { out } = release();
    const r = run(d, ["--from", out], { LUZ_TARBALLS_SHA256: "0".repeat(64) });
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/does not match/);
    expect(r.stdout).not.toMatch(/published|skipping/);
  });

  it("in CI it refuses to pack for itself: without --from (and without --dry-run) it stops, so pnpm cannot come back next to the id-token", () => {
    const d = copy();
    const r = spawnSync(process.execPath, [join(d, "scripts/publish.js")], { cwd: d, encoding: "utf-8", env: { PATH: "", GITHUB_ACTIONS: "true" } });
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/needs --from/);
    expect(r.stderr).toMatch(/Nothing was published/);
  });

  it("uploads with npm publish <tgz> --ignore-scripts --provenance, never a directory", () => {
    const code = readFileSync(join(root, "scripts/publish.js"), "utf-8");
    expect(code).toMatch(/const args = \["publish", tarball, "--access", "public", "--provenance", "--ignore-scripts"\]/);
  });

  it("with a right digest it goes on to the registry, which an empty PATH makes it fail to reach", () => {
    const d = copy();
    const { out, sums } = release();
    const r = run(d, ["--from", out], { LUZ_TARBALLS_SHA256: sums });
    expect(r.stderr).not.toMatch(/LUZ_TARBALLS_SHA256|does not match/);
    expect(r.status).not.toBe(0);
  });
});
