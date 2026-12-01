/**
 * LUZ site — the languages of the home page. Development tooling only.
 *
 * The home page (apps/landing/index.html) is one template; its text lives in
 * one flat catalog per language, apps/landing/i18n/<code>.json, and the
 * languages in the registry apps/landing/i18n/locales.json:
 *
 *   [{ "code": "en", "name": "English", "dir": "ltr", "route": "/" }, …]
 *
 * The first language is the default: its route is "/", its catalog is the
 * reference every other catalog must match key for key, and it is the one
 * the documentation pages (English only) render the shared partials with.
 * Every other language is served at "/<code>/".
 *
 * In the templates (the landing, layouts and partials):
 *   {{t:key}}     the text of `key`, HTML-escaped
 *   {{html:key}}  the text of `key` as trusted, build-time HTML: only
 *                 <a href>, <code>, <span>, <strong> and <em>, with the
 *                 attributes class, href, lang and data-count (INLINE_HTML)
 *
 * In a catalog value, `{n:<name>}` is a count the build writes from the
 * packages (siteNumbers, NUMBER_NAMES), so a number in the copy is never
 * typed: "{n:components} components". Any other `{…}` is left as written
 * (the scripts fill `{n}`, `{mode}`…). An unknown name fails with file:line.
 *
 * Mistakes fail the build with file:line: a key used but missing (site.js,
 * expand), a key missing from a catalog or not in the default one, and a
 * key no template uses (unusedKeys).
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { HtmlError, tags } from "./html.js";

/** A catalog key: lowercase words joined by "." or "-" ("hero.title"). */
export const KEY = /^[a-z0-9]+(?:[.-][a-z0-9]+)*$/;
/** A language tag of the registry: "es", "ar", "pt-br". */
const CODE = /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/;

/** What {{html:key}} may contain: inline elements and these attributes only. */
export const INLINE_HTML = {
  tags: new Set(["a", "code", "span", "strong", "em"]),
  attrs: new Set(["class", "href", "lang", "data-count"]),
};

/** The counts a catalog value may say as `{n:<name>}`, in this order. */
export const NUMBER_NAMES = ["components", "objects", "primitives", "semantic", "elements", "cssonly", "withjs"];

/**
 * How many distinct HTML tags the stylesheets of `dir` (packages/core/src/elements) style with no
 * class: the type selectors of their rules, once comments, attribute selectors, pseudo-classes and
 * the arguments of :lang(), :dir() and :nth-*() are set aside. The structure tags have no rule, so
 * they are not counted; `body` and `html`, which carry the page's type and colour, are.
 */
