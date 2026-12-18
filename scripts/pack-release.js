/**
 * LUZ — packs the release: `pnpm pack` of every published package into <folder>/<dir>/, each checked against its
 * pack-files.txt, and <folder>/SHA256SUMS. Prints the digest of SHA256SUMS on its last line, which the `dist` job
 * of publish.yml passes to the `publish` job as an output (scripts/release-tarballs.js).
 *
 * Usage: node scripts/pack-release.js <folder>   (run `pnpm build` first)
 */
import { packRelease } from "./release-tarballs.js";

const folder = process.argv[2];
if (!folder) {
  console.error("usage: node scripts/pack-release.js <folder>");
  process.exit(2);
}
try {
  console.log(packRelease(folder));
} catch (error) {
  console.error(`✗ pack-release: ${error.message}`);
  process.exit(1);
}
