/**
 * LUZ — token contrast (PRINCIPLES.md §1, red lines 5 and 7).
 * Resolves the semantic tokens of the three base modes (light, dark,
 * high-contrast), of every custom theme in packages/core/src/themes and of
 * every theme the tokens package ships (packages/tokens/src/themes: oslo, in
 * each of its tones) and of the small theme template of core, in its default mode and in each data-mode, to their real values and measures the pairs the components
 * draw: text on its surfaces at 4.5:1, focus ring and borders at 3:1 (icons use
 * the text tokens, so they meet 4.5:1).
 * The six series of a chart (--luz-chart-1 to -6) must also tell each other
 * apart: OKLab distance of 0.08 or more for everyone, and 0.05 or more for a
 * person with protanopia or deuteranopia.
 * Translucent tokens are composited over the surface below, as in the page.
 * WCAG 2.x relative luminance.
 *
 * The browser checks (axe, tests/red-lines.spec.js) measure what the demos
 * render; this one covers every pair a consumer can build from the tokens.
 *
 * Usage: node scripts/check-contrast.js
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { CHART, colorDistance, createResolver, measure, pairsFor, parseColor } from "../packages/tokens/lib/contrast.js";
import { parseRules, schemeFor, targetsOf, valuesFor } from "../packages/tokens/lib/theme.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(resolve(root, path), "utf-8");

const BASE = ["light", "dark", "high-contrast"];

/* The pairs and the maths are in packages/tokens/lib/contrast.js, shared with
   the consumer's `luz-tokens check-contrast` and the docs pages. */

/* ---- Token values ------------------------------------------------------- */

const tokens = JSON.parse(read("packages/tokens/tokens.json"));
const primitives = {};
for (const [family, steps] of Object.entries(tokens.color)) {
  for (const [step, { value }] of Object.entries(steps)) primitives[`--luz-${family}-${step}`] = value;
}

/** Every "selector { --custom: value; }" block of a stylesheet. */
function blocks(css) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@font-face\s*\{[^}]*\}/g, "");
  return [...clean.matchAll(/([^{}]+)\{([^}]*)\}/g)].map(([, selector, body]) => ({
    selectors: selector.split(",").map((x) => x.trim()),
    props: Object.fromEntries([...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()])),
  }));
}

// Base color modes: data-theme="light" (also :root), "dark", "high-contrast"
const base = {};
for (const { selectors, props } of blocks(read("packages/tokens/src/semantic.css"))) {
  for (const selector of selectors) {
    const name = selector.match(/^\[data-theme="([\w-]+)"\]$/)?.[1];
    if (BASE.includes(name)) base[name] = { ...base[name], ...props };
  }
}

