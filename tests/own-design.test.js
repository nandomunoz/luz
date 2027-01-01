/**
 * LUZ under a design of your own, the facts (the browser half is
 * own-design.spec.js):
 *   - each dist/components/<name>.css of core carries what it reads of the
 *     settings and the rules it shares with its bare element, so nothing says
 *     it needs base.css;
 *   - the page "Use LUZ with your own design" names the three levels, imports
 *     only what the packages export, and lists the --luz-btn-* properties the
 *     button reads, with the fallback the CSS has;
 *   - the reference of the skill names the same levels.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (path) => readFileSync(`${root}${path}`, "utf-8");
const text = (html) => html.replace(/<[^>]+>/g, "").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const pieces = readdirSync(`${root}packages/core/src/components`).filter((f) => f.endsWith(".css") && f !== "index.css");
const settings = [...read("packages/core/src/settings/_settings.css").matchAll(/^\s*(--luz-[\w-]+):/gm)].map((m) => m[1]);

describe("a component stylesheet of core works after the tokens alone", () => {
  it.each(pieces)("%s declares each setting of core it reads, and its header asks for the tokens only", (file) => {
    const css = read(`packages/core/dist/components/${file}`);
    for (const name of settings) if (css.includes(`var(${name})`)) expect(css, name).toMatch(new RegExp(`^\\s*${name}:`, "m"));
    expect(css).not.toMatch(/Requires:[^*]*base\.css/);
  });

  it("carries the rules it shares with its bare element, and never the bare element", () => {
    const shared = { form: ".luz-input", select: ".luz-select", table: ".luz-table", modal: ".luz-modal", code: ".luz-code-block" };
    for (const [name, block] of Object.entries(shared)) {
      const layer = read(`packages/core/dist/components/${name}.css`).match(/@layer luz\.elements \{([^]*?)\n\}\n@layer luz\.components/)?.[1] ?? "";
      expect(layer, name).toContain(`:where(${block}`);
      expect(layer, name).not.toMatch(/:where\((?:input|select|table|dialog|pre|textarea|fieldset)\b/);
    }
  });
});

const PAGE = "apps/docs/pages/get-started/your-own-design.html";
const LEVELS = ["Tokens only", "Tokens and the pieces you pick", "Everything"];

describe("the page Use LUZ with your own design", () => {
  const page = existsSync(`${root}${PAGE}`) ? read(PAGE) : "";

  it("has the three levels, in order, as sections and in the table", () => {
    const titles = [...page.matchAll(/<h2[^>]*>([^<]+)<\/h2>/g)].map((m) => m[1]);
    expect(titles.filter((t) => LEVELS.includes(t))).toEqual(LEVELS);
    expect([...page.matchAll(/data-label="Level"><div><a href="#[\w-]+">([^<]+)</g)].map((m) => m[1])).toEqual(LEVELS);
  });

  it("imports only what the packages export, and a level never imports the one above", () => {
    const code = (id) => text(page.match(new RegExp(`<code id="${id}">([^]*?)</code>`))?.[1] ?? "");
    const imports = (id) => [...code(id).matchAll(/import "@luz-ds\/(\w+)\/([^"]+)"/g)].map(([, pkg, path]) => {
      const { exports } = JSON.parse(read(`packages/${pkg}/package.json`));
      const entry = exports[`./${path}`] ?? exports[`./${path.replace(/[^/]+$/, "*")}`];
      expect(entry, `${pkg}/${path}`).toBeDefined();
      const file = (entry.default ?? entry).replace("*", path.split("/").pop());
      expect(existsSync(`${root}packages/${pkg}/${file}`), `${pkg}/${path}`).toBe(true);
      return `${pkg}/${path}`;
    });
    expect(imports("code-own-tokens")).toEqual(["tokens/css"]);
    expect(imports("code-own-pieces")).toEqual(["tokens/css", "core/components/button.css", "core/components/form.css"]);
    expect(imports("code-own-conditional")).toEqual(["tokens/css", "core/conditional.css"]);
    expect(imports("code-own-all").slice(0, 2)).toEqual(["tokens/css", "core/css"]);
  });

  it("lists the --luz-btn-* properties the button reads, with their fallbacks, and the bare button reads the same", () => {
    const knobs = (css) => [...new Set([...css.replace(/\/\*[^]*?\*\//g, "").matchAll(/var\((--luz-btn-[\w-]+)/g)].map((m) => m[1]))].sort();
    const button = read("packages/core/src/components/button.css");
    const rows = [...page.matchAll(/data-label="Property"><div><code>([^<]+)<\/code>.*?data-label="If you do not set it"><div>(.*?)<\/div>/g)].map((m) => [m[1], text(m[2])]);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.map(([name]) => name).sort()).toEqual(knobs(button));
    expect(knobs(read("packages/core/src/elements/forms.css"))).toEqual(knobs(button));
    for (const [name, fallback] of rows) if (name !== "--luz-btn-shadow-active") expect(button).toContain(`var(${name}, ${fallback})`);
  });

  it("the skill's levels.md has the same three names, and links the page", () => {
    const levels = read("packages/ai/skills/luz/references/levels.md");
    const named = [...levels.matchAll(/^\|[^|]+\| ([^|]+) \|[^|]+\|$/gm)].map((m) => m[1].trim());
    expect(named.filter((n) => LEVELS.includes(n))).toEqual(LEVELS);
    expect(levels).toContain("/docs/get-started/your-own-design/");
  });
});
