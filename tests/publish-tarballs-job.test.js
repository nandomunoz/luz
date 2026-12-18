/**
 * publish.yml: the `publish` job is the only one with `id-token: write`, and it installs and builds nothing: the
 * `dist` job (no id-token) builds, checks and packs the tarballs and uploads them with their sha256, and `publish`
 * downloads them, verifies them (scripts/publish.js --from) and runs `npm publish <tgz>` (issue #254).
 */
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const workflow = readFileSync(join(root, ".github/workflows/publish.yml"), "utf-8");

function job(id) {
  const lines = workflow.split("\n");
  const start = lines.findIndex((l) => l === `  ${id}:`);
  if (start < 0) return "";
  const end = lines.findIndex((l, i) => i > start && (/^ {2}\S/.test(l) || /^\S/.test(l)));
  return lines.slice(start, end < 0 ? undefined : end).join("\n");
}
const needsOf = (text) => {
  const m = /^ {4}needs:\s*(.+)$/m.exec(text)?.[1].trim() ?? "";
  return m.startsWith("[") ? m.slice(1, -1).split(",").map((s) => s.trim()) : [m];
};
const permissionsOf = (text) => {
  const block = /^ {4}permissions:\n((?: {6}.*\n?)+)/m.exec(text)?.[1] ?? "";
  return Object.fromEntries([...block.matchAll(/^ {6}([\w-]+):\s*(\w+)/gm)].map((m) => [m[1], m[2]]));
};
const stepsOf = (text) => text.split(/^ {6}- /m).slice(1);
const stepIndex = (text, needle) => stepsOf(text).findIndex((s) => s.includes(needle));

describe("publish.yml: the dist job packs the tarballs", () => {
  const dist = job("dist");

  it("still has no id-token, secret or environment, and checks the pack contract before it packs", () => {
    expect(permissionsOf(dist)).toEqual({ contents: "read" });
    expect(dist).not.toMatch(/id-token|environment:|secrets\.|npm publish/);
    expect(stepIndex(dist, "pnpm build")).toBeGreaterThan(-1);
    expect(stepIndex(dist, "pnpm check:pack")).toBeGreaterThan(stepIndex(dist, "pnpm build"));
    expect(stepIndex(dist, "scripts/pack-release.js")).toBeGreaterThan(stepIndex(dist, "pnpm check:pack"));
  });

  it("packs with scripts/pack-release.js, passes the digest of SHA256SUMS as a job output, and uploads the folder as the artifact `tarballs`", () => {
    expect(dist).toMatch(/run: node scripts\/pack-release\.js release-tarballs\s*$/m);
    expect(dist).toMatch(/^ {4}outputs:\n {6}sums: \$\{\{ steps\.(\w+)\.outputs\.sums \}\}/m);
    const id = /sums: \$\{\{ steps\.(\w+)\.outputs\.sums \}\}/.exec(dist)[1];
    expect(dist).toMatch(new RegExp(`^ {8}id: ${id}\\n(?:.*\\n)*? {8}run: .*sha256sum release-tarballs/SHA256SUMS.*>> "\\$GITHUB_OUTPUT"`, "m"));
    const uploads = [...dist.matchAll(/actions\/upload-artifact@[0-9a-f]{40} # v\d+\.\d+\.\d+\n\s+with:\n((?: {10}.*\n?)+)/g)].map((m) => m[1]);
    const tarballs = uploads.find((u) => /name: tarballs\s*$/m.test(u));
    expect(tarballs, "an upload named tarballs").toBeDefined();
    expect(tarballs).toMatch(/path: release-tarballs\s*$/m);
    expect(tarballs).toMatch(/if-no-files-found: error/);
    // The approval of the release environment can take days: a day would make publish fail at the download
    expect(tarballs).toMatch(/retention-days: 7\b/);
  });
});

describe("publish.yml: the publish job only downloads, verifies and publishes", () => {
  const publish = job("publish");

  it("keeps exactly contents: read and id-token: write, the release environment and the gates, and needs dist", () => {
    expect(permissionsOf(publish)).toEqual({ contents: "read", "id-token": "write" });
    expect(publish).toMatch(/^ {4}environment: release$/m);
    expect(needsOf(publish)).toEqual(expect.arrayContaining(["version", "gate", "ui-full", "dist"]));
    expect(publish).toMatch(/needs\.version\.outputs\.hasChangesets == 'false'/);
    expect(publish).toMatch(/needs\.gate\.outputs\.unpublished == 'true'/);
  });

  it("installs nothing and builds nothing: no pnpm, no npm install, no node_modules, no build script", () => {
    expect(publish).not.toMatch(/pnpm|npm (install|ci)|node_modules|\bbuild\b|pack-release|check:pack/);
    expect(publish).not.toMatch(/actions\/cache|cache:/);
  });

  it("downloads the tarballs, and publishes them with scripts/publish.js --from, checking them against the digest of the dist job", () => {
    expect(publish).toMatch(/actions\/download-artifact@[0-9a-f]{40} # v\d+\.\d+\.\d+\n\s+with:\n\s+name: tarballs\n\s+path: release-tarballs\s*$/m);
    expect(publish).toMatch(/run: node scripts\/publish\.js --from release-tarballs\s*$/m);
    expect(publish).toMatch(/LUZ_TARBALLS_SHA256: \$\{\{ needs\.dist\.outputs\.sums \}\}/);
    expect(stepIndex(publish, "download-artifact")).toBeLessThan(stepIndex(publish, "scripts/publish.js"));
  });

  it("does not keep the credentials and takes Node 24 (npm 11.5.1 for trusted publishing) with the registry", () => {
    expect(publish).toMatch(/actions\/checkout@[0-9a-f]{40}[^\n]*\n\s+with:\n\s+persist-credentials: false/);
    expect(publish).toMatch(/node-version: 24/);
    expect(publish).toMatch(/registry-url: "https:\/\/registry\.npmjs\.org"/);
  });

  it("is the only job with an id-token", () => {
    expect(workflow.match(/id-token:/g)).toHaveLength(1);
  });
});