export function countBareElements(dir) {
  const tags = new Set();
  for (const file of readdirSync(dir).filter((name) => name.endsWith(".css") && name !== "index.css" && !name.startsWith("_"))) {
    const css = readFileSync(join(dir, file), "utf-8").replace(/\/\*[\s\S]*?\*\//g, "");
    let text = "";
    for (const char of css) {
      if (char === "{") {
        // Only the text before a "{" is a selector (or an at-rule's prelude)
        const selector = text.trim();
        if (selector && !selector.startsWith("@")) {
          const bare = selector.replace(/\[[^\]]*\]/g, "").replace(/:(?:lang|dir|nth-[a-z-]+)\([^)]*\)/g, "");
          for (const match of bare.matchAll(/(?<![\w.#:-])([a-z][a-z0-9]*)(?![\w-])/g)) tags.add(match[1]);
        }
        text = "";
      } else if (char === "}") {
        text = "";
      } else if (char === ";") {
        text = "";
      } else {
        text += char;
      }
    }
  }
  return tags.size;
}

/**
 * The counts of NUMBER_NAMES, read from the packages of `repoRoot`:
 *   components  the stylesheets of packages/core/src/components (not index.css, not a `_` file)
 *   objects     the distinct `.o-*` blocks of packages/core/src/objects/_objects.css
 *   primitives  the colour steps of packages/tokens/tokens.json
 *   semantic    the tokens of the light block of packages/tokens/src/semantic.css
 *   elements    the HTML tags with a style and no class: the distinct type selectors of packages/core/src/elements
 *   withjs      the stylesheets of the docs pages of components that name a script (`module:`)
 *   cssonly     the components that name none: no script to load
 */
export function siteNumbers(repoRoot) {
  const read = (path) => readFileSync(join(repoRoot, path), "utf-8");
  const components = readdirSync(join(repoRoot, "packages/core/src/components")).filter(
    (file) => file.endsWith(".css") && file !== "index.css" && !file.startsWith("_"),
  ).length;
  const objects = new Set([...read("packages/core/src/objects/_objects.css").matchAll(/^\s*\.(o-[a-z]+)\b/gm)].map((m) => m[1])).size;
  const primitives = Object.values(JSON.parse(read("packages/tokens/tokens.json")).color).reduce((total, steps) => total + Object.keys(steps).length, 0);
  const css = read("packages/tokens/src/semantic.css");
  const light = css.slice(css.indexOf('[data-theme="light"] {'), css.indexOf('[data-theme="dark"],'));
  const semantic = [...light.matchAll(/^\s*(--luz-[\w-]+):/gm)].length;
  // A component page names its stylesheet in `files:` and its script, if it has one, in `module:`
  const pages = join(repoRoot, "apps/docs/pages/components");
  const scripted = new Set();
  for (const file of readdirSync(pages).filter((name) => name.endsWith(".html"))) {
    const head = readFileSync(join(pages, file), "utf-8").split("-->")[0];
    if (!/^module:/m.test(head)) continue;
    for (const m of head.matchAll(/components\/([a-z0-9-]+)\.css/g)) scripted.add(m[1]);
  }
  const withjs = scripted.size;
  const elements = countBareElements(join(repoRoot, "packages/core/src/elements"));
  return { components, objects, primitives, semantic, elements, cssonly: components - withjs, withjs };
}

/**
 * `text` with every `{n:<name>}` replaced by its count. `numbers` is the
 * object of siteNumbers(), or a function that returns it (read only when the
 * text has a count). An unknown or empty name throws, at `where` ("file:line").
 */
export function expandNumbers(text, numbers, where) {
  const names = [...text.matchAll(/\{n:([^{}]*)\}/g)].map((m) => m[1]);
  if (!names.length) return text;
  for (const name of names) {
    if (!NUMBER_NAMES.includes(name)) throw new Error(`${where}: "{n:${name}}" is not a count the build knows (${NUMBER_NAMES.join(", ")})`);
  }
  const values = typeof numbers === "function" ? numbers() : numbers;
  return text.replace(/\{n:([^{}]*)\}/g, (_, name) => String(values[name]));
}

/** Line of `"key":` in a JSON source, for messages (1 when not found). */
export function lineOfKey(source, key) {
  const at = source.indexOf(`${JSON.stringify(key)}:`);
  return at === -1 ? 1 : source.slice(0, at).split("\n").length;
}

/**
 * Parse a catalog file and check every key and value: `source` is the text of
 * `file`. Returns the flat object. Throws "file:line: …" on a key that is not
 * lowercase words joined by "." or "-" and on a value that is not a non-empty
 * string. Shared by the home page's catalogs and the docs' (docs-i18n.js).
 */
export function checkCatalog(source, file) {
  let strings;
  try {
    strings = JSON.parse(source);
  } catch (error) {
    throw new Error(`${file}: ${error.message}`);
  }
  if (!strings || typeof strings !== "object" || Array.isArray(strings)) throw new Error(`${file}: a flat object of "key": "text"`);
  for (const [key, value] of Object.entries(strings)) {
    const at = `${file}:${lineOfKey(source, key)}`;
    if (!KEY.test(key)) throw new Error(`${at}: "${key}" is not a valid key (lowercase words joined by "." or "-")`);
    if (typeof value !== "string" || !value.trim()) throw new Error(`${at}: "${key}" is not a non-empty string`);
  }
  return strings;
}

/**
 * Check the registry and the catalogs. `read(abs)` returns a file's text
 * (readInside in site.js). Returns { dir, locales: [{ code, name, dir,
 * route, file, strings, source }], byCode: Map, default } or null when there
 * is no registry (a site without a translated home page).
 */
export function loadLocales(i18nDir, repoRoot, read) {
  const registryAbs = join(i18nDir, "locales.json");
  if (!existsSync(registryAbs)) return null;
  const rel = (p) => relative(repoRoot, p).split(sep).join("/");
  const registryFile = rel(registryAbs);
  let list;
  try {
    list = JSON.parse(read(registryAbs));
  } catch (error) {
    throw new Error(`${registryFile}: ${error.message}`);
  }
  if (!Array.isArray(list) || !list.length) throw new Error(`${registryFile}: a list of { code, name, dir, route }, the default language first`);

  const locales = [];
  const byCode = new Map();
  // The counts of {n:<name>}, read from the packages the first time a value has one
  let counts = null;
  const numbers = () => (counts ??= siteNumbers(repoRoot));
  list.forEach((entry, i) => {
    const where = `${registryFile}: language ${i + 1}`;
    const { code, name, dir, route } = entry ?? {};
    if (Object.keys(entry ?? {}).sort().join() !== "code,dir,name,route") throw new Error(`${where}: has exactly code, name, dir and route`);
    if (typeof code !== "string" || !CODE.test(code)) throw new Error(`${where}: code "${code}" is not a lowercase language tag`);
    if (byCode.has(code)) throw new Error(`${where}: "${code}" is listed twice`);
    if (typeof name !== "string" || !name.trim()) throw new Error(`${where}: name is the language's name in that language`);
    if (dir !== "ltr" && dir !== "rtl") throw new Error(`${where}: dir is "ltr" or "rtl"`);
    const expected = i === 0 ? "/" : `/${code}/`;
    if (route !== expected) throw new Error(`${where}: route is "${expected}"`);

    const catalogAbs = join(i18nDir, `${code}.json`);
    const file = rel(catalogAbs);
    if (!existsSync(catalogAbs)) throw new Error(`${file}: missing (the catalog of "${code}" in ${registryFile})`);
    const source = read(catalogAbs);
    const strings = checkCatalog(source, file);
    const locale = { code, name, dir, route, file, strings, source, numbers };
    locales.push(locale);
    byCode.set(code, locale);
  });

  // Every catalog has the default one's keys, and no other
  const [reference, ...others] = locales;
  for (const locale of others) {
    for (const key of Object.keys(reference.strings)) {
      if (!Object.hasOwn(locale.strings, key)) {
        throw new Error(`${locale.file}: missing "${key}" (${reference.file}:${lineOfKey(reference.source, key)})`);
      }
    }
    for (const key of Object.keys(locale.strings)) {
      if (!Object.hasOwn(reference.strings, key)) {
        throw new Error(`${locale.file}:${lineOfKey(locale.source, key)}: "${key}" is not in ${reference.file}`);
      }
    }
  }
  return { dir: i18nDir, locales, byCode, default: reference };
}

/**
 * The text of `key` in a locale, for a use at `where` ("file:line").
 * `used` (a Set) records the key, for unusedKeys().
 */
export function lookup(locale, key, where, used) {
  if (!KEY.test(key)) throw new Error(`${where}: "${key}" is not a valid catalog key`);
  if (!Object.hasOwn(locale.strings, key)) throw new Error(`${where}: "${key}" is not in ${locale.file}${locale.alsoIn ? ` or ${locale.alsoIn}` : ""}`);
  used?.add(key);
  return expandNumbers(locale.strings[key], locale.numbers ?? {}, `${locale.file}:${lineOfKey(locale.source ?? "", key)}`);
}

/** Refuse anything in an {{html:key}} value but the inline elements of INLINE_HTML. */
export function assertInlineHtml(html, file) {
  for (const tag of tags(html, file)) {
    if (tag.type === "end" && INLINE_HTML.tags.has(tag.name)) continue;
    if (tag.type !== "start" || !INLINE_HTML.tags.has(tag.name)) {
      throw new HtmlError(file, 1, `only ${[...INLINE_HTML.tags].map((t) => `<${t}>`).join(", ")} are allowed in a catalog's HTML`);
    }
    for (const [name, value] of tag.attrs) {
      if (!INLINE_HTML.attrs.has(name)) throw new HtmlError(file, 1, `${name}="${value}" is not allowed in a catalog's HTML`);
      // A browser reads "\\" as "/" in a URL: "/\\evil.example" would be another host
      if (name === "href" && (value.includes("\\") || !/^(\/(?!\/)|#|https:\/\/)/.test(value))) {
        throw new HtmlError(file, 1, `href="${value}" in a catalog's HTML is a root-absolute, #fragment or https: URL`);
      }
    }
  }
  return html;
}

/** Keys of the default catalog that no template used: ["file:line: …"]. */
export function unusedKeys(i18n, used) {
  const reference = i18n.default;
  return Object.keys(reference.strings)
    .filter((key) => !used.has(key))
    .map((key) => `${reference.file}:${lineOfKey(reference.source, key)}: "${key}" is used by no template`);
}

const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** An https URL of a site's root, ending in "/": "https://<user>.github.io/<repo>/". */
export const SITE_URL = /^https:\/\/[a-z0-9.-]+(\/[A-Za-z0-9._-]+)*\/$/;

/**
 * For the <head> of each home page: <link rel="canonical"> to itself, a
 * <link rel="alternate"> for every language, and x-default to the default
 * one. With `siteUrl` (the published site's root, SITE_URL in
 * vite.config.js: the pages build) the URLs are absolute, as search
 * engines ask; without it (dev) they are root-absolute.
 */
export function renderAlternates(i18n, current = i18n.default, siteUrl = "") {
  if (siteUrl && !SITE_URL.test(siteUrl)) throw new Error(`siteUrl must be an https URL ending in "/", got ${siteUrl}`);
  const url = (route) => esc(siteUrl ? siteUrl + route.slice(1) : route);
  return [
    `<link rel="canonical" href="${url(current.route)}">`,
    ...i18n.locales.map((l) => `<link rel="alternate" hreflang="${esc(l.code)}" href="${url(l.route)}">`),
    `<link rel="alternate" hreflang="x-default" href="${url(i18n.default.route)}">`,
  ].join("\n  ");
}

/** The globe of the language switch's button (decorative). */
const GLOBE =
  '<svg class="luz-lang-switch__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.3 2.4 3.5 5.2 3.5 8.5s-1.2 6.1-3.5 8.5c-2.3-2.4-3.5-5.2-3.5-8.5s1.2-6.1 3.5-8.5Z"/></svg>';

/** ` dir="ltr"` on the name of a left-to-right language among the links of a right-to-left page: its letters keep their order. */
const isolate = (current, l) => (current.dir === "rtl" && l.dir === "ltr" ? ' dir="ltr"' : "");

/**
 * The language switch of @luz-ds/catalog for the page in `current`
 * (<luz-lang-switch>, a CSS-only tag: no script defines it): a
 * button that opens a native popover with one link per language, each name
 * in its own language (lang, hreflang), the current one marked
 * aria-current="page". No script. `label` is "Language" in the page's
 * language: the button shows the current language's name, and its
 * accessible name is "<label>: <name>", so it says what the button is and
 * still contains the visible text (WCAG 2.5.3). Below 360px the name is
 * clipped and the globe shows alone; the name stays in the accessible one.
 */
export function renderSwitcher(i18n, current, label, { locales = i18n.locales, hrefOf = (l) => l.route, hreflangOf = (l) => l.code } = {}) {
  const items = locales.map((l) => {
    const mark = l.code === current.code ? ' aria-current="page"' : "";
    const hreflang = hreflangOf(l);
    return `      <li><a class="luz-lang-switch__link" href="${esc(hrefOf(l))}"${hreflang ? ` hreflang="${esc(hreflang)}"` : ""} lang="${esc(l.code)}"${isolate(current, l)}${mark}>${esc(l.name)}</a></li>`;
  });
  return [
    "<luz-lang-switch>",
    `  <button class="luz-lang-switch__button" type="button" popovertarget="luz-lang-menu">${GLOBE}<span class="u-sr-only">${esc(label)}: </span><span class="luz-lang-switch__name">${esc(current.name)}</span></button>`,
    '  <nav class="luz-lang-switch__menu" id="luz-lang-menu" popover aria-labelledby="luz-lang-title">',
    `    <p class="luz-lang-switch__title" id="luz-lang-title">${esc(label)}</p>`,
    '    <ul class="luz-lang-switch__list">',
    ...items,
    "    </ul>",
    "  </nav>",
    "</luz-lang-switch>",
  ].join("\n");
}

/**
 * The languages as a list of links, for the footer of the home page
 * ({{langlinks}}): each name in its own language (lang, hreflang), the
 * current one marked aria-current="page". The same links as the switcher.
 */
export function renderLangLinks(i18n, current, { locales = i18n.locales, hrefOf = (l) => l.route, hreflangOf = (l) => l.code } = {}) {
  const items = locales.map((l) => {
    const mark = l.code === current.code ? ' aria-current="page"' : "";
    const hreflang = hreflangOf(l);
    return `  <li><a href="${esc(hrefOf(l))}"${hreflang ? ` hreflang="${esc(hreflang)}"` : ""} lang="${esc(l.code)}"${isolate(current, l)}${mark}>${esc(l.name)}</a></li>`;
  });
  return ["<ul>", ...items, "</ul>"].join("\n");
}

/**
 * The <head> links of a docs page: its canonical URL and, when `alternates`
 * (a list of [hreflang, route]) has members, a <link rel="alternate"> for each.
 * Absolute from `siteUrl` in the pages build, root-absolute without it.
 */
export function renderPageLinks(canonical, alternates, siteUrl = "") {
  if (siteUrl && !SITE_URL.test(siteUrl)) throw new Error(`siteUrl must be an https URL ending in "/", got ${siteUrl}`);
  const url = (route) => esc(siteUrl ? siteUrl + route.slice(1) : route);
  return [
    `<link rel="canonical" href="${url(canonical)}">`,
    ...alternates.map(([hreflang, route]) => `<link rel="alternate" hreflang="${esc(hreflang)}" href="${url(route)}">`),
  ].join("\n  ");
}

/**
 * On a page that is not in the default language: every link to the
 * (English-only) documentation says so with hreflang, unless it has one.
 */
export function markDocsLinks(html, docsRoute, lang) {
  return html.replace(/<a\b([^>]*?)\shref="([^"]*)"([^>]*)>/g, (whole, before, href, after) =>
    href.startsWith(docsRoute) && !/\shreflang=/.test(before + after) ? `<a${before} href="${href}" hreflang="${lang}"${after}>` : whole,
  );
}

/**
 * The home page of a language that has docs (apps/docs/i18n/<code>/): its
 * links to /docs/ go to /<code>/docs/, the docs in its language (no
 * hreflang), and so does the search index of its dialog.
 */
export function localizeDocsLinks(html, code) {
  return html
    .replace(/<a\b([^>]*?)\shref="\/docs\/([^"]*)"/g, (whole, before, rest) => `<a${before} href="/${code}/docs/${rest}"`)
    .replaceAll('data-luz-search-src="/docs/search-index.json"', `data-luz-search-src="/${code}/docs/search-index.json"`);
}
