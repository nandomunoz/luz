/**
 * LUZ check: the project around the files of a run, so a run with no findings
 * says what it did not look at.
 *
 *   importsOfScript(text)   [{ url, line, css }] the LUZ stylesheets a module imports
 *                           (`css`: by the @import of a stylesheet or a <style>)
 *   survey(cwd, read)       { css, sources }: the CSS that was read and the CSS
 *                           that was not (`css` of the report), and every
 *                           file, read or not, that may load LUZ
 *   unusedSheets(...)       unused/stylesheet: a component stylesheet that is loaded
 *                           and that nothing in the project uses
 *
 * The survey is a walk of the working directory by walk.js, with its rules (no
 * link is followed, only a regular file is read) and lower limits. It leaves
 * out what a project generates or installs. It never makes a run fail: past a
 * limit the report says "at least", and unused/stylesheet is silent.
 */
import { styleBlocks } from "./html.js";
import { finding } from "./report.js";
import { LIMITS, collect } from "./walk.js";

const SHEET = /\.(?:css|s[ac]ss|less)$/i;
const WITH_STYLE = /\.(?:vue|astro|svelte)$/i;
const READ = ".scss .sass .less .vue .astro .svelte .js .mjs .jsx .ts .mts .tsx".split(" ");
// walk.js never enters node_modules; a dot folder is a tool's
const LEFT_OUT = ["dist", "build", "out", "coverage", "vendor", ".*"].map((name) => `**/${name}/**`);
const SURVEY = { ...LIMITS, totalBytes: LIMITS.totalBytes / 4, depth: 16 };
const IMPORT = /^[ \t]*(@?)import\s*(?:url)?(?:\(\s*)?["']([^"'\n]{0,80}@luz-ds\/[^"'\n]{1,80}(?:\.css|\/css|\/css\/min))["']/gm;
// A name a template or a script finishes: luz-${kind}, luz-{{ kind }}, "luz-" + kind
const COMPUTED = /(luz-[\w-]{0,60})(?:\$?\{|<[%?]|["'`]\s*\+)/g;
const SHOWN = 20;

const lines = (text) => (text === "" ? 0 : text.split("\n").length - (text.endsWith("\n") ? 1 : 0));
/** The files of a list that have CSS, the longest first: [{ path, lines }] of its stylesheets, or of the <style> of the others. */
const withCss = (files, isSheet) =>
  files
    .map((file) => ({ path: file.path, lines: isSheet(file) ? lines(file.text) : styleBlocks(file.text).reduce((sum, [start, end]) => sum + lines(file.text.slice(start, end).trim()), 0) }))
    .filter((file) => file.lines > 0)
    .sort((a, b) => b.lines - a.lines);
const total = (list) => ({ files: list.length, lines: list.reduce((sum, file) => sum + file.lines, 0) });

export function importsOfScript(text) {
  return text.includes("@luz-ds/") ? [...text.matchAll(IMPORT)].map((match) => ({ url: match[2], css: match[1] !== "", line: lines(text.slice(0, match.index)) + 1 })) : [];
}

/** The files of the project that the run did not read: those of `options`, as collect() gives them. */
function around(cwd, read, options) {
  const known = new Set(read.map((file) => file.path));
  return collect(["."], { cwd, ignore: LEFT_OUT, limits: SURVEY, skip: (path) => known.has(path), ...options });
}

/** @param {{ path: string, kind: string, text: string }[]} read the files of the run */
export function survey(cwd, read) {
  const { files: others, skipped } = around(cwd, read, { ext: READ });
  const isSheet = ({ path }) => SHEET.test(path);
  const unread = withCss(others.filter((file) => isSheet(file) || WITH_STYLE.test(file.path)), isSheet);
  const css = {
    sheets: total(withCss(read.filter(isSheet), isSheet)),
    styles: total(withCss(read.filter((file) => !isSheet(file)), isSheet)),
    unread: { ...total(unread), complete: skipped.length === 0, paths: unread.slice(0, SHOWN).map(({ path }) => path) },
  };
  return { css, sources: [...read, ...others] };
}

/**
 * unused/stylesheet, only when it is sure: every file of the project was read as
 * text, none has a class or a tag of the stylesheet in it, and none finishes
 * at run time a name that could be one.
 * @param {{ loaded: { pkg: string, file: string, place: object }[], read: object[], cwd: string, worldOf: (file: string) => object | null }} ctx
 */
export function unusedSheets({ loaded, read, cwd, worldOf }) {
  const found = [];
  let texts = null;
  for (const { pkg, file, place } of loaded) {
    const world = worldOf(place.file);
    if (world === null) continue;
    const names = [...world.info].filter(([, entry]) => entry.package === pkg && entry.files?.includes(file)).map(([name, { block }]) => block ?? name);
    for (const [tag, entry] of world.tags) if (entry.package === pkg && entry.stylesheet === file) names.push(tag);
    if (names.length === 0) continue;
    if (texts === null) {
      const others = around(cwd, read, { every: true });
      if (others.skipped.length > 0) return [];
      texts = [...read, ...others.files].map((each) => each.text);
    }
    const named = new RegExp(`(?<![\\w-])(?:${[...new Set(names)].join("|")})(?![a-z0-9]|-[a-z0-9])`);
    const uses = (text) => named.test(text) || [...text.matchAll(COMPUTED)].some(([, start]) => names.some((name) => name.startsWith(start)));
    if (!texts.some(uses)) found.push(finding("unused/stylesheet", { ...place, vars: { file: `${pkg}/${file}`, count: String(texts.length) } }));
  }
  return found;
}
