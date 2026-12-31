/**
 * The neutral line of the legal review of 2026-12-07 (legal-auditor, F-5): it states no legal conclusion and sends the person to a
 * professional. (M-2 was a line of luz-money, which left @luz-ds/ai: tests/lighter-process.test.js.)
 *   F-5  every kind of site says, in one line, to ask the person what a lawyer should review when the page has a form, prices,
 *        comments, accounts or a script from another origin, and where the list of legal pages is (references/reviewers.md)
 */
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf-8");

describe("F-5: each kind of site points to the legal pages and to a lawyer", () => {
  for (const kind of ["landing", "blog", "docs", "app"]) {
    it(`${kind}: a line in its preset and in the reference the skill reads`, () => {
      const line = "If the page has a form, prices, comments, accounts or a script from another origin, ask the person what a lawyer should review (the list is in `references/reviewers.md`, \"Legal pages\"); write no legal text yourself.";
      expect(read(`packages/ai/src/kinds/${kind}.md`)).toContain(line);
      expect(read(`packages/ai/skills/luz/references/kinds/${kind}.md`)).toContain(line);
    });
  }
  it("points to a section that exists", () => {
    expect(read("packages/ai/skills/luz/references/reviewers.md")).toMatch(/^#+ Legal pages/m);
  });
});
