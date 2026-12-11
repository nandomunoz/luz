/**
 * The Themes area of the docs (/docs/themes/, /docs/themes/vejer/ and /docs/themes/oslo/, in English and in Spanish): the
 * page of the default look, Vejer, and the page of the opt-in theme oslo. What the page says is computed from the tokens, never typed (a11y.md HUB-8): every contrast ratio of its
 * tables is recomputed here from packages/tokens/src/themes/oslo.css, in each tone and each mode, so a change to the theme
 * that the page does not carry fails here, with the row. The specimens are live pages in a browser (tests/themes-oslo.spec.js).
 *
 *   - the area: after Tokens, before Core, documents @luz-ds/tokens, three pages in a fixed order: the index, Vejer, Oslo;
 *   - the page of Vejer: three specimens, light, dark and high contrast, each pinned (data-docs-pin) so it stays in its
 *     mode whatever the mode of the page is; one table of contrast, recomputed from the tokens;
 *   - the page of oslo: three specimens for each tone (light, dark, high contrast), each of real LUZ markup that names its
 *     own theme, tone and mode; one table of contrast for each tone, with the figures recomputed; a way on to the components;
 *   - the layout links oslo.css after the tokens and before core, on every docs page; the home page does not link it.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { readHtml } from "../scripts/docs-site/html.js";
import { buildSite, readingOrder } from "../scripts/docs-site/site.js";
import { site } from "./helpers/docs-site.js";
import { MODES, contrast, formatRatio, themeContrast } from "./helpers/design-tokens.js";
import { find, findAll, hasClass, parse, query, queryAll, textOf } from "./helpers/html-dom.js";

const repo = fileURLToPath(new URL("../", import.meta.url));
const read = (path) => readFileSync(join(repo, path), "utf-8");

const TONES = ["azul", "granate"];
const ROUTE = "/docs/themes/oslo/";
const VEJER = "/docs/themes/vejer/";
const INDEX = "/docs/themes/";

const english = site.byRoute.get(ROUTE);
const { rendered } = buildSite(site);

/** The body of the Spanish page, with its front matter taken off. */
// Where a page is not there yet the tests fail on what they expect of it, not on a missing file
const spanish = (path) => {
  const text = existsSync(join(repo, "apps/docs/i18n/es/pages/" + path)) ? read("apps/docs/i18n/es/pages/" + path) : "";
  return { text, body: text.replace(/^<!--[\s\S]*?-->/, ""), meta: text.match(/^<!--([\s\S]*?)-->/)?.[1] ?? "" };
};

describe("the area Themes", () => {
  it("is after Tokens and before Core in site.json, for the package @luz-ds/tokens, with its own slug", () => {
    const ids = site.areas.map((a) => a.id);
    expect(ids.indexOf("themes")).toBe(ids.indexOf("tokens") + 1);
    expect(ids.indexOf("components")).toBe(ids.indexOf("themes") + 1);
    expect(site.areas.find((a) => a.id === "themes")).toMatchObject({ label: "Themes", slug: "themes", package: "@luz-ds/tokens" });
  });

  it("has three pages: the index, then Vejer (the default), then Oslo (the opt-in)", () => {
    const pages = site.pages.filter((p) => p.meta.area === "themes").sort((a, b) => Number(a.meta.order) - Number(b.meta.order));
    expect(pages.map((p) => p.route)).toEqual([INDEX, VEJER, ROUTE]);
    expect(pages.map((p) => p.meta.title)).toEqual(["Themes", "Vejer", "Oslo"]);
    expect(english?.meta.files).toBe("themes/oslo.css");
  });

  it("is read in the order Tokens, Themes, Core: the last page of Tokens, the index of Themes, Vejer, Oslo, the index of Core", () => {
    const order = readingOrder(site).map((p) => p.route);
    const at = (route) => order.indexOf(route);
    expect(at(INDEX)).toBeGreaterThan(-1);
    expect(at(VEJER)).toBe(at(INDEX) + 1);
    expect(at(ROUTE)).toBe(at(VEJER) + 1);
    expect(order[at(ROUTE) + 1]).toBe("/docs/components/");
    expect(site.byRoute.get(order[at(INDEX) - 1]).meta.area).toBe("tokens");
  });

  it("has an eyebrow that names the package: Themes · @luz-ds/tokens", () => {
    expect(rendered.has(INDEX), INDEX + " is rendered").toBe(true);
    const head = query(parse(rendered.get(INDEX) ?? "", INDEX), "header.luz-doc-header");
    expect(textOf(query(head, "p.luz-doc-header__eyebrow"))).toBe("Themes · @luz-ds/tokens");
  });
});

