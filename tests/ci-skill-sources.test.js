/**
 * The build rewrites the sources of the luz skill (`pnpm ai:build` runs
 * scripts/build-ai-facts.js) before tests/ai-start.test.js compares them, so in
 * CI that test never sees the file that was committed: #321 passed with a stale
 * references/components.md. Only git knows what was committed, so the step
 * after the build asks it.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const workflow = readFileSync(new URL("../.github/workflows/ci.yml", import.meta.url), "utf8");
const job = workflow.slice(workflow.indexOf("name: Build, unit tests & tarball contract")).split(/\n {2}[a-z][a-z-]*:\n/)[0];
const steps = job.split(/\n {6}- /).slice(1);
const build = steps.findIndex((step) => step.includes("run: pnpm pages:build"));

describe("CI fails when the committed sources of the luz skill are stale", () => {
  it("looks for what the build changed or added in packages/ai/skills, in the step right after the build", () => {
    expect(build).toBeGreaterThan(-1);
    expect(steps[build + 1]).toContain("git status --porcelain -- packages/ai/skills");
    expect(steps[build + 1]).toContain("exit 1");
  });

  it("says how to fix it", () => {
    expect(steps[build + 1]).toMatch(/::error::.*pnpm build.*commit/);
  });
});
