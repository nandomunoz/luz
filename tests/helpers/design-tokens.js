/**
 * The facts the Design tab of a component or pattern page states about
 * tokens, computed from the sources so the pages cannot drift from them
 * (a11y.md HUB-8: every ratio and value shown is computed by script, never
 * typed by hand):
 *   - resolveColor(mode, token): a semantic colour in light, dark or
 *     high-contrast, from packages/tokens (semantic.css over tokens.json);
 *   - contrast(mode, fg, bg): the WCAG 2.x ratio, translucent layers
 *     composited over the page as in check-contrast.js;
 *   - tokensUsedBy(page, { only }): the --luz-* tokens the component's own CSS reads (`only`: a RegExp, or any object with test(selector), just the rules
 *     whose selector matches it: the controls of one family of a page of controls);
 *   - themeScope(theme, tone, mode), resolveThemeColor and themeContrast: the same for a theme the tokens package
 *     ships (oslo), in one tone and one mode, read from packages/tokens/src/themes/<theme>.css as the browser reads it;
 *   - familyOf(token): the token page that documents it.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { knownTokens } from "./known-tokens.js";
import { formatRatio as format, over, parseColor as parse, ratio } from "../../packages/tokens/lib/contrast.js";

const repo = fileURLToPath(new URL("../../", import.meta.url));
const read = (path) => readFileSync(`${repo}${path}`, "utf-8");

export const MODES = ["light", "dark", "high-contrast"];

/* ---- Colour values per mode ---------------------------------------------- */

const primitives = {};
for (const [family, steps] of Object.entries(JSON.parse(read("packages/tokens/tokens.json")).color)) {
  for (const [step, { value }] of Object.entries(steps)) primitives[`--luz-${family}-${step}`] = value;
}

const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
/** Innermost "selector { body }" blocks (the selector of a rule inside @media is its own). */
const rules = (css) => [...strip(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ selector: selector.trim(), body }));

const declared = {};
for (const { selector, body } of rules(read("packages/tokens/src/semantic.css"))) {
  for (const s of selector.split(",").map((x) => x.trim())) {
    const mode = s === ":root" ? "light" : s.match(/^\[data-theme="([\w-]+)"\]$/)?.[1];
    if (!MODES.includes(mode)) continue;
    for (const [, name, value] of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) (declared[mode] ??= {})[name] = value.trim();
  }
}
const scope = Object.fromEntries(MODES.map((m) => [m, { ...declared.light, ...declared[m] }]));

/** The literal value of a colour token in a mode (#rrggbb, rgba(…)). */
export function resolveColor(mode, token) {
  const name = token.startsWith("--") ? token : `--luz-${token}`;
  const raw = scope[mode][name] ?? primitives[name];
  if (raw === undefined) throw new Error(`${mode}: ${name} is not a colour token`);
  const ref = raw.match(/^var\((--[\w-]+)\)$/)?.[1];
  return ref ? resolveColor(mode, ref) : raw;
}

/** The token a semantic colour points at in a mode (a primitive, or null for a literal). */
export function aliasOf(mode, token) {
  const name = token.startsWith("--") ? token : `--luz-${token}`;
  const ref = (scope[mode][name] ?? "").match(/^var\((--[\w-]+)\)$/)?.[1];
  if (!ref) return null;
  return ref in primitives ? ref : aliasOf(mode, ref) ?? ref;
}

/** Every semantic colour token, in source order. */
export const colorTokens = () => Object.keys(declared.light);

/** A background written "a > b" (token a over token b), opaque, over the page. */
function surface(mode, spec) {
  let result = parse(resolveColor(mode, "surface-page"));
  for (const layer of spec.split(">").map((s) => parse(resolveColor(mode, s.trim()))).reverse()) result = over(layer, result);
  return result;
}

/** The contrast ratio of a foreground token on a background spec, in a mode. */
export function contrast(mode, fg, bg) {
  const back = surface(mode, bg);
  return ratio(over(parse(resolveColor(mode, fg)), back), back);
}

/** A ratio as the pages print it: rounded down to one decimal, so a printed "4.5" always passes 4.5. */
export const formatRatio = format;

/* ---- A theme of the tokens package, in a tone and a mode ------------------- */

