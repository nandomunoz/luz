/**
 * The icon token (DESIGN.md DR-18): --luz-icon-chevron is the one chevron of every control that opens, a primitive of
 * @luz-ds/tokens that a component uses as a mask and paints with currentcolor. Read from the built tokens
 * (packages/tokens/dist/tokens.css, luz-tokens.css), so run after `pnpm tokens:build`.
 *
 * It is one value for every mode: declared once, on :root, never redrawn in a theme block. It is a data: URL SVG, a shape with no
 * size of its own (a viewBox and no width or height), so it fills the box a component gives it. Its page of the docs
 * (/docs/tokens/icons/) names every icon token the build writes.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = resolve(root, "packages/tokens/dist");
const built = existsSync(resolve(dist, "tokens.css")) && existsSync(resolve(dist, "luz-tokens.css"));
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");

describe.skipIf(!built)("--luz-icon-chevron in the built tokens", () => {
  for (const file of ["tokens.css", "luz-tokens.css"]) {
    const css = strip(readFileSync(resolve(dist, file), "utf-8"));
    /** Every block of the file as { selector, body }. */
    const blocks = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ selector: selector.trim(), body }));
    const declarations = blocks.flatMap((b) => [...b.body.matchAll(/(--luz-icon-[\w-]+)\s*:\s*([^;]+);/g)].map((m) => ({ selector: b.selector, name: m[1], value: m[2].trim() })));

    it(`${file}: is declared once, on :root, and in no theme block`, () => {
      const chevron = declarations.filter((d) => d.name === "--luz-icon-chevron");
      expect(chevron).toHaveLength(1);
      expect(chevron[0].selector).toBe(":root");
    });

    it(`${file}: is a data: URL SVG of a down chevron on a 24 grid, with no size of its own`, () => {
      const value = declarations.find((d) => d.name === "--luz-icon-chevron")?.value ?? "";
      expect(value).toMatch(/^url\("data:image\/svg\+xml,[^"]+"\)$/);
      const svg = decodeURIComponent(/^url\("data:image\/svg\+xml,([^"]+)"\)$/.exec(value)[1]);
      expect(svg).toMatch(/^<svg [^>]*xmlns='http:\/\/www\.w3\.org\/2000\/svg'/);
      expect(svg).toContain("viewBox='0 0 24 24'");
      expect(svg, "a viewBox and no width or height: it fills the box that masks it").not.toMatch(/<svg [^>]*\s(width|height)=/);
      expect(svg).toContain("<path d='M6 9l6 6 6-6'/>");
      expect(svg, "no script, no image, no external reference").not.toMatch(/<script|<image|href=|url\(/i);
    });
  }

  it("is a primitive of tokens.json, an image, the same value as the build", () => {
    const tokens = JSON.parse(readFileSync(resolve(root, "packages/tokens/tokens.json"), "utf-8"));
    expect(tokens.icon.chevron.type).toBe("image");
    expect(strip(readFileSync(resolve(dist, "tokens.css"), "utf-8"))).toContain(`--luz-icon-chevron: ${tokens.icon.chevron.value};`);
  });

  it("has its page in the docs, which names every icon token the build writes", () => {
    const page = readFileSync(resolve(root, "apps/docs/pages/tokens/icons.html"), "utf-8");
    const names = [...new Set([...readFileSync(resolve(dist, "tokens.css"), "utf-8").matchAll(/(--luz-icon-[\w-]+)\s*:/g)].map((m) => m[1]))];
    expect(names).toContain("--luz-icon-chevron");
    for (const name of names) expect(page, name).toContain(name);
  });
});
