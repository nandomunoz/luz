/**
 * Bytes for the core budget (budgets.json, red line 17), with no change a
 * reader can see. Core's luz.min.css and luz.conditional.min.css are close to
 * their ceiling, and a ceiling is never raised: the bytes come from
 *   - the white space esbuild leaves and CSS does not need, removed by
 *     scripts/css-tighten.js after the minifier (the core build runs it on
 *     every .min.css it writes);
 *   - one spelling for one thing in core's sources, the one the system
 *     already uses most, so gzip finds it again: the logical size and offset
 *     properties (SR-4), `border: 0` and `flex: none`;
 *   - a condition that tests a feature twice: every browser with CSS anchor
 *     positioning has the popover API.
 * The built files are read as text (`pnpm build` writes them, as for every
 * test of dist/).
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../", import.meta.url));
const src = join(root, "packages/core/src");
const read = (path) => readFileSync(join(root, path), "utf-8");

// Imported on demand, so a base without the module fails each test with a sentence
const tightener = await import("../scripts/css-tighten.js").catch(() => null);
const tighten = (css) => {
  expect(tightener?.tightenCss, "scripts/css-tighten.js exports tightenCss()").toBeTypeOf("function");
  return tightener.tightenCss(css);
};

/** Every stylesheet of core's sources, the themes aside (a consumer's starting point). */
function sources(dir = src) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "themes" ? [] : sources(path);
    return name.endsWith(".css") ? [path] : [];
  });
}

/** The declarations of a stylesheet: { file, line, rule, prop, value }, comments blanked. */
function declarations(path) {
  const css = readFileSync(path, "utf-8").replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " "));
  const out = [];
  const preludes = [];
  let from = 0;
  for (let i = 0; i < css.length; i++) {
    const c = css[i];
    if (c === "{") {
      preludes.push(css.slice(from, i).trim());
      from = i + 1;
    } else if (c === ";" || c === "}") {
      const text = css.slice(from, i);
      const colon = text.indexOf(":");
      if (colon > -1 && /^\s*-?[a-z-]+\s*$/.test(text.slice(0, colon))) {
        out.push({
          file: path.slice(root.length),
          line: css.slice(0, from + text.search(/\S/)).split("\n").length,
          rule: preludes.at(-1) ?? "",
          prop: text.slice(0, colon).trim(),
          value: text.slice(colon + 1).trim(),
        });
      }
      if (c === "}") preludes.pop();
      from = i + 1;
    }
  }
  return out;
}

const all = sources().flatMap(declarations);
const where = (d) => `${d.file}:${d.line} ${d.prop}: ${d.value}`;

describe("scripts/css-tighten.js", () => {
  it("drops the space after the colon of a custom property and after a comma in its value", () => {
    expect(tighten(":root{--a: 0;--b: max(1rem, var(--c));--d: var(--e)}")).toBe(":root{--a:0;--b:max(1rem,var(--c));--d:var(--e)}");
  });

  it("drops the spaces around * and / in a value, and keeps those around + and -", () => {
    expect(tighten(".a{margin:calc(-1 * var(--s));aspect-ratio:16 / 9;inset:calc(100% + 6px) calc(1px - 2px)}")).toBe(
      ".a{margin:calc(-1*var(--s));aspect-ratio:16/9;inset:calc(100% + 6px) calc(1px - 2px)}",
    );
  });

  it("never touches a selector, a string, a comma outside a custom property or a media query", () => {
    const css = '.a * .b{content:" * / " / "";font-family:a, b}@media(min-width:1px){.c :is(d, e){color:red}}';
    expect(tighten(css)).toBe('.a * .b{content:" * / "/"";font-family:a, b}@media(min-width:1px){.c :is(d, e){color:red}}');
  });

  it("drops the space between @supports or @container and its condition, and after a colon in it", () => {
    expect(tighten("@supports (a: b) and (c: d){.x{color:red}}@container (max-width: 480px){.y{color:red}}")).toBe(
      "@supports(a:b) and (c:d){.x{color:red}}@container(max-width:480px){.y{color:red}}",
    );
  });

  it("goes into @layer, @media and @keyframes, and only removes white space", () => {
    const css = "@layer l{@media print{:root{--a: b}}@keyframes k{to{transform:scale(2 * 1)}}}";
    const out = tighten(css);
    expect(out).toBe("@layer l{@media print{:root{--a:b}}@keyframes k{to{transform:scale(2*1)}}}");
    expect(out.replace(/\s/g, "")).toBe(css.replace(/\s/g, ""));
  });
});

describe("the minified core stylesheets", () => {
  for (const file of ["luz.min.css", "luz.conditional.min.css", "base.min.css", "print.min.css", "components/form.min.css"]) {
    it(`${file} has been through tightenCss()`, () => {
      const path = join(root, "packages/core/dist", file);
      expect(existsSync(path), `run pnpm core:build first (${file})`).toBe(true);
      const css = readFileSync(path, "utf-8");
      expect(tighten(css)).toBe(css);
    });
  }
});

describe("one spelling in core's sources", () => {
  it("sizes and offsets are logical properties (SR-4), but for the scrollbar, whose width and height are physical", () => {
    const physical = all.filter(
      (d) => /^(min-|max-)?(width|height)$|^(top|bottom)$|^(padding|margin)-(top|bottom)$/.test(d.prop) && !d.rule.includes("::-webkit-scrollbar"),
    );
    expect(physical.map(where)).toEqual([]);
  });

  it("no border is `border: 0`, never `border: none`", () => {
    expect(all.filter((d) => d.prop === "border" && d.value === "none").map(where)).toEqual([]);
  });

  it("an item that does not shrink is `flex: none`, never `flex-shrink: 0`", () => {
    expect(all.filter((d) => d.prop === "flex-shrink" && d.value === "0").map(where)).toEqual([]);
  });
});

describe("the dropdown's conditions", () => {
  it("anchor positioning is not tested together with the popover API, which every browser that has it has too", () => {
    const css = read("packages/core/src/components/dropdown.css");
    const anchored = [...css.matchAll(/@supports([^{]+)\{/g)].map((m) => m[1].trim()).filter((c) => c.includes("anchor-name"));
    expect(anchored).toHaveLength(1);
    expect(anchored[0]).not.toMatch(/popover-open/);
  });
});

