/**
 * LUZ — reading token overrides from CSS, for the contrast checker.
 *
 * Reads the --luz-* declarations of one or more stylesheets and answers what
 * each colour mode would have, with a small model of the cascade: later rules
 * win over earlier ones of the same specificity, and a more specific selector
 * wins over a later one. The model covers what a theme file really contains:
 *
 *   :root, html, :root[data-theme="dark"], [data-theme="dark"],
 *   [data-theme="brand"], [data-theme="brand"][data-mode="dark"],
 *   [data-theme="brand"][data-tone="name"][data-mode="dark"] (a theme with tones, as
 *   @luz-ds/tokens/themes/oslo.css: a block with no data-tone is the theme's own, or
 *   its default tone, and a block with one layers over it), :not() of those attributes,
 *   alone or inside :where() (the one block of themes/_template-small.css),
 *   @media (prefers-color-scheme: dark), @layer and @supports (taken as true).
 *
 * Anything else (a class, a combinator, :has(), another media query) is left
 * out and listed in `ignored`, so a rule that was not understood is visible.
 * Not modelled: the order of @layer blocks, and :is() selectors.
 * No dependency, no file access, no DOM.
 */

import { createResolver, splitList } from "./contrast.js";

export const BASE_MODES = ["light", "dark", "high-contrast"];

/** Replace comments by spaces of the same length, so line numbers stay true. */
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));

/**
 * The custom properties of a stylesheet (the --luz-* ones and any other they
 * may refer to) and its color-scheme, as flat rules, in source order:
 * { selectors, conditions, declarations: [{ name, value, line }], line }.
 * `conditions` are the preludes of the at-rules around the rule.
 */
export function parseRules(css) {
  const text = stripComments(css);
  const rules = [];
  let i = 0;
  let line = 1;

  /** Read up to the next top-level `{`, `;` or `}`; returns { prelude, end, line }. */
  function readPrelude() {
    let depth = 0;
    let quote = "";
    let start = i;
    let startLine = line;
    // Skip leading space for a true start line
    while (i < text.length && /\s/.test(text[i])) {
      if (text[i] === "\n") line++;
      i++;
    }
    start = i;
    startLine = line;
    for (; i < text.length; i++) {
      const c = text[i];
      if (c === "\n") line++;
      if (quote) {
        if (c === "\\") i++;
        else if (c === quote) quote = "";
        continue;
      }
      if (c === '"' || c === "'") quote = c;
      else if (c === "(" || c === "[") depth++;
      else if (c === ")" || c === "]") depth--;
      else if (depth <= 0 && (c === "{" || c === ";" || c === "}")) break;
    }
    return { prelude: text.slice(start, i).trim(), stop: text[i], line: startLine };
  }

  /** A block body: declarations and nested blocks, until the closing brace. */
  function readBlock(conditions, selectors, atLine) {
    const declarations = [];
    while (i < text.length) {
      const { prelude, stop, line: startLine } = readPrelude();
      if (stop === "{") {
        i++;
        if (prelude.startsWith("@")) {
          readBlockInto(prelude, conditions, selectors);
        } else {
          const inner = readBlock(conditions, splitList(prelude), startLine);
          void inner;
        }
      } else {
        // ";" or "}" or the end: a declaration, or an at-rule statement
        const colon = prelude.indexOf(":");
        if (prelude && !prelude.startsWith("@") && colon > 0) {
          const name = prelude.slice(0, colon).trim();
          if (name.startsWith("--") || name === "color-scheme") declarations.push({ name, value: prelude.slice(colon + 1).trim(), line: startLine });
        }
        if (stop === "}") {
          i++;
          break;
        }
        if (stop === ";") i++;
        else break;
      }
    }
    if (selectors && declarations.length) rules.push({ selectors, conditions, declarations, line: atLine });
    return declarations;
  }

  function readBlockInto(atPrelude, conditions, selectors) {
    // At-rule blocks hold rules (@media, @layer, @supports) or declarations
    // (@font-face, @page), which carry no --luz- token for us either way
    readBlock([...conditions, atPrelude], selectors ?? null, line);
  }

  readBlock([], null, 1);
  return rules;
}

/* ---- Selectors ------------------------------------------------------------ */

