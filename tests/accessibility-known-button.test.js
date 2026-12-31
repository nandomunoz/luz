/**
 * A `.luz-btn` wraps a long label (packages/core/src/components/button.css; tests/consumer-defects.spec.js measures it
 * at 320 px). Until 2026-12-31 it had `white-space: nowrap` and the accessibility statement, apps/docs/pages/accessibility.html,
 * listed the overflow under "Known issues": the statement must not say it again while the button wraps.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readPage, repo, sectionsOf } from "./helpers/page-facts.js";

const css = readFileSync(`${repo}/packages/core/src/components/button.css`, "utf-8");

describe("the label of a button wraps, and the accessibility statement does not say otherwise", () => {
  it(".luz-btn sets white-space: normal, and no rule of the file sets nowrap", () => {
    expect(css).toMatch(/\.luz-btn\s*\{[^}]*white-space:\s*normal/);
    expect(css).not.toMatch(/white-space:\s*nowrap/);
  });

  it("no known issue says the label of a button does not wrap", () => {
    const known = sectionsOf(readPage("accessibility.html").body).get("h-a11y-known");
    expect(known, "a Known issues section").toBeTruthy();
    expect(known.html).not.toMatch(/<strong>Button\.<\/strong>/);
  });
});
