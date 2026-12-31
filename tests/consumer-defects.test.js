/**
 * The sources behind tests/consumer-defects.spec.js: the text on the logo of the sidebar has a token of its own, read in
 * every mode of every theme that ships and measured by the contrast check, and the title of the hero has the display size
 * the skill recommends.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { pairsFor } from "../packages/tokens/lib/contrast.js";
import { MODES, contrast, themeContrast, themeTones } from "./helpers/design-tokens.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf-8");

describe("the text on the logo of the sidebar", () => {
  it("is a pair of the contrast check, 4.5:1 or more", () => {
    const pair = pairsFor("light").find((p) => p.fg.includes("sidebar-logo-text"));
    expect(pair?.bg).toEqual(["sidebar-logo-bg"]);
    expect(pair?.min).toBeGreaterThanOrEqual(4.5);
  });

  it.each(MODES)("%s: is read on the logo, in Vejer and in each tone of oslo", (mode) => {
    expect(contrast(mode, "sidebar-logo-text", "sidebar-logo-bg")).toBeGreaterThanOrEqual(4.5);
    for (const tone of themeTones("oslo")) expect(themeContrast("oslo", tone, mode, "sidebar-logo-text", "sidebar-logo-bg"), tone).toBeGreaterThanOrEqual(4.5);
  });
});

describe("the title of the hero", () => {
  it("has the display size of the skill (design.md, Typography)", () => {
    const size = /^\| Display title[^|]*\| `([^`]+)`/m.exec(read("packages/ai/skills/luz/references/design.md"))?.[1];
    expect(size).toMatch(/^clamp\(/);
    expect(read("packages/catalog/src/components/hero.css")).toContain(`font-size: ${size};`);
  });
});
