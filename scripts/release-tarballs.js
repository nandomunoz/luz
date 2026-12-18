/**
 * LUZ — the tarballs of a release, from the job that builds them to the job that publishes them.
 *
 * publish.yml builds in a job with no id-token (`dist`) and publishes in the one that has it (`publish`), which
 * installs and builds nothing. What crosses between them is a folder of tarballs and a file, SHA256SUMS, in the
 * format of `sha256sum`:
 *
 *   <folder>/SHA256SUMS                      <sha256>  <dir>/<file>.tgz   one line per published package
 *   <folder>/<dir>/<scope>-<name>-<version>.tgz
 *
 *   packRelease(folder)               `pnpm pack` of every published package, each checked against its pack-files.txt;
 *                                     writes SHA256SUMS and returns its digest (the job passes it on as an output, a
 *                                     channel of its own beside the artifact)
 *   verifyRelease(folder, {expected}) what publish.js runs before it uploads anything: the digest of SHA256SUMS is
 *                                     `expected`, it lists exactly the published packages, each file is a regular file
 *                                     whose sha256 is the listed one, and the name and version inside it are the ones in
 *                                     this commit's packages/<dir>/package.json. Returns Map(dir -> tarball path)
 *   checkTarball(tarball, pkgRoot, name)   the tarball against pack-files.txt and against the workspace: protocol
 *
 * This is integrity, not trust in the build: a build that was compromised packs what it likes. What it removes is a
 * build that runs next to the id-token, and an artifact that changes between the jobs.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { PUBLISHED } from "./luz-packages.js";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const SUMS = "SHA256SUMS";
const HEX = /^[0-9a-f]{64}$/;
const LINE = /^([0-9a-f]{64}) {2}([a-z0-9-]+)\/([a-z0-9][a-z0-9._-]*\.tgz)$/;

export const sha256 = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");
const manifestOf = (root, dir) => JSON.parse(readFileSync(resolve(root, "packages", dir, "package.json"), "utf-8"));

export function checkTarball(tarball, pkgRoot, name) {
  const shipped = execFileSync("tar", ["-tzf", tarball], { encoding: "utf-8" })
    .split("\n")
    .filter((line) => line && !line.endsWith("/"))
    .map((line) => line.replace(/^package\//, ""))
    .sort();
  const expected = readFileSync(resolve(pkgRoot, "pack-files.txt"), "utf-8").split("\n").filter(Boolean).sort();
  const added = shipped.filter((p) => !expected.includes(p));
  const removed = expected.filter((p) => !shipped.includes(p));
  if (added.length || removed.length) {
    throw new Error(
      `${name}: tarball differs from pack-files.txt\n  added: ${added.join(", ") || "none"}\n  missing: ${removed.join(", ") || "none"}`,
    );
  }
  const manifest = execFileSync("tar", ["-xzOf", tarball, "package/package.json"], { encoding: "utf-8" });
  if (manifest.includes("workspace:")) throw new Error(`${name}: tarball manifest still uses the workspace: protocol`);
}

export function packRelease(folder, { root = repoRoot } = {}) {
  const lines = [];
  for (const dir of PUBLISHED) {
    const pkgRoot = resolve(root, "packages", dir);
    const { name } = manifestOf(root, dir);
    const out = resolve(folder, dir);
    mkdirSync(out, { recursive: true });
    execFileSync("pnpm", ["pack", "--pack-destination", out], { cwd: pkgRoot, stdio: ["ignore", "inherit", "inherit"] });
    const files = readdirSync(out).filter((f) => f.endsWith(".tgz"));
    if (files.length !== 1) throw new Error(`${name}: expected one tarball in ${out}, found ${files.length}`);
    checkTarball(join(out, files[0]), pkgRoot, name);
    lines.push(`${sha256(join(out, files[0]))}  ${dir}/${files[0]}`);
  }
  writeFileSync(resolve(folder, SUMS), `${lines.join("\n")}\n`);
  return sha256(resolve(folder, SUMS));
}

export function verifyRelease(folder, { expected, root = repoRoot } = {}) {
  if (!HEX.test(expected ?? "")) throw new Error(`the digest of ${SUMS} is missing or not a sha256 (LUZ_TARBALLS_SHA256)`);
  const sums = resolve(folder, SUMS);
  const digest = sha256(sums);
  if (digest !== expected) throw new Error(`${SUMS} does not match the digest the build job reported (${digest} is not ${expected})`);

  const listed = new Map();
  for (const line of readFileSync(sums, "utf-8").split("\n").filter(Boolean)) {
    const m = LINE.exec(line);
    if (!m) throw new Error(`${SUMS}: a line is not "<sha256>  <dir>/<file>.tgz": ${line.slice(0, 80)}`);
    if (listed.has(m[2])) throw new Error(`${SUMS}: ${m[2]} is listed twice`);
    listed.set(m[2], { sha: m[1], file: m[3] });
  }
  if (listed.size !== PUBLISHED.length || !PUBLISHED.every((dir) => listed.has(dir))) {
    throw new Error(`${SUMS} must list exactly ${PUBLISHED.join(", ")}; it lists ${[...listed.keys()].join(", ") || "nothing"}`);
  }

  const tarballs = new Map();
  for (const dir of PUBLISHED) {
    const { sha, file } = listed.get(dir);
    const path = resolve(folder, dir, file);
    if (!lstatSync(path).isFile()) throw new Error(`${dir}/${file} is not a regular file (a link?)`);
    if (sha256(path) !== sha) throw new Error(`${dir}/${file}: its sha256 is not the one in ${SUMS}`);
    const inside = JSON.parse(execFileSync("tar", ["-xzOf", path, "package/package.json"], { encoding: "utf-8" }));
    const { name, version } = manifestOf(root, dir);
    if (inside.name !== name || inside.version !== version) {
      throw new Error(`${dir}/${file} holds ${inside.name}@${inside.version}, and the manifest of this commit says ${name}@${version}`);
    }
    tarballs.set(dir, path);
  }
  return tarballs;
}