// Custom themes (packages/core/src/themes): the theme block sets its default
// mode; each [data-mode] block layers on top of it. Anything a theme does not
// define falls back to the :root (light) value, as in the browser.
const themes = {};
for (const name of BASE) themes[name] = { ...base.light, ...base[name] };
const MODES = ["light", "dark", "high-contrast"];
const themesDir = resolve(root, "packages/core/src/themes");
for (const file of (existsSync(themesDir) ? readdirSync(themesDir) : []).filter((f) => /^(luz-theme-.+|_template)\.css$/.test(f))) {
  const custom = {};
  for (const { selectors, props } of blocks(read(`packages/core/src/themes/${file}`))) {
    for (const selector of selectors) {
      const m = selector.match(/^\[data-theme="([\w-]+)"\](?:\[data-mode="([\w-]+)"\])?$/);
      if (!m) continue;
      const key = m[2] ?? "default";
      custom[m[1]] ??= {};
      custom[m[1]][key] = { ...custom[m[1]][key], ...props };
    }
  }
  for (const [name, modes] of Object.entries(custom)) {
    const missing = MODES.filter((mode) => !modes[mode]);
    if (!modes.default || missing.length) {
      console.error(`✗ ${file}: theme "${name}" needs a [data-theme] block and the modes ${MODES.join(", ")} (missing: ${["default", ...missing].filter((k) => !modes[k]).join(", ")})`);
      process.exit(1);
    }
    themes[name] = { ...base.light, ...modes.default };
    for (const mode of MODES) themes[`${name}/${mode}`] = { ...base.light, ...modes.default, ...modes[mode] };
  }
}
// The themes the tokens package ships (packages/tokens/src/themes): a theme may
// have tones ([data-tone]) and may leave a token to another of its blocks, so
// they are read with the cascade model of the consumer's `luz-tokens
// check-contrast` (lib/theme.js). A target is the theme in one tone and one
// mode; every semantic token must be set by the theme itself in each, or the
// page would take Vejer's value for it.
const shippedDir = resolve(root, "packages/tokens/src/themes");
const shippedFiles = existsSync(shippedDir) ? readdirSync(shippedDir).filter((f) => /^[a-z][\w-]*\.css$/.test(f)) : [];
// A shipped theme's high contrast is held to the pairs of the base one (7:1 text); a theme of core's folder is not, as before.
const SEMANTIC_COLOURS = Object.keys(base.light).filter((name) => !name.startsWith("--luz-shadow-"));
const themeProblems = [];
const shipped = new Set();
for (const file of shippedFiles) {
  const rules = parseRules(read(`packages/tokens/src/themes/${file}`));
  for (const target of targetsOf(rules).filter((t) => t.custom)) {
    const { values, ignored } = valuesFor(target, [{ file, rules }]);
    for (const i of ignored) themeProblems.push(`${file}:${i.line} ${i.selector} was not read: ${i.reason}`);
    for (const name of SEMANTIC_COLOURS) if (!(name in values)) themeProblems.push(`${target.name}: ${name} is not set by ${file}, so the page would take Vejer's value`);
    themes[target.name] = { ...base.light, ...values };
    shipped.add(target.name);
  }
}
// The small template (packages/core/src/themes/_template-small.css) writes both
// sides of a colour in one block and derives most of them: it is read over
// LUZ's tokens as the consumer's check reads it, and its high contrast is LUZ's.
const schemes = {};
const SMALL = "packages/core/src/themes/_template-small.css";
if (existsSync(resolve(root, SMALL))) {
  const sources = [{ file: "tokens", rules: parseRules(read("packages/tokens/src/semantic.css")) }, { file: SMALL, rules: parseRules(read(SMALL)) }];
  for (const target of targetsOf(sources[1].rules).filter((t) => t.custom)) {
    const { values, ignored } = valuesFor(target, sources);
    for (const i of ignored) themeProblems.push(`${SMALL}:${i.line} ${i.selector} was not read: ${i.reason}`);
    const name = `small template ${target.name}`;
    themes[name] = values;
    schemes[name] = schemeFor(target, values);
    shipped.add(name);
  }
}
// The four lights of the site (apps/site/theme-light.css): each
// :root[data-theme="<mode>"][data-moment="<light>"] block layers over its base
// mode, as in the browser. Afternoon and night are Vejer itself (no block).
const LIGHTS_FILE = "apps/site/theme-light.css";
if (existsSync(resolve(root, LIGHTS_FILE))) {
  const css = read(LIGHTS_FILE).replace(/@property\s+[\w-]+\s*\{[^}]*\}/g, "").replace(/@media[^{]*\{(?:[^{}]*\{[^}]*\})*[^{}]*\}/g, "");
  let found = 0;
  for (const { selectors, props } of blocks(css)) {
    for (const selector of selectors) {
      const m = selector.match(/^:root\[data-theme="(light|dark)"\]\[data-moment="([\w-]+)"\]$/);
      if (!m) continue;
      found += 1;
      const key = `light ${m[2]} (${m[1]})`;
      themes[key] = { ...themes[key], ...base.light, ...base[m[1]], ...props };
    }
  }
  if (!found) {
    console.error(`✗ ${LIGHTS_FILE}: no :root[data-theme][data-moment] block`);
    process.exit(1);
  }
}
const THEMES = Object.keys(themes);

/* ---- Run ------------------------------------------------------------------ */

const { debt } = JSON.parse(read("tests/fixtures/red-line-debt.json"));
const registered = (text) => debt.some((e) => e.check === "token-contrast" && text.includes(e.match));

/* How far apart the series of a chart must look: 0.08 in OKLab (four times the
   smallest difference seen side by side) and, simulating protanopia and
   deuteranopia, 0.05. Tritanopia is rare and is reported, never failing. */
const SERIES_APART = [[undefined, 0.08], ["protan", 0.05], ["deutan", 0.05]];

const failures = [...themeProblems];
const known = [];
const advisory = [];
let measured = 0;
for (const theme of THEMES) {
  const resolver = createResolver({ ...primitives, ...themes[theme] }, { scheme: schemes[theme] });
  const { results, unreadable } = measure(resolver, pairsFor(shipped.has(theme) && theme.endsWith("/high-contrast") ? "high-contrast" : theme));
  for (const u of unreadable) failures.push(`${theme}: ${u.foreground} on ${u.background} was not measured: ${u.reason}`);
  const series = CHART.map((name) => ({ name, colour: parseColor(resolver(`--luz-${name}`).value) }));
  for (const [i, a] of series.entries()) {
    for (const b of series.slice(i + 1)) {
      for (const [vision, minimum] of SERIES_APART) {
        measured += 1;
        const distance = colorDistance(a.colour, b.colour, vision);
        if (distance + 1e-9 < minimum) failures.push(`${theme}: --luz-${a.name} and --luz-${b.name} are ${distance.toFixed(3)} apart${vision ? ` (${vision}opia)` : ""} (need ${minimum})`);
      }
    }
  }
  for (const r of results) {
    measured += 1;
    if (r.ok) continue;
    if (r.advisory) {
      advisory.push(`${theme}: ${r.foreground} on ${r.background} is ${r.ratio.toFixed(2)}:1 (LUZ aims for ${r.minimum}:1)`);
      continue;
    }
    const line = `${theme}: ${r.foreground} on ${r.background} is ${r.ratio.toFixed(2)}:1 (needs ${r.minimum}:1)`;
    (registered(line) ? known : failures).push(line);
  }
}

for (const line of advisory) console.warn(`! ${line}`);
for (const line of known) console.warn(`! ${line} — registered in tests/fixtures/red-line-debt.json`);
if (failures.length) {
  console.error(failures.map((f) => `✗ ${f}`).join("\n"));
  process.exit(1);
}
console.log(`✓ contrast: ${measured} token pairs in ${THEMES.length} themes${known.length ? `, ${known.length} registered as debt` : ""}`);