describe("the layout of the docs links the theme", () => {
  const layout = read("apps/docs/_layouts/page.html");
  const hrefs = [...layout.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]);

  it("links oslo.css from the tokens package, after luz-tokens.css and before luz.css", () => {
    const tokens = hrefs.indexOf("/packages/tokens/dist/luz-tokens.css");
    const oslo = hrefs.indexOf("/packages/tokens/dist/themes/oslo.css");
    const core = hrefs.indexOf("/packages/core/dist/luz.css");
    expect(tokens, "luz-tokens.css").toBeGreaterThan(-1);
    expect(oslo, "oslo.css").toBeGreaterThan(tokens);
    expect(core, "luz.css").toBeGreaterThan(oslo);
  });

  it("is on every rendered docs page, once, in that place (the Spanish docs have the same layout)", () => {
    let checked = 0;
    for (const [route, html] of rendered) {
      const links = [...html.matchAll(/<link rel="stylesheet" href="([^"]*)"/g)].map((m) => m[1]);
      const index = (re) => links.findIndex((h) => re.test(h));
      // The pages of the docs, not the debug page, which is not a page of the layout
      if (!route.startsWith("/docs/")) continue;
      checked += 1;
      expect(links.filter((h) => /themes\/oslo(?:\.min)?\.css/.test(h)), route).toHaveLength(1);
      expect(index(/themes\/oslo/), route).toBeGreaterThan(index(/luz-tokens/));
      expect(index(/themes\/oslo/), route).toBeLessThan(index(/\/luz(?:\.min)?\.css/));
    }
    expect(checked).toBeGreaterThan(100);  });

  it("is not linked by the home page: the theme is opt-in, and a page that does not ask for it never loads it", () => {
    expect(read("apps/landing/index.html")).not.toMatch(/themes\/oslo/);
  });
});

/* ---- The page of oslo ---------------------------------------------------------------------------- */

const PAGES = [
  ["English", english?.body ?? "", (n) => n],
  ["Spanish", spanish("themes/oslo.html").body, (n) => n.replace(".", ",")],
];