/** The no-JavaScript path of a theme: the page whose <luz-theme-mode> has that radio checked. */
const RADIO = /:has\((input)?\[name="luz-theme-mode"\]\[value="[\w-]+"\]:checked\)+$/;

/**
 * What a selector says about the html element: { theme, tone, mode, not, specificity }
 * (theme/tone/mode null when it says nothing; `not` the attributes it excludes), or null when it is not a plain
 * compound of html, :root and [data-theme]/[data-tone]/[data-mode] attributes.
 */
function readSelector(selector) {
  let rest = selector.trim().replace(/\s+/g, "");
  const not = [];
  let theme = null;
  let tone = null;
  let mode = null;
  let attrs = 0;
  let types = 0;
  if (/^html/i.test(rest)) {
    rest = rest.slice(4);
    types = 1;
  } else if (rest.startsWith("*")) rest = rest.slice(1);
  for (;;) {
    if (rest.startsWith(":root")) {
      rest = rest.slice(5);
      attrs++;
      continue;
    }
    const attr = rest.match(/^\[(data-theme|data-tone|data-mode)=(?:"([\w-]+)"|'([\w-]+)'|([\w-]+))\]/);
    if (attr) {
      const value = attr[2] ?? attr[3] ?? attr[4];
      if (attr[1] === "data-theme") theme = value;
      else if (attr[1] === "data-tone") tone = value;
      else mode = value;
      rest = rest.slice(attr[0].length);
      attrs++;
      continue;
    }
    const negation = rest.match(/^:(?:where\(:not\((.+)\)\)|not\((.+)\))$/);
    if (negation) {
      let weight = 0;
      for (const one of splitList(negation[1] ?? negation[2])) {
        const [, name, value] = one.match(/^\[(data-theme|data-tone|data-mode)(?:=["']?([\w-]+)["']?)?\]$/) ?? [];
        // A checked radio of <luz-theme-mode> is the page without JavaScript, where the attribute says nothing yet
        if (name) not.push({ name: name.slice(5), value: value ?? null });
        else if (!RADIO.test(one)) return null;
        weight = Math.max(weight, name ? 1 : 3);
      }
      if (negation[2]) attrs += weight;
      rest = "";
    }
    break;
  }
  if (rest !== "") return null;
  return { theme, tone, mode, not, specificity: attrs * 100 + types };
}

/** Whether a rule sets a --luz-* token: one that does not has nothing to say that was left out. */
const speaks = (rule) => rule.declarations.some((d) => d.name.startsWith("--luz-"));

/** The colour scheme a prefers-color-scheme condition asks for, or null. */
const schemeOf = (prelude) => prelude.match(/^@media\s*\(\s*prefers-color-scheme\s*:\s*(light|dark)\s*\)$/i)?.[1].toLowerCase() ?? null;

/** Whether a condition is one we take as true without evaluating. */
const transparent = (prelude) => /^@(layer|supports)\b/i.test(prelude);

/**
 * LUZ's own system blocks (semantic.css, written by the tokens build): the dark
 * and high-contrast values again under prefers-color-scheme and prefers-contrast,
 * for a page with no mode. They repeat the explicit blocks, which are read, so
 * they add nothing and are not an ignored rule.
 */
const systemMode = (rule) => rule.selectors.join(",").replace(/\s+/g, "").startsWith(":is(:root:not([data-mode],[data-theme],:has(");

/** LUZ's reduced-motion switch: durations only, so no colour depends on it. */
const motionSwitch = (condition, rule) =>
  /^@media\s*\(\s*prefers-reduced-motion\s*:/i.test(condition) &&
  rule.declarations.length > 0 &&
  rule.declarations.every(({ name }) => name.startsWith("--luz-duration-"));

/**
 * Targets a stylesheet speaks about: the three base modes, and every custom
 * theme named by a [data-theme] selector, as "name" (default mode) and
 * "name/light", "name/dark", "name/high-contrast". A theme with tones (a
 * [data-tone] selector) has the same targets again for each tone, as
 * "name/tone", "name/tone/light"…; the targets of "name" alone are the page
 * with no data-tone.
 */
export function targetsOf(rules) {
  const themes = new Map();
  for (const { selectors } of rules) {
    for (const s of selectors) {
      const read = readSelector(s);
      if (!read?.theme || BASE_MODES.includes(read.theme)) continue;
      if (!themes.has(read.theme)) themes.set(read.theme, new Set());
      if (read.tone) themes.get(read.theme).add(read.tone);
    }
  }
  const targets = BASE_MODES.map((name) => ({ name, theme: name, tone: null, mode: null, scheme: name === "high-contrast" ? null : name }));
  for (const theme of [...themes.keys()].sort()) {
    for (const tone of [null, ...[...themes.get(theme)].sort()]) {
      const prefix = tone ? `${theme}/${tone}` : theme;
      targets.push({ name: prefix, theme, tone, mode: null, scheme: "light", custom: true });
      for (const mode of BASE_MODES) targets.push({ name: `${prefix}/${mode}`, theme, tone, mode, scheme: mode === "high-contrast" ? null : mode, custom: true });
    }
  }
  return targets;
}

/**
 * The effective value of every --luz-* token in a target: later rules win,
 * a more specific selector wins over a later one.
 * `sources` is a list of { file, rules }, in load order (LUZ's tokens first).
 * Returns { values, origin, ignored }: name → raw value, name → { file, line }
 * of the declaration that won, and the selectors and conditions left out.
 */
export function valuesFor(target, sources) {
  const values = {};
  const origin = {};
  const rank = {};
  const ignored = [];
  let order = 0;
  for (const { file, rules } of sources) {
    for (const rule of rules) {
      order++;
      if (file === "tokens" && systemMode(rule)) continue;
      let scheme = "any";
      let skip = null;
      for (const condition of rule.conditions) {
        const wanted = schemeOf(condition);
        if (wanted) scheme = wanted;
        else if (!transparent(condition)) skip = condition;
      }
      if (skip) {
        if (!speaks(rule)) continue;
        if (motionSwitch(skip, rule)) continue;
        ignored.push({ file, line: rule.line, selector: rule.selectors.join(", "), reason: `${skip} is not evaluated` });
        continue;
      }
      if (scheme !== "any" && scheme !== target.scheme) continue;
      for (const selector of rule.selectors) {
        const read = readSelector(selector);
        if (!read) {
          // LUZ's own no-JS path (:root:has(...)) is not a consumer's rule, and the
          // brand template carries the same path for <luz-theme-mode>'s radios
          const radios = selector.startsWith(":is(:root[data-theme=") && RADIO.test(selector);
          if (file !== "tokens" && speaks(rule) && !radios) ignored.push({ file, line: rule.line, selector, reason: "only html, :root, [data-theme] and [data-mode] selectors are read" });
          continue;
        }
        const themeOk = read.theme === null || read.theme === target.theme;
        const toneOk = read.tone === null || read.tone === (target.tone ?? null);
        const modeOk = read.mode === null ? true : read.mode === target.mode;
        // A custom theme's own [data-theme] block is its default mode; a base
        // mode never matches a selector that asks for a data-mode
        const excluded = read.not.some(({ name, value }) => target[name] !== null && target[name] !== undefined && (value === null || value === target[name]));
        if (!themeOk || !toneOk || !modeOk || excluded) continue;
        for (const { name, value, line } of rule.declarations) {
          const key = read.specificity * 1e6 + order;
          if (rank[name] !== undefined && rank[name] > key) continue;
          rank[name] = key;
          values[name] = value;
          origin[name] = { file, line };
        }
      }
    }
  }
  return { values, origin, ignored };
}

/**
 * The side of light-dark() the page takes in a target: the color-scheme the
 * files set on the root (core sets --luz-scheme to dark in the dark mode), or
 * light when they set none, as in the browser.
 */
export function schemeFor(target, values) {
  const dark = (target.mode ?? target.theme) === "dark";
  let words = ["light"];
  try {
    words = createResolver({ ...(dark && { "--luz-scheme": "dark" }), ...values })("color-scheme").value.split(/\s+/);
  } catch {
    // no color-scheme, or one that refers to nothing
  }
  return words.includes("dark") && (!words.includes("light") || target.scheme === "dark") ? "dark" : "light";
}
