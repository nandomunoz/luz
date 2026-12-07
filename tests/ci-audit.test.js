/**
 * The dependency audit of CI stops at moderate, and covers the screen-reader package too (analysis 2026-12-07, #268):
 * `pnpm audit --audit-level=high` let a moderate advisory through, and tests/screen-readers/package-lock.json (its own
 * package, outside the workspace) was audited by no required check.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { repo } from "./helpers/page-facts.js";

const ci = readFileSync(`${repo}/.github/workflows/ci.yml`, "utf-8");
const audit = ci.slice(ci.indexOf("  audit:"), ci.indexOf("  build-and-test:"));

describe("ci.yml: the audit job", () => {
  it("has an audit job", () => {
    expect(audit.length).toBeGreaterThan(50);
  });

  it("audits the workspace down to moderate", () => {
    expect(audit).toMatch(/run: pnpm audit --audit-level=moderate/);
    expect(audit).not.toMatch(/--audit-level=high/);
  });

  it("audits tests/screen-readers with npm, down to moderate", () => {
    const step = audit.slice(audit.indexOf("npm audit") - 200);
    expect(audit).toMatch(/run: npm audit --audit-level=moderate/);
    expect(step).toMatch(/working-directory: tests\/screen-readers/);
  });
});
