/**
 * A layout changes at a breakpoint of tokens.json (analysis 2026-12-07, #271). A media query cannot read a custom
 * property, so the number is typed; this test reads every width query of packages/core and packages/catalog against
 * the scale and lets only a token, or a token plus or minus one pixel (the pair `max-width: 768px` / `min-width: 769px`
 * that never overlap), through. The two widths that are off the scale are known and written in DESIGN.md (DR-17).
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { repo } from "./helpers/page-facts.js";

const read = (path) => readFileSync(join(repo, path), "utf-8");
const tokens = Object.values(JSON.parse(read("packages/tokens/tokens.json")).breakpoint).map((b) => parseFloat(b.value ?? b.$value));

function cssUnder(dir) {
  return readdirSync(join(repo, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? cssUnder(`${dir}/${e.name}`) : e.name.endsWith(".css") && !e.name.endsWith(".min.css") ? [`${dir}/${e.name}`] : [],
  );
}

/** Every width in a width media feature, in px: (min-width: 641px), (width >= 64rem), (769px <= width < 60rem). */
function widths(query) {
  const px = ([, n, unit]) => (unit === "rem" ? parseFloat(n) * 16 : parseFloat(n));
  const found = [...query.matchAll(/width\s*(?::|[<>]=?)\s*([\d.]+)(px|rem)/g), ...query.matchAll(/([\d.]+)(px|rem)\s*[<>]=?\s*width/g)];
  return found.map((m) => px(m[0].match(/([\d.]+)(px|rem)/) ? [m[0], ...m[0].match(/([\d.]+)(px|rem)/).slice(1)] : m));
}

const uses = [];
for (const file of [...cssUnder("packages/core/src"), ...cssUnder("packages/catalog/src")]) {
  const css = read(file).replace(/\/\*[\s\S]*?\*\//g, "");
  for (const m of css.matchAll(/@media\s+([^{]+)\{/g)) for (const width of widths(m[1])) uses.push({ file, query: m[1].trim(), width });
}

// The widths that are off the scale today: the language switcher folds below the narrowest phone and waits for 400 px to
// show its chevron (a 375 px bar has 18 px to spare), and the page rail
// and the docs layout open at 60rem, between the medium and the large step
const OFF_SCALE = new Map([
  [359, "catalog/src/components/lang-switch.css"],
  [399, "catalog/src/components/lang-switch.css"],
  [960, "catalog/src/components/page-rail.css"],
]);

describe("the width queries of the packages follow the breakpoint scale", () => {
  it("finds the queries it reads", () => {
    expect(tokens).toEqual([640, 768, 1024, 1280, 1536, 1920]);
    expect(uses.length).toBeGreaterThan(30);
  });

  it("uses a token, or a token plus or minus a pixel, except the widths written down as off the scale", () => {
    const stray = uses.filter(({ width }) => !tokens.some((t) => Math.abs(width - t) <= 1) && !OFF_SCALE.has(width));
    expect(stray.map((u) => `${u.file}: ${u.query}`)).toEqual([]);
  });

  it("keeps the list of off-scale widths honest: each is still used, in the file named", () => {
    for (const [width, file] of OFF_SCALE) expect(uses.some((u) => u.width === width && u.file.includes(file)), `${width}px in ${file}`).toBe(true);
  });
});

describe("DESIGN.md writes the breakpoint convention as DR-17", () => {
  const text = read("DESIGN.md");
  const body = text.split(/^### DR-17\b/m)[1]?.split(/^#{2,3} /m)[0] ?? "";

  it("has the rule, in its six fields, naming the breakpoint tokens", () => {
    expect(body, "DR-17").toBeTruthy();
    for (const field of ["Rule", "Why", "Tokens", "Look at", "Exceptions"]) expect(body, field).toMatch(new RegExp(`^\\*\\*${field}:\\*\\*`, "m"));
    expect(body).toMatch(/--luz-mq-md/);
    expect(body).toMatch(/one pixel/);
  });

  it("says in its Exceptions where the scale is not followed, and that it is not a luz-exception", () => {
    const exceptions = body.split(/^\*\*Exceptions:\*\*/m)[1] ?? "";
    expect(exceptions).toMatch(/language switcher/);
    expect(exceptions).toMatch(/page rail/);
    expect(exceptions).toMatch(/\((proposed|decided) 20\d\d-\d\d-\d\d\)/);
    expect(exceptions).not.toMatch(/luz-exception|EX-\d+/);
  });
});
