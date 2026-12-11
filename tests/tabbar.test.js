/**
 * .luz-tabbar: what a browser in a test cannot show. A window of Chromium has no home indicator, so env(safe-area-inset-bottom) is 0
 * there and the spec (tabbar.spec.js) cannot see the space the bar keeps under its links; this reads it from the stylesheet and from the
 * page that tells how to use it, which must say the one thing a phone needs for the value to be anything but 0.
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(resolve(repo, file), "utf-8");

describe(".luz-tabbar and the safe area of a phone", () => {
  const css = read("packages/catalog/src/components/tabbar.css");
  const block = /(?:^|\n)\.luz-tabbar\s*\{([^}]*)\}/.exec(css)?.[1] ?? "";

  it("pads the end of the block of the bar with the bottom safe area, so the home indicator does not cover the links", () => {
    expect(block, "the .luz-tabbar rule").not.toBe("");
    expect(block).toMatch(/padding-block-end:\s*env\(safe-area-inset-bottom\)/);
  });

  it("the fixture and the docs page both ask for viewport-fit=cover, without which that safe area is always 0", () => {
    expect(read("tests/fixtures/tabbar.html")).toMatch(/<meta name="viewport"[^>]*viewport-fit=cover/);
    expect(read("apps/docs/pages/catalog/tabbar.html")).toContain("viewport-fit=cover");
  });
});