describe.each(PAGES)("the page of oslo, in %s", (language, body, decimal) => {
  const tree = parse(body, "themes/oslo.html (" + language + ")");
  const specimens = findAll(tree, (n) => n.attrs.has("data-docs-specimen"));

  it("has six specimens, three for each tone, one for each mode, each naming its own theme, tone and mode", () => {
    expect(specimens).toHaveLength(6);
    expect(specimens.map((s) => [s.attrs.get("data-tone"), s.attrs.get("data-mode")])).toEqual(TONES.flatMap((tone) => MODES.map((mode) => [tone, mode])));
    for (const s of specimens) expect(s.attrs.get("data-theme"), "the specimen is in oslo whatever the page is").toBe("oslo");
  });

  it("makes each specimen of real LUZ markup that the theme must restyle: a card, a field with its label, the two buttons, an alert, a menu and a table with status tags", () => {
    for (const s of specimens) {
      const where = s.attrs.get("data-tone") + " " + s.attrs.get("data-mode");
      expect(find(s, (n) => hasClass(n, "luz-card")), where + " card").toBeTruthy();
      const input = find(s, (n) => n.name === "input" && hasClass(n, "luz-input"));
      expect(input, where + " input").toBeTruthy();
      expect(find(s, (n) => n.name === "label" && n.attrs.get("for") === input.attrs.get("id")), where + " the label of the input").toBeTruthy();
      expect(findAll(s, (n) => n.name === "button" && hasClass(n, "luz-btn")).length, where + " buttons").toBeGreaterThanOrEqual(2);
      expect(find(s, (n) => hasClass(n, "luz-alert")), where + " alert").toBeTruthy();
      expect(find(s, (n) => hasClass(n, "luz-dropdown")), where + " menu").toBeTruthy();
      expect(find(s, (n) => n.name === "table"), where + " table").toBeTruthy();
      expect(findAll(s, (n) => hasClass(n, "luz-tag")).length, where + " status tags").toBeGreaterThanOrEqual(3);
    }
  });

  it("has no id twice: the six specimens carry the same markup, and each id is its own", () => {
    const ids = [...readHtml(body, "oslo").ids.keys()];
    expect(ids.length).toBeGreaterThan(30);
    const all = [...body.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    expect(all.filter((id, i) => all.indexOf(id) !== i)).toEqual([]);
  });

  it("has a heading for each tone and each mode, in order, the ones the specimens sit under", () => {
    const headings = findAll(tree, (n) => /^h[234]$/.test(n.name)).map((n) => n.attrs.get("id"));
    for (const id of ["tones", "azul", "azul-light", "azul-dark", "azul-high-contrast", "granate", "granate-light", "granate-dark", "granate-high-contrast", "contrast", "contrast-azul", "contrast-granate", "tokens", "known-issues"]) expect(headings, id).toContain(id);
    expect(headings.indexOf("azul-light")).toBeLessThan(headings.indexOf("azul-dark"));
    expect(headings.indexOf("azul-dark")).toBeLessThan(headings.indexOf("azul-high-contrast"));
    expect(headings.indexOf("azul-high-contrast")).toBeLessThan(headings.indexOf("granate"));
  });

  it("has a table of contrast for each tone, with every figure recomputed from the theme (never typed) and none under its minimum", () => {
    const tables = findAll(tree, (n) => n.name === "table" && hasClass(n, "docs-contrast"));
    expect(tables).toHaveLength(2);
    tables.forEach((table, i) => {
      const tone = TONES[i];
      const rows = findAll(table, (n) => n.name === "tr").filter((tr) => findAll(tr, (n) => n.name === "td").length > 0);
      expect(rows.length, tone + " rows").toBeGreaterThanOrEqual(10);
      for (const row of rows) {
        const cells = findAll(row, (n) => n.name === "td");
        expect(cells, tone).toHaveLength(6);
        const [part, pair, ...rest] = cells;
        const [fg, bg] = findAll(pair, (n) => n.name === "code").map((n) => textOf(n).replace(/^--luz-/, ""));
        const minimum = Number(textOf(rest.at(-1)).replace(",", ".").replace(":1", ""));
        expect([3, 4.5], tone + " " + textOf(part) + ": the minimum is 3 or 4.5").toContain(minimum);
        MODES.forEach((mode, m) => {
          const ratio = themeContrast("oslo", tone, mode, fg, bg);
          expect(textOf(rest[m]), tone + " " + textOf(part) + " in " + mode).toBe(decimal(formatRatio(ratio)));
          expect(ratio + 1e-9, tone + " " + textOf(part) + " in " + mode + " keeps its minimum").toBeGreaterThanOrEqual(minimum);
        });
      }
    });
  });

  it("goes on to the components in one click: a link to /docs/components/ (the two-click rule), and to the page to make a theme of your own", () => {
    const links = queryAll(tree, "a").map((a) => a.attrs.get("href"));
    expect(links).toContain("/docs/components/");
    expect(links.some((h) => h.startsWith("/docs/tokens/themes/"))).toBe(true);
  });

  it("says how a page asks for each tone and each mode, in code", () => {
    const codes = findAll(tree, (n) => n.name === "code").map((n) => textOf(n));
    for (const tone of TONES) for (const mode of MODES) expect(codes, tone + " " + mode).toContain('data-tone="' + tone + '" data-mode="' + mode + '"');
  });
});

/* ---- The page of Vejer ---------------------------------------------------------------------------- */

const vejer = site.byRoute.get(VEJER);
const VEJER_PAGES = [
  ["English", vejer?.body ?? "", (n) => n],
  ["Spanish", spanish("themes/vejer.html").body, (n) => n.replace(".", ",")],
];

describe.each(VEJER_PAGES)("the page of Vejer, in %s", (language, body, decimal) => {
  const tree = parse(body, "themes/vejer.html (" + language + ")");
  const specimens = findAll(tree, (n) => n.attrs.has("data-docs-specimen"));

  it("has three specimens, one for each mode, each naming its mode as its theme and pinned, so it stays in it whatever the page does", () => {
    expect(specimens).toHaveLength(3);
    expect(specimens.map((s) => s.attrs.get("data-theme"))).toEqual(MODES);
    for (const s of specimens) expect(s.attrs.has("data-docs-pin"), s.attrs.get("data-theme") + " is pinned").toBe(true);
  });

  it("makes each specimen of the same real LUZ markup as oslo: a card, a field with its label, two buttons, an alert, a menu and a table with status tags", () => {
    for (const s of specimens) {
      const where = s.attrs.get("data-theme");
      expect(find(s, (n) => hasClass(n, "luz-card")), where + " card").toBeTruthy();
      const input = find(s, (n) => n.name === "input" && hasClass(n, "luz-input"));
      expect(input, where + " input").toBeTruthy();
      expect(find(s, (n) => n.name === "label" && n.attrs.get("for") === input.attrs.get("id")), where + " the label of the input").toBeTruthy();
      expect(findAll(s, (n) => n.name === "button" && hasClass(n, "luz-btn")).length, where + " buttons").toBeGreaterThanOrEqual(2);
      expect(find(s, (n) => hasClass(n, "luz-alert")), where + " alert").toBeTruthy();
      expect(find(s, (n) => hasClass(n, "luz-dropdown")), where + " menu").toBeTruthy();
      expect(find(s, (n) => n.name === "table"), where + " table").toBeTruthy();
      expect(findAll(s, (n) => hasClass(n, "luz-tag")).length, where + " status tags").toBeGreaterThanOrEqual(3);
    }
  });

  it("has no id twice, and a heading for each mode, in order, the ones the specimens sit under", () => {
    const all = [...body.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    expect(all.length).toBeGreaterThan(20);
    expect(all.filter((id, i) => all.indexOf(id) !== i)).toEqual([]);
    const headings = findAll(tree, (n) => /^h[234]$/.test(n.name)).map((n) => n.attrs.get("id"));
    for (const id of ["look", "modes", "vejer-light", "vejer-dark", "vejer-high-contrast", "use", "contrast", "tokens", "known-issues"]) expect(headings, id).toContain(id);
    expect(headings.indexOf("vejer-light")).toBeLessThan(headings.indexOf("vejer-dark"));
    expect(headings.indexOf("vejer-dark")).toBeLessThan(headings.indexOf("vejer-high-contrast"));
  });

  it("has one table of contrast, every figure recomputed from the tokens of the mode (never typed) and none under its minimum", () => {
    const tables = findAll(tree, (n) => n.name === "table" && hasClass(n, "docs-contrast"));
    expect(tables).toHaveLength(1);
    const rows = findAll(tables[0], (n) => n.name === "tr").filter((tr) => findAll(tr, (n) => n.name === "td").length > 0);
    expect(rows.length).toBeGreaterThanOrEqual(8);
    for (const row of rows) {
      const cells = findAll(row, (n) => n.name === "td");
      expect(cells).toHaveLength(6);
      const [part, pair, ...rest] = cells;
      const [fg, bg] = findAll(pair, (n) => n.name === "code").map((n) => textOf(n));
      const minimum = Number(textOf(rest.at(-1)).replace(",", ".").replace(":1", ""));
      expect([3, 4.5], textOf(part) + ": the minimum is 3 or 4.5").toContain(minimum);
      MODES.forEach((mode, m) => {
        const ratio = contrast(mode, fg.replace(/^--luz-/, ""), bg.replace(/^--luz-/, ""));
        expect(textOf(rest[m]), textOf(part) + " in " + mode).toBe(decimal(formatRatio(ratio)));
        expect(ratio + 1e-9, textOf(part) + " in " + mode + " keeps its minimum").toBeGreaterThanOrEqual(minimum);
      });
    }
  });

  it("says how to ask for each mode in code, and goes on to the components, to the color modes and to Oslo", () => {
    const codes = findAll(tree, (n) => n.name === "code").map((n) => textOf(n));
    for (const mode of MODES) expect(codes, mode).toContain('data-theme="' + mode + '"');
    const links = queryAll(tree, "a").map((a) => a.attrs.get("href"));
    expect(links).toContain("/docs/components/");
    expect(links).toContain("/docs/tokens/modes/");
    expect(links).toContain(ROUTE);
  });
});

describe("the index of the themes, in English and in Spanish", () => {
  it.each([
    ["English", site.byRoute.get(INDEX)?.body ?? ""],
    ["Spanish", spanish("themes/index.html").body],
  ])("%s links Vejer, Oslo, the components and the page to make your own theme", (_, body) => {
    const links = queryAll(parse(body, "themes/index.html"), "a").map((a) => a.attrs.get("href"));
    expect(links).toContain(VEJER);
    expect(links).toContain(ROUTE);
    expect(links).toContain("/docs/components/");
    expect(links).toContain("/docs/tokens/modes/");
    expect(links.some((h) => h.startsWith("/docs/tokens/themes/"))).toBe(true);
  });

  it("lists Vejer and Oslo in the gallery of the area, from the English page and its front matter", () => {
    expect(site.byRoute.get(INDEX)?.meta.generate).toBe("gallery");
    expect(rendered.get(INDEX) ?? "").toContain('href="' + VEJER + '"');
    expect(rendered.get(INDEX) ?? "").toContain('href="' + ROUTE + '"');
  });
});

describe("the Spanish pages", () => {
  for (const path of ["themes/index.html", "themes/vejer.html", "themes/oslo.html"]) {
    it(path + ": is there, says it is pending review, and keeps the ids of the English page", () => {
      const { meta, body } = spanish(path);
      expect(meta).toMatch(/^title:/m);
      expect(meta).toMatch(/^source: [0-9a-f]{12}$/m);
      expect(meta).toMatch(/^reviewed: false$/m);
      const english = readHtml(existsSync(join(repo, "apps/docs/pages/" + path)) ? read("apps/docs/pages/" + path).replace(/^<!--[\s\S]*?-->/, "") : "", path);
      const translation = readHtml(body, path);
      expect([...translation.ids.keys()].sort()).toEqual([...english.ids.keys()].sort());
    });
  }
});
