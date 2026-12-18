/**
 * LUZ — opens the build that the `dist` job of publish.yml hands to the `version` job.
 *
 * The `version` job holds a write token and the build ran with the dev dependencies (esbuild, vite…), so what
 * crosses between them is opened with this script and never with a bare `tar -x`: every entry must be a regular
 * file or a folder, under `packages/<published package>/dist/`, with no `..` and no absolute path. A link, a
 * file next to the scripts, the manifests or the changesets, or anything else, fails the job before one byte is
 * written. The files take the owner of whoever unpacks them.
 *
 * Usage: node scripts/unpack-dist.js <dist.tgz> [destination]   (destination defaults to the current folder)
 */
import { execFileSync } from "node:child_process";
import { PUBLISHED } from "./luz-packages.js";

const [tarball, dest = "."] = process.argv.slice(2);
if (!tarball) {
  console.error("usage: node scripts/unpack-dist.js <dist.tgz> [destination]");
  process.exit(2);
}

const PKGS = PUBLISHED.join("|");
const FILE = new RegExp(`^packages/(?:${PKGS})/dist(?:/[^/\\0-\\x1f]+)*/?$`);
const PARENT = new RegExp(`^packages(?:/(?:${PKGS}))?/?$`); // the folders that hold them, only as folders
const tar = (args) => execFileSync("tar", args, { encoding: "utf-8", maxBuffer: 256 * 1024 * 1024 });

try {
  // The same entries twice: the names (one per line) and the long listing, whose first letter is the type
  const names = tar(["-tzf", tarball]).split("\n").filter(Boolean);
  const types = tar(["-tvzf", tarball]).split("\n").filter(Boolean).map((line) => line[0]);
  if (names.length !== types.length) throw new Error("unexpected entry names (a name with a line break)");
  if (!names.length) throw new Error("the tarball is empty");
  const bad = names.filter((name, i) => !["-", "d"].includes(types[i]) || !(FILE.test(name) || (types[i] === "d" && PARENT.test(name))) || name.split("/").includes(".."));
  if (bad.length) {
    const shown = bad.slice(0, 5).map((name) => `  ${name}`).join("\n");
    throw new Error(`not allowed in the build (only regular files under packages/<package>/dist/; no links, no ..):\n${shown}${bad.length > 5 ? `\n  … and ${bad.length - 5} more` : ""}`);
  }
  tar(["-xzf", tarball, "--no-same-owner", "-C", dest]);
  console.log(`✓ ${names.length} entries unpacked into ${dest}`);
} catch (error) {
  console.error(`✗ unpack-dist: ${error.message}`);
  process.exit(1);
}
