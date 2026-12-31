/**
 * LUZ Design System — Publisher
 * Publishes each package whose current version is not on the registry yet,
 * lowest layer first. Already-published versions are skipped, so the script
 * is safe to re-run; any real failure stops the release.
 *
 * Two ways to get the tarballs:
 *
 *   --from <folder>  what CI does. The `dist` job of publish.yml built and packed them (no id-token there);
 *                    this runs in the job that has the id-token and installs and builds nothing. Before it
 *                    uploads anything it checks the folder (scripts/release-tarballs.js): SHA256SUMS against
 *                    the digest in LUZ_TARBALLS_SHA256 (a job output of the build job), each tarball against
 *                    its sha256, and the name and version inside against this commit's manifest.
 *   (no flag)        packs each package here with `pnpm pack` (rewrites the workspace: protocol), for a
 *                    dry run on a machine that has built.
 *
 * Either way the real tarball is checked against pack-files.txt and its manifest against the workspace:
 * protocol before the upload, so what ships is what was reviewed (check-pack.js inspects
 * `npm pack --dry-run`, not this file), and it is uploaded with `npm publish <tgz>` (OIDC trusted
 * publishing + provenance).
 *
 * Usage: node scripts/publish.js [--dry-run] [--from <folder>]   (without --from, run `pnpm build` first)
 */

import { execFileSync } from "child_process";
import { mkdtempSync, readFileSync, readdirSync } from "fs";
import { tmpdir } from "os";
import { dirname, join, resolve } from "path";
import { fileURLToPath } from "url";
// Order matters: a package is only published after the ones it depends on
// (scripts/luz-packages.js lists them in that order)
import { PUBLISHED } from "./luz-packages.js";
import { checkTarball, verifyRelease } from "./release-tarballs.js";
import { releaseMismatch } from "./released.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "..");
const dryRun = process.argv.includes("--dry-run");
const fromAt = process.argv.indexOf("--from");
const from = fromAt === -1 ? null : process.argv[fromAt + 1];

function isPublished(name, version) {
  try {
    execFileSync("npm", ["view", `${name}@${version}`, "version", "--json"], {
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    return true;
  } catch (error) {
    // Only "not found" means unpublished; anything else must stop the release
    if (/E404/.test(`${error.stdout}${error.stderr}`)) return false;
    throw error;
  }
}

// A package still at its workspace placeholder has no release behind it (its changeset is missing or was not versioned):
// publishing it would put 0.0.0 on the registry, so nothing is published
// In CI the tarballs come from the job that built them, never from a pack made here (that job has the id-token)
if (process.env.GITHUB_ACTIONS === "true" && !dryRun && fromAt === -1) {
  console.error("✗ publish.js needs --from <folder> in CI: the tarballs are packed by the dist job. Nothing was published.");
  process.exit(1);
}

const placeholders = PUBLISHED.filter((dir) => /^0\.0\.0(-|$)/.test(JSON.parse(readFileSync(resolve(repoRoot, "packages", dir, "package.json"), "utf-8")).version));
if (placeholders.length) {
  console.error(`✗ ${placeholders.map((d) => `@luz-ds/${d}`).join(", ")} is at 0.0.0, the placeholder of a package with no release: add its changeset and run the version step first. Nothing was published.`);
  process.exit(1);
}

// The folder is checked as a whole before the registry is asked about anything
let tarballs = null;
if (fromAt !== -1) {
  try {
    if (!from || from.startsWith("--")) throw new Error("--from needs the folder of tarballs");
    tarballs = verifyRelease(resolve(from), { expected: process.env.LUZ_TARBALLS_SHA256, root: repoRoot });
  } catch (error) {
    console.error(`✗ ${error.message}. Nothing was published.`);
    process.exit(1);
  }
}

// Every tarball is checked before the first one is uploaded: a release is not left half made
const pending = [];
for (const dir of PUBLISHED) {
  const pkgRoot = resolve(repoRoot, "packages", dir);
  const { name, version } = JSON.parse(readFileSync(resolve(pkgRoot, "package.json"), "utf-8"));

  if (isPublished(name, version)) {
    console.log(`– ${name}@${version} already published, skipping`);
    continue;
  }

  let tarball = tarballs?.get(dir);
  if (!tarball) {
    const outDir = mkdtempSync(join(tmpdir(), "luz-pack-"));
    execFileSync("pnpm", ["pack", "--pack-destination", outDir], { cwd: pkgRoot, stdio: "inherit" });
    tarball = join(outDir, readdirSync(outDir).find((f) => f.endsWith(".tgz")));
  }
  checkTarball(tarball, pkgRoot, name);
  // The docs give the hash of the record for the CDN: a tarball with other bytes would break every tag copied from them
  const other = releaseMismatch(repoRoot, dir, (file) => execFileSync("tar", ["-xzOf", tarball, `package/${file}`], { maxBuffer: 1 << 26 }));
  if (other.length) {
    console.error(`✗ ${name}@${version}: packages/${dir}/released.json is not the record of this tarball (${other.join(", ")}). Nothing was published. Run pnpm build, delete that file, run node scripts/release-sync.js and commit it.`);
    process.exit(1);
  }
  pending.push({ name, version, tarball });
}

for (const { name, version, tarball } of pending) {
  const args = ["publish", tarball, "--access", "public", "--provenance", "--ignore-scripts"];
  if (dryRun) args.push("--dry-run");
  execFileSync("npm", args, { stdio: "inherit" });
  console.log(`✓ ${name}@${version} ${dryRun ? "would be published" : "published"}`);
}
