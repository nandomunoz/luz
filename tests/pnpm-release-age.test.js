/**
 * A release has to be a week old before a manual `pnpm add` installs it (analysis 2026-12-07, #273). The 7-day cooldown of
 * Dependabot (.github/dependabot.yml) only covers Dependabot; pnpm 10 has `minimumReleaseAge` (in minutes) for every
 * install, set in pnpm-workspace.yaml, and the packageManager is pnpm 10 with the hash of its tarball.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { repo } from "./helpers/page-facts.js";

const read = (path) => readFileSync(`${repo}/${path}`, "utf-8");
const WEEK = 7 * 24 * 60;

describe("pnpm cooldown", () => {
  it("packageManager is pnpm 10 or later, pinned with its sha512", () => {
    const manager = JSON.parse(read("package.json")).packageManager;
    expect(manager).toMatch(/^pnpm@(\d+)\.\d+\.\d+\+sha512\.[0-9a-f]{128}$/);
    expect(Number(/^pnpm@(\d+)/.exec(manager)[1])).toBeGreaterThanOrEqual(10);
  });

  it("pnpm-workspace.yaml sets minimumReleaseAge to at least a week (in minutes), as Dependabot waits", () => {
    const age = /^minimumReleaseAge:\s*(\d+)\s*(#.*)?$/m.exec(read("pnpm-workspace.yaml"));
    expect(age, "minimumReleaseAge in pnpm-workspace.yaml").toBeTruthy();
    expect(Number(age[1])).toBeGreaterThanOrEqual(WEEK);
    expect(read(".github/dependabot.yml")).toMatch(/default-days:\s*7\b/);
  });
});
