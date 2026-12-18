/**
 * The Release workflow's `version` job holds a write token (contents + pull-requests) and runs on every push to main.
 * It must not run the build (esbuild, vite and the other dev dependencies would run with that token in their
 * environment) and must not leave the token in .git/config. The build is its own read-only job, `dist`; the
 * version job takes its output as an artifact and only runs the repo's own scripts (issue #255).
 *
 * changesets/action commits through the GitHub API (`push-with-git-cli` is false by default), so the version
 * job never pushes with git and needs no credentials in .git/config.
 */
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const workflow = readFileSync(join(root, ".github/workflows/publish.yml"), "utf-8");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf-8"));

/** The text of a job: from `  <job>:` to the next two-space key. */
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
const indexOfStep = (text, needle) => stepsOf(text).findIndex((s) => s.includes(needle));

describe("package.json: release:version:ci", () => {
  it("is the version step of release:version with no build: changeset version, the sync, ai-readme, then the facts", () => {
    expect(pkg.scripts["release:version:ci"]).toBe(
      "changeset version && node scripts/release-sync.js && node scripts/ai-readme.js --write && node scripts/build-ai-facts.js",
    );
    expect(pkg.scripts["release:version:ci"]).not.toMatch(/pnpm build|:build\b|vite|esbuild/);
  });

  it("keeps release:version, with the whole build, for a person at a laptop", () => {
    expect(pkg.scripts["release:version"]).toBe("changeset version && node scripts/release-sync.js && node scripts/ai-readme.js --write && pnpm build");
  });

  it("has no hook for it (pnpm runs pre/post scripts; --ignore-scripts does not cover them)", () => {
    expect(pkg.scripts).not.toHaveProperty("prerelease:version:ci");
    expect(pkg.scripts).not.toHaveProperty("postrelease:version:ci");
  });
});

describe("publish.yml: the version job", () => {
  const version = job("version");

  it("runs release:version:ci and builds nothing", () => {
    expect(version, "a job `version`").not.toBe("");
    expect(version).toMatch(/^\s*version-script:\s*pnpm release:version:ci\s*$/m);
    expect(version).not.toMatch(/pnpm build|pnpm pages:build|pnpm release:version\s*$/m);
    expect(version).not.toMatch(/pnpm (tokens|core|catalog|luzcheck|ai):build/);
  });

  it("keeps exactly contents: write and pull-requests: write", () => {
    expect(permissionsOf(version)).toEqual({ contents: "write", "pull-requests": "write" });
  });

  it("does not keep the token in .git/config, and does not push with the git CLI (the action commits through the API)", () => {
    expect(version).toMatch(/actions\/checkout@[0-9a-f]{40}[^\n]*\n\s+with:\n\s+persist-credentials: false/);
    expect(version).not.toMatch(/push-with-git-cli:\s*true/);
  });

  it("installs with --ignore-scripts and takes the build from the `dist` job as an artifact, before the action runs", () => {
    expect(needsOf(version)).toEqual(expect.arrayContaining(["ci", "dist"]));
    expect(version).toMatch(/pnpm install --frozen-lockfile --ignore-scripts/);
    expect(version).toMatch(/actions\/download-artifact@[0-9a-f]{40} # v\d+\.\d+\.\d+/);
    const download = indexOfStep(version, "actions/download-artifact@");
    const extract = indexOfStep(version, "scripts/unpack-dist.js");
    const action = indexOfStep(version, "changesets/action@");
    expect(download).toBeGreaterThan(-1);
    expect(extract).toBeGreaterThan(download);
    expect(action).toBeGreaterThan(extract);
  });
});

describe("publish.yml: the dist job", () => {
  const dist = job("dist");

  it("is read-only: contents: read, no environment, no secret, no id-token, no credentials kept", () => {
    expect(dist, "a job `dist`").not.toBe("");
    expect(needsOf(dist)).toContain("ci");
    expect(permissionsOf(dist)).toEqual({ contents: "read" });
    expect(dist).toMatch(/actions\/checkout@[0-9a-f]{40}[^\n]*\n\s+with:\n\s+persist-credentials: false/);
    expect(dist).not.toMatch(/environment:|secrets\.|id-token|npm publish|changesets\/action/);
    expect(dist).toMatch(/^ {4}timeout-minutes:\s*(\d+)\s*$/m);
    expect(Number(/^ {4}timeout-minutes:\s*(\d+)\s*$/m.exec(dist)[1])).toBeLessThanOrEqual(25);
  });

  it("installs with --ignore-scripts, builds, and uploads the dist folders of the packages as one artifact named dist", () => {
    expect(dist).toMatch(/pnpm install --frozen-lockfile --ignore-scripts/);
    expect(dist).toMatch(/run: pnpm build\s*$/m);
    expect(dist).toMatch(/tar -czf dist\.tgz packages\/\*\/dist/);
    expect(dist).toMatch(/actions\/upload-artifact@[0-9a-f]{40} # v\d+\.\d+\.\d+/);
    expect(dist).toMatch(/name: dist\s*$/m);
    expect(dist).toMatch(/path: dist\.tgz/);
    expect(dist).toMatch(/if-no-files-found: error/);
    expect(dist).toMatch(/retention-days: 1\b/);
  });
});

describe("publish.yml: every checkout", () => {
  it("drops the credentials: no job keeps a token in .git/config", () => {
    const checkouts = [...workflow.matchAll(/actions\/checkout@[0-9a-f]{40}[^\n]*\n((?:\s+(?:with:|[\w-]+: .*)\n?)*)/g)];
    expect(checkouts.length).toBeGreaterThanOrEqual(5);
    for (const [, withBlock] of checkouts) expect(withBlock).toMatch(/persist-credentials: false/);
  });
});
