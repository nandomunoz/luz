/**
 * The small theme template (packages/core/src/themes/_template-small.css):
 * eight values, each with its light and its dark side, and the rest derived.
 * It must name every token the full template names, type no more than the
 * first part does, pass the consumer's contrast check as it is and with the
 * neutrals and colours of other brands, and leave high contrast to LUZ.
 * tests/theme-template.test.js keeps the full one in step with semantic.css;
 * tests/theme-small.spec.js looks at this one in a browser.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { analyze } from "../packages/tokens/lib/check.js";
import { run } from "../packages/tokens/lib/cli.js";
import { createResolver, parseColor } from "../packages/tokens/lib/contrast.js";
import { parseRules, targetsOf, valuesFor } from "../packages/tokens/lib/theme.js";

const path = (file) => fileURLToPath(new URL(`../${file}`, import.meta.url));
const read = (file) => (existsSync(path(file)) ? readFileSync(path(file), "utf-8") : "");

const SMALL = "packages/core/src/themes/_template-small.css";
const small = read(SMALL);
const full = read("packages/core/src/themes/_template.css");
const primitives = Object.entries(JSON.parse(read("packages/tokens/tokens.json")).color).flatMap(([family, steps]) => Object.entries(steps).map(([step, { value }]) => `  --luz-${family}-${step}: ${value};`));
const tokens = `:root {\n${primitives.join("\n")}\n}\n${read("packages/tokens/src/semantic.css")}`;
const LUZ = { file: "tokens", rules: parseRules(tokens) };

const target = (mode, theme = "my-brand") => ({ name: `${theme}/${mode}`, theme, tone: null, mode, scheme: mode === "high-contrast" ? null : mode, custom: true });
const names = (css) => parseRules(css).flatMap((rule) => rule.declarations.map((d) => d.name));
const check = (css) => run(["check-contrast", "my.css"], { tokensPath: "tokens.css", read: (file) => (file === "my.css" ? css : tokens) });

/** The declarations between "1. YOURS" and "2. DERIVED". */
const yours = small.split("1. YOURS")[1]?.split("2. DERIVED")[0] ?? "";
const typed = [...yours.matchAll(/(--luz-[\w-]+): ([^;]+);/g)].map(([, name, value]) => ({ name, value }));
const withValues = (values) => Object.entries(values).reduce((css, [name, value]) => css.replace(new RegExp(`(\n  --luz-${name}: )[^;]+;`), (_, start) => `${start}${value};`), small);