/**
 * The themes the tokens package ships (packages/tokens/src/themes/<name>.css), read as the browser reads them: the
 * blocks of a theme are `[data-theme="oslo"]` (its default mode, and its first tone), `[data-theme="oslo"][data-mode=…]`,
 * and the same with `[data-tone="…"]` for a tone that layers over the first one. A selector of a block matches a page
 * with a theme, a tone and a mode when each attribute it names is the page's; the higher specificity wins, then the
 * later block. What the theme leaves out takes the value of semantic.css's light block, because a page with
 * `data-theme="oslo"` matches none of the `[data-theme="dark"]` blocks. The no-JavaScript selectors (`:is(:root…:has(…))`)
 * are not read here: their tests read them as text and in a browser.
 */
const themeSources = new Map();
function themeBlocks(theme) {
  if (themeSources.has(theme)) return themeSources.get(theme);
  const path = `packages/tokens/src/themes/${theme}.css`;
  const out = [];
  let order = 0;
  // A theme that does not exist has no block: the test that asks for it fails on that, not on a missing file
  for (const { selector, body } of existsSync(`${repo}${path}`) ? rules(read(path)) : []) {
    const props = Object.fromEntries([...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
    for (const one of selector.split(/,(?![^([]*[)\]])/).map((x) => x.trim())) {
      const m = one.match(/^\[data-theme="([\w-]+)"\](?:\[data-tone="([\w-]+)"\])?(?:\[data-mode="([\w-]+)"\])?$/);
      if (!m || m[1] !== theme) continue;
      out.push({ tone: m[2] ?? null, mode: m[3] ?? null, specificity: 1 + (m[2] ? 1 : 0) + (m[3] ? 1 : 0), order: order++, props });
    }
  }
  themeSources.set(theme, out);
  return out;
}

/** The tones a shipped theme names, its default first ("azul"), as the order of its blocks gives them. */
export const themeTones = (theme) => ["azul", ...new Set(themeBlocks(theme).map((b) => b.tone).filter((tone) => tone && tone !== "azul"))];

/**
 * Every custom property of a shipped theme on a page with that theme, tone (null: no data-tone) and mode
 * (null: no data-mode), over the tokens of the light mode.
 */
export function themeScope(theme, tone, mode) {
  const matching = themeBlocks(theme)
    .filter((b) => (b.tone === null || b.tone === tone) && (b.mode === null || b.mode === mode))
    .sort((a, b) => a.specificity - b.specificity || a.order - b.order);
  return Object.assign({}, scope.light, ...matching.map((b) => b.props));
}

/** The names the theme's own blocks set on a page with that tone and mode: a token it leaves to Vejer is not in it, even when it would resolve. */
export function themeDeclared(theme, tone, mode) {
  return new Set(themeBlocks(theme).filter((b) => (b.tone === null || b.tone === tone) && (b.mode === null || b.mode === mode)).flatMap((b) => Object.keys(b.props)));
}

/** Every name a colour token has in the primitives and in the theme, for a resolver (`createResolver`) of packages/tokens/lib/contrast.js. */
export const themeValues = (theme, tone, mode) => ({ ...primitives, ...themeScope(theme, tone, mode) });

/** The literal value of a colour token of a shipped theme in a tone and a mode (#rrggbb, rgba(…)). */
export function resolveThemeColor(theme, tone, mode, token) {
  const values = themeScope(theme, tone, mode);
  const name = token.startsWith("--") ? token : `--luz-${token}`;
  const raw = values[name] ?? primitives[name];
  if (raw === undefined) throw new Error(`${theme}/${tone}/${mode}: ${name} is not a colour token`);
  const ref = raw.match(/^var\((--[\w-]+)\)$/)?.[1];
  return ref ? resolveThemeColor(theme, tone, mode, ref) : raw;
}

/** The contrast ratio of a foreground token on a background spec ("a > b": a over b, over the page), in a theme, a tone and a mode. */
export function themeContrast(theme, tone, mode, fg, bg) {
  const colour = (token) => parse(resolveThemeColor(theme, tone, mode, token));
  let back = colour("surface-page");
  for (const layer of bg.split(">").map((s) => colour(s.trim())).reverse()) back = over(layer, back);
  return ratio(over(colour(fg), back), back);
}

/* ---- The tokens a component reads ---------------------------------------- */

/**
 * The classes whose look is a rule of elements/*.css, shared with the bare element: `:where(select, .luz-select)` is one
 * rule, in elements/forms.css, and it is the component's as much as the element's. The page of the component documents
 * the tokens of that rule too, so they are read with the component's own file. A rule for the bare element alone is not
 * the component's: a details has no box until `.luz-accordion` adds it, so the accordion page lists what the accordion
 * reads. Keyed by the stylesheet the page documents.
 */
const SHARED_WITH_ELEMENTS = {
  "components/form.css": ["luz-input", "luz-fieldset", "luz-legend"],
  "components/select.css": ["luz-select"],
  "components/table.css": ["luz-table"],
  "components/modal.css": ["luz-modal"],
  "components/code.css": ["luz-code-block"],
};

/** The rules of elements/*.css that name one of these classes, as CSS text. */
function sharedWithElements(files) {
  const classes = files.flatMap((f) => SHARED_WITH_ELEMENTS[f] ?? []);
  if (!classes.length) return "";
  const named = new RegExp(`\\.(?:${classes.join("|")})(?![\\w-])`);
  const dir = "packages/core/src/elements";
  return readdirSync(`${repo}${dir}`)
    .filter((f) => f.endsWith(".css") && f !== "index.css")
    .flatMap((f) => rules(read(`${dir}/${f}`)))
    .filter(({ selector }) => named.test(selector))
    .map(({ selector, body }) => `${selector} {${body}}`)
    .join("\n");
}

/** The CSS of a page and, for a pattern of catalog, the classes that are its own. */
function sourceOf(page) {
  if (page.meta.area === "components") {
    const files = page.meta.files.split(";").map((f) => f.trim());
    const own = files.map((f) => read(`packages/core/src/${f}`)).join("\n");
    // The component's own name (components/card.css: card), for the knobs it reads with a fallback (--luz-card-ratio)
    const names = files.map((f) => f.match(/^components\/([\w-]+)\.css$/)?.[1]).filter(Boolean);
    return { css: `${own}\n${sharedWithElements(files)}`, classes: null, tags: [], componentNames: names };
  }
  if (page.meta.module === "search.js") return { css: read("packages/catalog/src/components/search.css"), classes: null, tags: [] };
  const entries = page.meta.files.split(",").map((f) => f.trim());
  const classes = entries.filter((f) => f.startsWith(".")).map((f) => f.slice(1));
  // A CSS-only tag (<luz-announcement>) is styled by :where(luz-announcement …) selectors, not by a class
  const tags = entries.map((f) => f.match(/^<(luz-[\w-]+)>$/)?.[1]).filter(Boolean);
  // A pattern of catalog is a stylesheet named for its block, `files: components/<block>.css` (F8: the kind of site is in
  // the page's `fits-kinds`, no longer in the file's name): the page documents every rule of its files (`whole`). A
  // rule of the page's block in another file of catalog is the page's too (the stat's value is set in section.css), so
  // the others are read, and kept by block (the file's name, and the page's: `.luz-toc` is in article.css).
  // The navbar, the sidebar, the terminal and the timeline have their own page shape: `files: components/<name>.css`, a
  // stylesheet of catalog read whole, whatever classes it sets (the old core pages did the same)
  const layout = page.meta.files.split(";").map((f) => f.trim()).filter((f) => /^components\/(navbar|sidebar|terminal|timeline)\.css$/.test(f));
  if (layout.length) return { css: layout.map((f) => read(`packages/catalog/src/${f}`)).join("\n"), classes: null, tags: [] };
  const sheets = entries.filter((f) => /^components\/[\w-]+\.css$/.test(f));
  if (sheets.length) {
    const dir = "packages/catalog/src/components";
    const others = readdirSync(`${repo}${dir}`).filter((f) => f.endsWith(".css") && !f.startsWith("_") && !sheets.includes(`components/${f}`)).sort();
    const blocks = new Set([...sheets.map((f) => `luz-${f.slice("components/".length, -".css".length)}`), `luz-${page.route.split("/").filter(Boolean).at(-1)}`]);
    return {
      whole: sheets.map((f) => read(`packages/catalog/src/${f}`)).join("\n"),
      css: others.map((f) => read(`${dir}/${f}`)).join("\n"),
      classes: [...blocks],
      tags: [],
    };
  }
  // The shell patterns, and the patterns with a file of their own (the language switcher, the submenu, the announcement, the FAQ and the cookie consent)
  // (renamed in F8: banner.css to announcement.css, consent.css to cookie-consent.css; theme-time.css is the time of day, 2026-10-29; embed.css is the embed; chart.css is the chart; showcase.css is the showcase; marquee.css is the marquee; whichever exist)
  const files = ["_components.css", "lang-switcher.css", "lang-switch.css", "submenu.css", "banners.css", "announcement.css", "faq.css", "cookie-consent.css", "theme-time.css", "embed.css", "chart.css", "showcase.css", "marquee.css"]
    .filter((f) => existsSync(`${repo}packages/catalog/src/components/${f}`))
    .map((f) => read(`packages/catalog/src/components/${f}`));
  return { css: files.join("\n"), classes, tags };
}

/**
 * The --luz-* tokens the component's CSS reads with var(), minus the ones it declares itself. `only` narrows it to the
 * rules whose selector matches (the family notes of a page of controls).
 */
export function tokensUsedBy(page, { only } = {}) {
  const { css, whole = "", classes, tags = [], componentNames = [] } = sourceOf(page);
  const byClass = classes?.length ? `\\.(?:${classes.join("|")})(?:(?:--|__)[\\w-]+)?(?![\\w-])` : null;
  // The tag as a type selector: not after a dot, a dash or a word character (.luz-announcement__x, [data-luz-announcement])
  const byTag = tags.length ? `(?<![\\w.-])(?:${tags.join("|")})(?![\\w-])` : null;
  const own = classes && new RegExp([byClass, byTag].filter(Boolean).join("|"));
  // The properties a component sets for its own parts: --luz-<name>-*, from <luz-name> and .luz-name
  const names = [...tags, ...classes ?? []].map((n) => n.replace(/^luz-/, "").replace(/^\.?/, ""));
  const ownProperty = names.length ? new RegExp(`^--luz-(?:${names.join("|")})-`) : null;
  // ...unless the tokens package declares it: <luz-chart> reads --luz-chart-1 to -6, -track and -grid, which are tokens (a colour of the
  // mode), and sets --luz-chart-color and reads --luz-chart-ratio for itself, which are not
  const declared = knownTokens();
  const used = new Set();
  const local = new Set();
  // A property of a core component's own, --luz-<name>-* read only with a fallback (var(--luz-card-ratio, 16 / 9)): a knob
  // the consumer may set, not a design token. A token is read bare.
  const knobName = componentNames.length ? new RegExp(`^--luz-(?:${componentNames.join("|")})-`) : null;
  const bare = new Set();
  const wholeRules = new Set(rules(whole));
  for (const rule of [...wholeRules, ...rules(css)]) {
    const { selector, body } = rule;
    // Only the rules of some selectors (the controls of a family on a page of controls, `parts: controls`)
    if (only && !only.test(selector)) continue;
    if (!wholeRules.has(rule) && own && !own.test(selector)) continue;
    for (const [, name] of body.matchAll(/(--luz-[\w-]+)\s*:/g)) local.add(name);
    for (const [, name, after] of body.matchAll(/var\(\s*(--luz-[\w-]+)\s*([,)])/g)) {
      used.add(name);
      if (after === ")") bare.add(name);
    }
  }
  // --luz-catalog-*, the knobs of a pattern a consumer sets (--luz-glow-*, --luz-title-accent, --luz-toc-top,
  // --luz-page-rail-*, --luz-example-w: the old --luz-<kind>-* of F8's table 4) and the docs layout's own (--luz-docs-measure,
  // --luz-docs-nav-w) are properties a pattern sets for its own parts, not design tokens
  // A hook a core file sets for another to read (--luz-scheme: elements/forms.css sets it by colour mode, the form and select
  // components read it as color-scheme: var(--luz-scheme, light)): read only with a fallback and declared by no file of the
  // tokens package, so it is a switch between two files of core, not a design token. Nothing in packages/tokens defines it,
  // so no token page can document it; a token is declared there, or read bare.
  const hook = (t) => !declared.has(t) && !bare.has(t);
  const patternProperty = /^--luz-(?:catalog-|docs-|glow-|title-accent$|toc-|page-rail-|example-w$)/;
  // --luz-consent-h is the height of the cookie banner, which the <luz-cookie-consent> script sets on :root for the parts of
  // other patterns that must leave room for it (the docs rail): a property a script publishes, not a design token
  // with a page of its own, so it belongs to no token family
  const publishedByScript = new Set(["--luz-consent-h"]);
  return [...used].filter((t) => !local.has(t) && !patternProperty.test(t) && !(ownProperty?.test(t) && !declared.has(t)) && !(knobName?.test(t) && !bare.has(t)) && !publishedByScript.has(t) && !hook(t)).sort();
}

/* ---- Token families and their pages --------------------------------------- */

const FAMILIES = [
  ["Color", "/docs/tokens/color/", (t) => colorTokens().includes(t)],
  ["Spacing and sizing", "/docs/tokens/spacing/", (t) => /^--luz-(space|control)-/.test(t)],
  ["Typography", "/docs/tokens/typography/", (t) => /^--luz-(font-|type-(base|ratio)$|text-(xs|sm|base|md|lg|xl|2xl|3xl|4xl|control|body)$|leading-|weight-)/.test(t)],
  ["Radius", "/docs/tokens/radius/", (t) => t.startsWith("--luz-radius-")],
  ["Shadows", "/docs/tokens/shadows/", (t) => t.startsWith("--luz-shadow-")],
  ["Icons", "/docs/tokens/icons/", (t) => t.startsWith("--luz-icon-")],
  ["Motion", "/docs/tokens/motion/", (t) => /^--luz-(duration|easing)-/.test(t)],
  ["Layers", "/docs/tokens/layers/", (t) => t.startsWith("--luz-z-")],
  ["Layout and breakpoints", "/docs/tokens/layout/", (t) => /^--luz-(mq-|content-max|sidebar-width|scrollbar-size|bar-h)/.test(t)],
];

/** The family of a token: [label, route] of the token page that documents it. */
export function familyOf(token) {
  const family = FAMILIES.find(([, , test]) => test(token));
  if (!family) throw new Error(`${token} belongs to no token page`);
  return family.slice(0, 2);
}

export const FAMILY_ORDER = FAMILIES.map(([label]) => label);

/* ---- Evaluating a length --------------------------------------------------- */

const LENGTH_TOKEN = /\s*(--[\w-]+|\d*\.?\d+(?:rem|px)?|[a-z]+\(|[()+\-*/,])/gy;

/**
 * A CSS length expression, in px: numbers, `rem` and `px`, `var()` (looked up
 * in `scope`, a map of `--name` to expression, with its fallback), `calc()`
 * with `+ - * /`, `max()`, `min()` and `round(value, step)` (nearest, a tie
 * goes up, like CSS). `rem` is `rootPx` (16 unless the reader changed it).
 * It is the one evaluator the token pages and the scale tests share.
 */
export function evalLength(expr, scope = {}, rootPx = 16) {
  const seen = [];
  const evaluate = (source) => {
    const tokens = [];
    LENGTH_TOKEN.lastIndex = 0;
    const text = String(source).trim();
    while (LENGTH_TOKEN.lastIndex < text.length) {
      const m = LENGTH_TOKEN.exec(text);
      if (!m) throw new Error(`evalLength: cannot read "${text}" at ${LENGTH_TOKEN.lastIndex}`);
      tokens.push(m[1]);
    }
    let i = 0;
    const peek = () => tokens[i];
    const take = (want) => {
      if (want !== undefined && tokens[i] !== want) throw new Error(`evalLength: expected "${want}" in "${text}"`);
      return tokens[i++];
    };
    const list = () => {
      const out = [sum()];
      while (peek() === ",") { take(); out.push(sum()); }
      return out;
    };
    const call = (name) => {
      if (name === "var(") {
        const prop = take();
        let fallback;
        if (peek() === ",") { take(); fallback = sum(); }
        take(")");
        if (prop in scope) {
          if (seen.includes(prop)) throw new Error(`evalLength: ${prop} refers to itself`);
          seen.push(prop);
          const value = evaluate(scope[prop]);
          seen.pop();
          return value;
        }
        if (fallback === undefined) throw new Error(`evalLength: ${prop} is not defined`);
        return fallback;
      }
      const args = list();
      take(")");
      if (name === "calc(") return args[0];
      if (name === "max(") return Math.max(...args);
      if (name === "min(") return Math.min(...args);
      if (name === "round(") {
        const [value, step] = args;
        return Math.floor(value / step + 0.5 + 1e-9) * step;
      }
      throw new Error(`evalLength: ${name.slice(0, -1)}() is not supported`);
    };
    const factor = () => {
      const t = take();
      if (t === "-") return -factor();
      if (t === "(") { const v = sum(); take(")"); return v; }
      if (/^[a-z]+\($/.test(t)) return call(t);
      const n = /^(\d*\.?\d+)(rem|px)?$/.exec(t ?? "");
      if (!n) throw new Error(`evalLength: unexpected "${t}" in "${text}"`);
      return Number(n[1]) * (n[2] === "rem" ? rootPx : 1);
    };
    const term = () => {
      let v = factor();
      while (peek() === "*" || peek() === "/") v = take() === "*" ? v * factor() : v / factor();
      return v;
    };
    const sum = () => {
      let v = term();
      while (peek() === "+" || peek() === "-") v = take() === "+" ? v + term() : v - term();
      return v;
    };
    const result = sum();
    if (i !== tokens.length) throw new Error(`evalLength: unexpected "${tokens[i]}" in "${text}"`);
    return result;
  };
  return evaluate(expr);
}
