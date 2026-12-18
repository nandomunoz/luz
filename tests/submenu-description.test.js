/**
 * <luz-submenu>: a link may carry a description under its title (<a><strong>Title</strong> <span>One line</span></a>). What a browser
 * in a test cannot tell is read here as text: the rules of components/submenu.css (selected by structure, each whole selector in
 * :where(), no class, no !important, no literal colour) and the Submenu page in English and Spanish, whose Design tab says what the
 * description reads (its tokens, its contrast in each mode, a Do and a Don't). The pixels are in tests/site-submenu.spec.js.
 */
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { site } from "./helpers/docs-site.js";
import { MODES, contrast, familyOf, formatRatio, tokensUsedBy } from "./helpers/design-tokens.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (path) => readFileSync(`${root}${path}`, "utf-8");
const squash = (s) => s.replace(/\s+/g, " ").trim();

const css = read("packages/catalog/src/components/submenu.css").replace(/\/\*[\s\S]*?\*\//g, "");

/** Every selector of the sheet with the declarations of its rule, at any depth of @media; the selector keeps its :where(). */
function rules(text) {
  return [...text.matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap(([, list, body]) => {
    const declarations = Object.fromEntries(body.split(";").map((d) => d.split(/:(.*)/s)).filter((p) => p[1] !== undefined).map(([k, v]) => [k.trim(), squash(v)]));
    return list.split(/,(?![^(]*\))/).map((selector) => [squash(selector), declarations]);
  });
}
/** The declarations of every rule that has this selector, merged. */
const declared = (selector, within = css) => Object.assign({}, ...rules(within).filter(([s]) => s === selector).map(([, d]) => d));

const HAS = ":where(luz-submenu > details > ul a:has(> strong + :is(span, small)))";
const TITLE = ":where(luz-submenu > details > ul a > strong)";
const NOTE = ":where(luz-submenu > details > ul a > strong + :is(span, small))";

/** The body of the @media block that opens with `prelude`. */
function mediaBlock(text, prelude) {
  const at = text.indexOf(prelude);
  if (at === -1) return "";
  let depth = 0;
  for (let i = text.indexOf("{", at); i < text.length; i++) {
    if (text[i] === "{") depth++;
    else if (text[i] === "}" && --depth === 0) return text.slice(text.indexOf("{", at) + 1, i);
  }
  return "";
}

describe("submenu.css: the description of a link", () => {
  it("a link that has a title and a description is a column", () => {
    expect(declared(HAS)["flex-direction"]).toBe("column");
  });

  it("the title and the description each sit at the start of the link, which centres what it holds", () => {
    expect(declared(TITLE)["align-self"]).toBe("flex-start");
    expect(declared(NOTE)["align-self"]).toBe("flex-start");
  });

  it("the description is a step smaller and in the secondary colour, by tokens", () => {
    expect(declared(NOTE)["font-size"]).toBe("var(--luz-text-sm)");
    expect(declared(NOTE).color).toBe("var(--luz-text-secondary)");
  });

  it("every selector that names the title or the description is inside :where(), and no rule names the tag as a class", () => {
    const named = rules(css).map(([s]) => s).filter((s) => /strong/.test(s));
    expect(named.length).toBeGreaterThanOrEqual(2);
    for (const selector of named) expect(selector, selector).toMatch(/^:where\(.*\)$/);
    expect(css).not.toMatch(/\.luz-submenu/);
  });

  it("from 769px the link of the box fills its width, so the hover surface runs from edge to edge", () => {
    const media = mediaBlock(css, "@media (min-width: 769px)");
    expect(media, "the 769px block").not.toBe("");
    expect(declared(":where(luz-submenu > details > ul a)", media)["inline-size"]).toBe("100%");
  });

  it("uses no !important and no literal colour: the colours are the tokens", () => {
    expect(css).not.toMatch(/!important/);
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(css).not.toMatch(/\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i);
  });
});

/*
 * The Submenu page. The generic tests of the Design tab (tests/docs-design.test.js) recompute every ratio and every token list of
 * every page, and pair every Do with a Don't; they cannot know that this page must now speak of the description, so it is said here.
 */
const page = site.byRoute.get("/docs/catalog/submenu/");
const es = read("apps/docs/i18n/es/pages/catalog/submenu.html");
const section = (body, id) => body.split(`<h3 id="${id}">`)[1].split(/<h3 |<p class="docs-view__xref">/)[0];
const text = (html) => html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const ids = (html) => [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]).sort();

describe("the Submenu page, in English", () => {
  it("shows the description in its example (a group with and a group without) and in the markup to copy", () => {
    expect(page, "the page").toBeDefined();
    const example = page.body.split('<h2 id="known-issues">')[0];
    expect(example).toMatch(/<a [^>]*>\s*<strong>[^<]+<\/strong>\s*<span>[^<]+<\/span>\s*<\/a>/);
    expect(example, "a group of plain links stays").toMatch(/<a class="luz-navbar__link" href="[^"]+">[A-Z][\w ]+<\/a>/);
    expect(section(page.body, "markup")).toMatch(/&lt;strong&gt;[^&]+&lt;\/strong&gt;\s*&lt;span&gt;/);
  });

  it("Tokens it uses: --luz-text-sm is read by the CSS and listed under Typography, and the count is the computed one", () => {
    const used = tokensUsedBy(page);
    expect(used).toContain("--luz-text-sm");
    const html = section(page.body, "tokens");
    expect(html).toContain(`The ${used.length} tokens`);
    const typography = html.match(/<dt><a href="\/docs\/tokens\/typography\/">[^<]+<\/a><\/dt><dd>([\s\S]*?)<\/dd>/)?.[1] ?? "";
    expect(typography).toContain("<code>--luz-text-sm</code>");
    expect(familyOf("--luz-text-sm")[1]).toBe("/docs/tokens/typography/");
  });

  it("Contrast and focus: three rows for the description (in the box, hovered, in the menu), each ratio the one the tokens give", () => {
    const html = section(page.body, "contrast");
    const rows = [...html.matchAll(/<tr><td data-label="Part">[\s\S]*?<\/tr>/g)].map(([row]) => [...row.matchAll(/<td data-label="[^"]+"><div>([\s\S]*?)<\/div><\/td>/g)].map((m) => m[1]));
    const described = rows.filter(([part]) => /^Description/.test(part));
    expect(described.length).toBeGreaterThanOrEqual(3);
    const backgrounds = new Set();
    for (const [part, pair, ...rest] of described) {
      const [fg, ...bg] = [...pair.matchAll(/<code>--luz-([\w-]+)<\/code>/g)].map((m) => m[1]);
      expect(fg, part).toBe("text-secondary");
      backgrounds.add(bg.join(" > "));
      MODES.forEach((mode, i) => expect(rest[i], `${part} in ${mode}`).toBe(formatRatio(contrast(mode, fg, bg.join(" > ")))));
    }
    expect([...backgrounds].sort()).toEqual(["surface", "surface-hover", "surface-page"]);
  });

  it("Contrast and focus: says that the underline of the current link runs under both lines", () => {
    expect(text(section(page.body, "contrast"))).toMatch(/underline[^.]*both lines/);
  });

  it("Do and don't: a second pair, whose Do and Don't are links with a description", () => {
    const html = section(page.body, "do-dont");
    const verdicts = [...html.matchAll(/<strong class="luz-do-dont__verdict">([^<]+)<\/strong>/g)].map((m) => m[1]);
    expect(verdicts).toEqual(["Do", "Don't", "Do", "Don't"]);
    const figures = html.split("<figure ").slice(1);
    expect(figures.filter((f) => /<strong>[^<]+<\/strong>\s*<span>/.test(f))).toHaveLength(2);
  });

  it("Without JavaScript: the name of a link with a description is its title and its description, read together", () => {
    expect(text(section(page.body, "keyboard"))).toMatch(/title and the description, read together/);
  });
});

describe("the Submenu page, in Spanish", () => {
  it("has the same ids as the English page: the structure cannot drift", () => {
    expect(existsSync(`${root}apps/docs/i18n/es/pages/catalog/submenu.html`)).toBe(true);
    const body = page.body.replace(/^[\s\S]*?-->/, "");
    expect(ids(es.replace(/^[\s\S]*?-->/, ""))).toEqual(ids(body));
  });

  it("has the example, the second Do and Don't and the tokens of the English page", () => {
    expect(es).toMatch(/<a [^>]*>\s*<strong>[^<]+<\/strong>\s*<span>[^<]+<\/span>\s*<\/a>/);
    const verdicts = [...section(es, "do-dont").matchAll(/<strong class="luz-do-dont__verdict">([^<]+)<\/strong>/g)].map((m) => m[1]);
    expect(verdicts).toHaveLength(4);
    expect(section(es, "tokens")).toContain("<code>--luz-text-sm</code>");
    const rows = [...section(es, "contrast").matchAll(/<tr><td data-label="[^"]+"><div>[\s\S]*?<\/tr>/g)];
    const english = [...section(page.body, "contrast").matchAll(/<tr><td data-label="Part">[\s\S]*?<\/tr>/g)];
    expect(rows).toHaveLength(english.length);
  });
});