describe("the small theme template", () => {
  it("starts from eight values, which are colours and not formulas", () => {
    expect(typed.map((t) => t.name)).toEqual(["surface-page", "surface", "text-primary", "text-secondary", "divider", "brand-primary", "brand-fill", "text-on-fill"].map((n) => `--luz-${n}`));
    for (const { name, value } of typed) expect(value, name).toMatch(/^(light-dark\(#[0-9a-f]{6}, #[0-9a-f]{6}\)|#[0-9a-f]{3,6})$/);
  });

  it("names every token of the full template, once, and no other", () => {
    const wanted = new Set(names(full));
    const got = names(small).filter((n) => n.startsWith("--luz-"));
    expect(got.length).toBe(new Set(got).size);
    expect(got.sort()).toEqual([...wanted].sort());
  });

  it("says the name of the theme once in its CSS", () => {
    expect(small.replace(/\/\*[\s\S]*?\*\//g, "").match(/my-brand/g)).toHaveLength(1);
  });

  it("is less than half of the full one", () => {
    expect(small.length).toBeGreaterThan(0);
    expect(small.length).toBeLessThan(full.length / 2);
  });

  it("passes the consumer's contrast check as it is, with nothing ignored and no unknown name", () => {
    const { code, stdout } = check(small);
    expect(stdout).toMatch(/^✓ contrast: .*my-brand\/dark.*meet WCAG/);
    expect(stdout.trim().split("\n")).toHaveLength(1);
    expect(code).toBe(0);
  });

  it("is LUZ's own look in the eight values: the ones of semantic.css in light and in dark", () => {
    const mine = { file: "small", rules: parseRules(small) };
    const theirs = { file: "full", rules: parseRules(full) };
    for (const mode of ["light", "dark"]) {
      const a = createResolver(valuesFor(target(mode), [LUZ, mine]).values, { scheme: mode });
      const b = createResolver(valuesFor(target(mode), [LUZ, theirs]).values);
      for (const { name } of typed) expect(parseColor(a(name).value), `${mode}: ${name}`).toEqual(parseColor(b(name).value));
    }
  });

  // Palettes a project could bring: page, surface, text, secondary text and divider, light then dark
  const NEUTRALS = {
    white: [["#ffffff", "#000000"], ["#ffffff", "#111111"], ["#111111", "#ffffff"], ["#555555", "#bbbbbb"], ["#dddddd", "#333333"]],
    slate: [["#f8fafc", "#0f172a"], ["#ffffff", "#1e293b"], ["#0f172a", "#f1f5f9"], ["#475569", "#cbd5e1"], ["#e2e8f0", "#334155"]],
    soft: [["#f4f1ea", "#1e1e1e"], ["#fbf9f4", "#262626"], ["#333333", "#e6e6e6"], ["#5a5a5a", "#b5b5b5"], ["#ddd8cc", "#444444"]],
  };
  // Link, then button, light then dark
  const COLOURS = {
    blue: [["#2365a6", "#6fb1ec"], ["#2365a6", "#2172c1"]],
    red: [["#b91c1c", "#fca5a5"], ["#b91c1c", "#dc2626"]],
    green: [["#166534", "#86efac"], ["#166534", "#15803d"]],
    pink: [["#9d174d", "#f9a8d4"], ["#be185d", "#db2777"]],
    orange: [["#9a3412", "#fdba74"], ["#c2410c", "#c2410c"]],
  };
  for (const [neutral, n] of Object.entries(NEUTRALS)) {
    for (const [colour, c] of Object.entries(COLOURS)) {
      it(`what it derives keeps its contrast with ${neutral} neutrals and a ${colour} brand`, () => {
        const sides = [...n, ...c].map(([light, dark]) => `light-dark(${light}, ${dark})`);
        const css = withValues(Object.fromEntries(["surface-page", "surface", "text-primary", "text-secondary", "divider", "brand-primary", "brand-fill"].map((name, i) => [name, sides[i]])));
        expect(css).not.toBe(small);
        const { failures, unreadable } = analyze([LUZ, { file: "my.css", rules: parseRules(css) }]);
        expect(failures.map((f) => `${f.mode}: ${f.foreground} on ${f.background} ${f.ratio}`)).toEqual([]);
        expect(unreadable).toEqual([]);
      });
    }
  }

  it("with one plain colour and color-scheme: dark, is a theme of one mode", () => {
    const dark = small.replace(/light-dark\(#[0-9a-f]{6}, (#[0-9a-f]{6})\)(?=[^]*2\. DERIVED)/g, "$1").replace(/color-scheme: [^;]+;/, "color-scheme: dark;");
    expect(dark).not.toBe(small);
    expect(check(dark).stdout).toMatch(/^✓/);
  });
});

describe("high contrast with a theme that does not write it", () => {
  const HIGH = LUZ.rules.find((rule) => rule.selectors.includes('[data-theme="high-contrast"]')).declarations;

  it("is LUZ's own, whole", () => {
    expect(small).not.toBe("");
    const { values, origin } = valuesFor(target("high-contrast"), [LUZ, { file: "small", rules: parseRules(small) }]);
    for (const { name, value } of HIGH) expect(values[name], name).toBe(value);
    expect(Object.values(origin).filter(({ file }) => file === "small")).toEqual([]);
  });

  it("changes nothing in a theme that writes it: the full template and the themes of tokens set every token", () => {
    const themes = ["packages/core/src/themes/_template.css", ...readdirSync(path("packages/tokens/src/themes")).filter((f) => f.endsWith(".css")).map((f) => `packages/tokens/src/themes/${f}`)];
    for (const file of themes) {
      const rules = parseRules(read(file));
      for (const t of targetsOf(rules).filter((one) => one.mode === "high-contrast")) {
        const { origin } = valuesFor(t, [LUZ, { file, rules }]);
        expect(HIGH.filter(({ name }) => origin[name].file !== file).map(({ name }) => name), `${file} ${t.name}`).toEqual([]);
      }
    }
  });
});

describe("the recipes of the docs", () => {
  const block = (page, id) => page.split(`<code id="${id}">`)[1]?.split("</code>")[0] ?? "";
  const tokensOf = (code) => [...code.matchAll(/--luz-([\w-]+): ([^;]+);/g)].map(([, name, value]) => [name, value]);

  for (const [id, names] of [
    ["code-theme-color", ["brand-primary", "brand-fill", "text-on-fill"]],
    ["code-theme-neutrals", ["surface-page", "surface", "text-primary", "text-secondary", "divider"]],
  ]) {
    it(`${id}: changes the tokens it says, and passes the check in the small template`, () => {
      const page = read("apps/docs/pages/tokens/themes.html");
      const recipe = tokensOf(block(page, id));
      expect(recipe.map(([name]) => name)).toEqual(names);
      const css = withValues(Object.fromEntries(recipe));
      expect(css).not.toBe(small);
      expect(check(css).stdout).toMatch(/^✓/);
    });
  }

  it("the page names the eight values in its table", () => {
    const table = read("apps/docs/pages/tokens/themes.html").split('aria-label="The eight values of a theme"')[1]?.split("</table>")[0] ?? "";
    expect([...table.matchAll(/<code>(--luz-[\w-]+)<\/code>/g)].map((m) => m[1])).toEqual(typed.map((t) => t.name));
  });
});
