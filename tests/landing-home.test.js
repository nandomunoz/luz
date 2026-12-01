/**
 * The files of the new home (F5 of .claude/plans/luz-home-docs-identity.md,
 * section 3.6): what apps/landing/landing.js and landing.css may and may not
 * hold. The page itself is tests/landing.spec.js; the numbers in its copy are
 * tests/landing-numbers.test.js; the catalogs are tests/landing-i18n.test.js.
 *
 *  - landing.js has no mode logic: <luz-theme-mode> is the only writer of the colour
 *    mode and of the light (F2); the page asks it to preview, and listens to it.
 *  - landing.css is the home's own and tokens only: no literal colour, no
 *    primitive colour token, and none of the rules the head of a section,
 *    the landing patterns of catalog (section.css, stat.css), already have.
 *  - the template links the stylesheets of the packages it builds on, and
 *    writes the sections of the map in order.
 */
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(repo, path), "utf-8");
/** Source without its comments, so a comment may talk about what the code must not do. */
const code = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

describe("apps/landing/landing.js: no mode logic", () => {
  const js = code(read("apps/landing/landing.js"));

  it("does not write the colour mode or the light, read the system's preferences, or keep a choice", () => {
    for (const forbidden of [
      /data-theme/,
      /data-light/,
      /data-mode\b(?!-preview)/,
      /data-moment/,
      /dataset\.(theme|light|moment)\b/,
      /localStorage|sessionStorage/,
      // reduced motion is not a colour preference: the tabs that turn by themselves ask for it
      /matchMedia\(\s*["'`](?!\(prefers-reduced-motion)|prefers-color-scheme|prefers-contrast/,
      /\.mode\s*=[^=]/,
    ]) {
      expect(js, String(forbidden)).not.toMatch(forbidden);
    }
  });

  it("has no switch of the modes section in the address: no ?modes=, ?cuts= or ?svh= anywhere in the home's or the header's sources", () => {
    expect(js).not.toMatch(/(?:modes|cuts|svh)=/);
    for (const file of ["apps/landing/landing.js", "apps/landing/landing.css", "apps/landing/index.html", "apps/site/header.js", "apps/site/header.css"]) {
      expect(read(file), file).not.toMatch(/[?&](?:modes|cuts|svh)=/);
    }
  });

  it("names the colour mode only as the element <luz-theme-mode>, whose choice it sets, and listens to luz-theme-mode:change", () => {
    // The page never writes the mode: a box sets the choice of the footer's element, and <luz-theme-mode> applies and remembers it
    const bare = [...js.matchAll(/\bluz-theme\b(?!-)/g)].map((m) => js.slice(Math.max(0, m.index - 24), m.index + 14));
    expect(bare, "luz-theme alone is core's storage key: this script never names it").toEqual([]);
    const names = [...js.matchAll(/\bluz-theme-mode\b(?![:_-])/g)].map((m) => js.slice(Math.max(0, m.index - 24), m.index + 14));
    expect(names.length).toBeGreaterThan(0);
    for (const around of names) expect(around, "luz-theme-mode is the element, never a key or a radio's name").toMatch(/querySelector\(["']luz-theme-mode/);
    // Setting the choice, not clicking the radio: the radio of the mode in use is already checked, and a click on it changes nothing
    expect(js).toMatch(/\.choice\s*=[^=]/);
    expect(js).not.toMatch(/\.click\(\)/);
    expect(js).not.toMatch(/input\[name=/);
    expect(js).toContain("luz-theme-mode:change");
    expect(js, "the old element and event are gone").not.toMatch(/luz-color-mode/);
  });

  it("has no HTML sink", () => {
    expect(js).not.toMatch(/\binnerHTML\b|\bouterHTML\b|insertAdjacentHTML|document\.write|\beval\(|new Function/);
  });
});

describe("apps/landing/landing.css: the home's own, on tokens", () => {
  const css = code(read("apps/landing/landing.css"));
  const families = Object.keys(JSON.parse(read("packages/tokens/tokens.json")).color);

  it("has no literal colour", () => {
    // A mask reads the alpha of its stops, never the colour: those declarations are not colours on the page
    const painted = css.replace(/mask(?:-image)?\s*:[^;]*;/g, "");
    expect(painted).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(painted).not.toMatch(/(?<![\w-])(?:rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch)\(/);
  });

  it("reads no primitive colour token: only the semantic ones", () => {
    for (const family of families) expect(css, family).not.toMatch(new RegExp(`--luz-${family}-\\d`));
  });

  it("does not redo the head of a section or the stat: they are catalog's (section.css, stat.css)", () => {
    for (const selector of [".landing-h2", ".landing-lead", ".landing-points", ".landing-point__title", ".luz-section__title", ".luz-section__eyebrow", ".luz-section__lead", ".luz-stat__value"]) {
      expect(css, selector).not.toContain(selector);
    }
  });

  it("only moves the hero's type to fit the first screen: its voice (family, weight, colour) is the pattern's, its size follows the window and its leading is the home's", () => {
    // The hero has no lead (owner, 2026-11-27): the title, the wordmark above it and two buttons
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ selector: selector.trim(), body }));
    expect(css, "no lead in the hero").not.toMatch(/\.luz-hero__lead\b/);
    const ofHero = rules.filter((rule) => /\.luz-hero__title\b/.test(rule.selector));
    expect(ofHero.length).toBeGreaterThan(0);
    for (const rule of ofHero) {
      expect(rule.body, rule.selector).not.toMatch(/(?<![\w-])(?:font-family|font-weight|font-style|letter-spacing|color|text-transform)\s*:/);
      // The size is in rem and vw (clamp), never px, so the reader's text size still scales it (WCAG 1.4.4)
      for (const [, value] of rule.body.matchAll(/(?<![\w-])font-size\s*:\s*([^;]+)/g)) expect(value, rule.selector).toMatch(/^clamp\([\d.]+rem, [\d.]+rem \+ [\d.]+vw, [\d.]+rem\)$|^var\(--luz-text-/);
    }
  });

  it("does not size the links of the footer's columns: the pattern gives them their block size (24 px)", () => {
    // Every rule whose selector names a footer column, and what it declares
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ selector: selector.trim(), body }));
    // (the title of a group of the site map is the home's own: it is as tall as a link's row, a token, so the titles read across)
    const ofColumn = rules.filter((rule) => rule.selector.includes(".luz-site-footer__col") && !rule.selector.includes("__col-title"));
    expect(ofColumn.length, "the file still styles the current language in the column").toBeGreaterThan(0);
    for (const rule of ofColumn) {
      expect(rule.body, rule.selector).not.toMatch(/(?<![\w-])(?:min-|max-)?(?:block-size|height)\s*:/);
    }
  });

  it("types no absolute font size: a step of the scale, or a multiple of the size around (em)", () => {
    expect(css).not.toMatch(/font-size:\s*[\d.]+(?:px|rem|pt|cm|mm|in|pc)\b/);
    expect(css).not.toMatch(/font-size:\s*[\d.]+\s*;/);
  });
});

describe("apps/landing/index.html: the template of the home", () => {
  const html = read("apps/landing/index.html");

  it("links the file of catalog of each landing pattern it uses before the home's own stylesheet, and keeps the light's (F5b: there is no landing.css)", () => {
    const at = (needle) => html.indexOf(needle);
    expect(at("/packages/landing/"), "the package landing is gone").toBe(-1);
    // Every class of the landing patterns (F8 names: hero, section, stat, glow, main, site-header, site-footer) the template and the partials it includes use is in a file the page links, and the file comes first
    const partials = ["header", "site-links", "sky-filter", "footer"].map((name) => read(`apps/site/_partials/${name}.html`)).join("\n");
    const used = new Set([...(html + partials).matchAll(/\bluz-(?:hero|section|stat|glow|main|site-header|site-footer)(?:__|--)?[a-z0-9_-]*/g)].map((m) => m[0]));
    const classes = JSON.parse(read("packages/catalog/dist/classes.json")).classes;
    const files = new Set([...used].map((name) => classes.find((c) => c.name === name)?.files[0]).filter(Boolean));
    expect(used.size, "the home uses landing patterns").toBeGreaterThan(5);
    for (const name of used) expect(classes.find((c) => c.name === name), `${name} is a class of catalog`).toBeTruthy();
    expect(files.size).toBeGreaterThanOrEqual(3);
    for (const file of files) {
      expect(at(`/packages/catalog/dist/${file}"`), `${file} is linked`).toBeGreaterThan(-1);
      expect(at(`/packages/catalog/dist/${file}"`), `${file} comes before the home's own`).toBeLessThan(at("/apps/landing/landing.css"));
    }
    // The globe and its light left the home on 2026-11-26: nothing of apps/landing/light/ is linked
    expect(html).not.toContain("/apps/landing/light/");
  });

  it("writes the sections of the home in order: the hero first, Who we are, the four levels (the AI one first), the FAQ and the Built with LUZ band", () => {
    const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
    const ids = [...main.matchAll(/<section\b[^>]*\sid="([^"]+)"/g)].map((m) => m[1]);
    expect(ids).toEqual(["hero", "who", "ai", "tokens", "core", "catalog", "faq", "users"]);
    expect(main.match(/<h1\b/g)).toHaveLength(1);
    expect(html, "no link to a section that went").not.toMatch(/href="#(?:fit|type|start|why|native|modes)"/);
  });

  it("the why, native and modes sections went (owner, 2026-11-23): nothing is left of them", () => {
    expect(html).not.toMatch(/<section\b[^>]*\sid="(?:why|native|modes|fit)"/);
    expect(html).not.toMatch(/landing-(?:why|fit|modes)\b|\{\{(?:weights|checks|packages)\}\}|\{\{t:(?:why|native|modes|fit)\./);
  });

  it("the first screen holds the hero alone, the tunnel of thirteen frames behind its copy, and its first action goes to the page of the skill", () => {
    const first = html.slice(html.indexOf('class="landing-first"'), html.indexOf("</main>"));
    expect(first.indexOf('class="landing-first"')).toBe(0);
    const heroAt = first.search(/<section\b[^>]*\sid="hero"/);
    const insideAt = first.search(/<section\b[^>]*\sid="who"/);
    expect(heroAt).toBeGreaterThan(-1);
    const heroEnd = first.indexOf("</section>", heroAt);
    const closes = first.indexOf("</div>", heroEnd);
    expect(closes, "the wrapper closes after the hero and before Who we are").toBeLessThan(insideAt);
    expect(first.slice(heroEnd + 10, closes).trim(), "nothing else in the first screen").toBe("");
    const hero = first.slice(heroAt, heroEnd);
    expect(hero).toMatch(/<section\b[^>]*class="[^"]*\blanding-tunnel\b/);
    // The drawing comes first, hidden from assistive technology; the copy after it
    const back = hero.match(/<div class="landing-tunnel__back" aria-hidden="true">([\s\S]*?)<div class="luz-hero__copy">/)?.[1];
    expect(back, "the tunnel, before the copy").toBeTruthy();
    expect(back.match(/<div class="landing-tunnel__frame">/g)).toHaveLength(13);
    // Each frame is the logo's triangle, drawn in place (the stylesheet sets its stroke, non-scaling, on the polygon)
    expect(back.match(/<svg viewBox="0 0 100 87"><polygon points="50,1 1,86 99,86"\/><\/svg>/g)).toHaveLength(13);
    // No inline style: the place of each frame is the stylesheet's (:nth-child)
    expect(back).not.toMatch(/\sstyle=/);
    // The wordmark above the title is the partial's SVG (aria-hidden), with the name for assistive technology beside it
    const title = hero.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? "";
    expect(title, "the wordmark partial, then LUZ for screen readers, then the title").toMatch(/<!-- luz:include luz-wordmark -->\s*<span class="u-sr-only">LUZ<\/span>[\s\S]*\{\{html:hero\.title\}\}/);
    expect(hero, "no lead paragraph").not.toMatch(/luz-hero__lead|hero\.lead/);
    // Two actions: the AI one first, then the docs
    const actions = [...hero.matchAll(/<a class="([^"]*)" href="([^"]*)"/g)].map((m) => [m[1].includes("luz-btn--primary") ? "primary" : "outline", m[2]]);
    expect(actions).toEqual([["primary", "{{home}}ai/"], ["outline", "/docs/"]]);
    expect(html).not.toContain("hero.start}}");
    expect(html, "no globe, no light").not.toMatch(/home-light|landing-light|id="light"/);
  });

  it("the type section went with its quote and its scale: nothing is left of it", () => {
    expect(html).not.toMatch(/<section\b[^>]*\sid="type"/);
    expect(html).not.toContain("type.scale");
    expect(html).not.toMatch(/landing-type__(scale|aa)/);
  });

  it("types no number, no version and no colour in the copy: the counts are {n:…} in the catalogs, the version is the build's", () => {
    expect(html).not.toMatch(/data-count/);
    expect(html).not.toMatch(/style="[^"]*(#[0-9a-fA-F]{3,8}|rgb\(|hsl\()/);
  });

});
