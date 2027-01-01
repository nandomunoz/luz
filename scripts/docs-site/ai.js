/**
 * LUZ docs site: the files written for an AI agent, from the same pages a
 * person reads (RL-19). Pure, development tooling (nothing here ships):
 *
 *   renderLlmsTxt(site, { siteUrl })   llms.txt: an index of every page, as
 *       llmstxt.org shapes it (H1, blockquote, H2 lists of links).
 *   renderLlmsFull(site, { siteUrl })  llms-full.txt: the curated text of the
 *       pages (what an agent needs to write LUZ markup), over a fixed ceiling
 *       it throws, so the build fails before `pnpm check:size`.
 *   htmlToText(fragment, { file })     a page fragment as Markdown-ish text;
 *       it throws `file:line` on an element it does not know, so a new element
 *       on a docs page is a decision, never a silent loss.
 *   exampleDocuments(site, { csp, versions })  one standalone page per docs
 *       page with a `#markup` section: its `html` blocks as live markup,
 *       styled by LUZ from relative files beside it (`../dist/<pkg>/<file>`).
 *   exampleAssets(root), manifestAssets(root)  the files those documents load
 *       and the manifests of every package, copied to /examples/dist/ and
 *       /manifests/ by the build: [{ route, from }], `from` relative to root.
 *   aiArtifacts(site, { siteUrl })     the files above as rows of a table:
 *       [{ file, url, what, madeBy }]; the page "Working with AI" shows them.
 *   fillAiMarkers(html, site, { file }) the two generated tables of that page:
 *       `<!-- luz:ai files -->` and `<!-- luz:ai rules -->` become the table
 *       of aiArtifacts() and the two tables of the rules of @luz-ds/check.
 *
 * `siteUrl` is the site's root URL with its trailing slash (SITE_URL in the
 * pages build) or "" (root-absolute links, as in dev): the URL of a page is
 * siteUrl + route.slice(1), or the route itself without it.
 *
 * What goes into llms-full.txt, by the kind of page (f5-ai-ready.md 1.3): what
 * an agent needs to write LUZ markup.
 *   - a component or pattern page (it has `#markup`): its summary, files and
 *     package, "Known issues", then by id the sections that shape the markup
 *     (`#markup`, `#variants`, `#how`, `#no-js`, `#keyboard`, `#when`,
 *     `#when-not`; `#how` is its first paragraph only); never the demo, the computed tables (`#contrast`,
 *     `#tokens`), "Do and don't" (`#do-dont`) or "Writing the content"
 *     (`#content`): those are for the person who writes the words, on the page.
 *   - the accessibility statement: its summary, the outline of its headings
 *     and a pointer to it (llms.txt lists it too).
 *   - a page of templates (`/templates/`): its summary and a pointer to it.
 *   - a page of a kind of site (`/docs/ai/<kind>/`): its summary, its
 *     recipes by h2 and a pointer to it; the area index, its summary and
 *     a pointer.
 *   - a tokens page: its prose; the tables of values are `tokens.json`'s
 *     (the Figma import page, a workflow outside markup: summary and pointer).
 *   - an HTML elements page: its summary and the outline of its headings.
 *   - every other page: all of it, outside the demos.
 * Never: [data-docs-specimen], [inert], [aria-hidden="true"], [hidden] (but
 * hidden="until-found", the inactive tab panels, is text), <dialog>,
 * <template>, <script>, <style>, <svg>, the copy buttons, the tab row.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { BASE, PACKAGES } from "../luz-packages.js";
import { notOnNpm } from "../released.js";
import { HtmlError, VOID, decodeEntities, tags } from "./html.js";
import { SITE_URL } from "../../packages/check/src/messages.js";
import { ruleRows } from "./ai-rules.js";
import { needRows } from "./needs.js";
import { isFamilyNote, readingOrder } from "./site.js";
import { FILES, catalogComponents, catalogFilesIn, minified } from "./snippets.js";
import { englishT } from "./strings.js";

/** The routes of the AI files at the Pages root. */
export const AI_ROUTES = { llms: "/llms.txt", llmsFull: "/llms-full.txt", examples: "/examples/", manifests: "/manifests/" };

/**
 * The ceiling of llms-full.txt in bytes, fixed once and never raised (RL-17).
 * Over it the build only warns (owner, 2026-11-02: to optimise later); it
 * stops at twice the ceiling, which only a runaway page reaches.
 */
export const LLMS_FULL_MAX = 448 * 1024;
export const LLMS_FULL_RUNAWAY = 2 * LLMS_FULL_MAX;

const bytes = (text) => Buffer.byteLength(text, "utf-8");

/* ---- The parts of the two files, from constants ---------------------------- */

const SUMMARY_FALLBACK = "LUZ is a vanilla CSS and JavaScript design system for plain HTML.";
/** The version of the tool an agent is told to run: pinned, so a release nobody read does not run by itself (security audit 2026-10-24). */
const CHECK = JSON.parse(readFileSync(fileURLToPath(new URL("../../packages/check/package.json", import.meta.url)), "utf-8")).version;
const SUMMARY_TAIL = "MIT licence. In beta: any release may break anything, and the changelog says how to migrate.";
const DETAILS =
  `Packages, in load order: ${BASE.map((n) => `@luz-ds/${n}`).join(", ")}; of catalog a page links only the components it uses, ` +
  "the patterns of your kind of site (landing, blog, app, documentation) among them. Use only the classes listed in each package's classes.json. " +
  "After you write HTML or CSS, run `npx @luz-ds/check@" + CHECK + "` on the files and fix what it reports; it reads source, so it does not replace testing in a browser.";

/** The package a page of these areas documents; the other areas name none. */
const PACKAGE_OF_AREA = { components: "core", catalog: "catalog" };

/** The pages the A-Z index lists (indexData() keeps exactly these). */
const listed = (page) => page.meta.search !== "false";

const urlOf = (route, siteUrl) => (siteUrl ? `${siteUrl}${route.slice(1)}` : route);

/**
 * A page with a "Copy the markup" section has an example document: its h3 has the id `markup`, or, on a page of
 * controls (`parts: controls`), each control's h4 has the id `<control>-markup`.
 */
const MARKUP_HEADING = /<h3\b[^>]*\bid="markup"/;
const CONTROL_MARKUP_HEADING = /<h4\b[^>]*\bid="[a-z0-9-]+-markup"/g;
/** The id the example document links to: `markup`, or on a page of controls the first control's `<control>-markup`. */
const markupIdOf = (page) => (MARKUP_HEADING.test(page.body) ? "markup" : /<h4\b[^>]*\bid="([a-z0-9-]+-markup)"/.exec(page.body)?.[1] ?? "markup");
const hasMarkup = (page) => MARKUP_HEADING.test(page.body) || (page.meta.parts === "controls" && new RegExp(CONTROL_MARKUP_HEADING.source).test(page.body));

/** `/docs/<area>/<slug>/` is `/examples/<area>/<slug>.html` (D2-A). */
const exampleRouteOf = (page) => page.route.replace(/^\/docs\//, "/examples/").replace(/\/$/, ".html");

const summaryOf = (site) => `> ${site.byRoute.get("/docs/")?.meta.description ?? SUMMARY_FALLBACK} ${SUMMARY_TAIL}`;

/**
 * The pages of the site as the reading order shows them, by area, then the
 * pages of no area (the hub's home). [{ title, pages }].
 */
function sectionsOfSite(site) {
  const order = readingOrder(site);
  const sections = [];
  for (const area of site.areas) {
    const pages = order.filter((p) => p.meta.area === area.id && listed(p));
    if (pages.length) sections.push({ area, title: area.label, pages });
  }
  const hub = site.pages.filter((p) => !site.areas.some((a) => a.id === p.meta.area) && listed(p));
  if (hub.length) sections.push({ area: null, title: "Documentation", pages: hub });
  return sections;
}

/* ---- llms.txt --------------------------------------------------------------- */

/** The index by need, one link a need: to its page, then what to use, in catalog the stylesheet to link, and the other names of the page. */
function needLines(site, siteUrl) {
  const aliases = (page) => page.meta.keywords.split(",").map((k) => k.trim()).filter(Boolean);
  const seen = new Set();
  return needRows(site).map(({ need, piece, id, page, sheet }) => {
    // The other names of a page once, at its first need: snackbar is toast
    const names = seen.has(page) ? [] : aliases(page);
    seen.add(page);
    const use = [...new Set([piece, ...(sheet ? [sheet] : [])])].map(codeSpan).join(", ");
    return `- [${need}](${urlOf(page.route, siteUrl)}${id ? `#${id}` : ""}): ${use}${sheet ? " of catalog" : ""}${names.length ? ` (also: ${names.join(", ")})` : ""}`;
  });
}

/**
 * llms.txt: `# LUZ`, a summary, one details paragraph, the pages that teach
 * something npm does not have yet when there are some, `## By need` (needs.js), one `##` per area in
 * site.json order (each page, in the reading order of Previous / Next, as
 * `- [title](url): description`), the hub's home under `## Documentation`,
 * and `## Optional`.
 */
export function renderLlmsTxt(site, { siteUrl = "" } = {}) {
  const out = ["# LUZ", "", summaryOf(site), "", DETAILS, ""];
  const next = sectionsOfSite(site).flatMap(({ pages }) => pages).filter((page) => notOnNpm(site, page).length);
  if (next.length) out.push(`These pages teach something that is not on npm yet, and each says what: ${next.map((page) => page.meta.title).join(", ")}.`, "");
  const needs = needLines(site, siteUrl);
  if (needs.length) out.push("Before you write a piece or a class of your own, look for the need in \"By need\": each line is a need, its page, the class or element LUZ has for it and, for a piece of catalog, the stylesheet to link. A piece of core is in `luz.css`.", "", "## By need", ...needs, "");
  for (const { title, pages } of sectionsOfSite(site)) {
    out.push(`## ${title}`);
    for (const page of pages) out.push(`- [${page.meta.title}](${urlOf(page.route, siteUrl)}): ${page.meta.description}`);
    out.push("");
  }
  out.push("## Optional");
  out.push(`- [Full documentation for agents](${urlOf(AI_ROUTES.llmsFull, siteUrl)}): The same pages, as text: markup, variants, when to use, keyboard.`);
  const sample = site.byRoute.get("/docs/components/button/") ?? site.pages.find(hasMarkup);
  if (sample && hasMarkup(sample)) {
    out.push(`- [Markup example: ${sample.meta.title}](${urlOf(exampleRouteOf(sample), siteUrl)}): A page of the markup of ${sample.meta.title}, styled by LUZ; every component and pattern page has one under /examples/.`);
  }
  out.push(`- [Classes of @luz-ds/core](${urlOf(`${AI_ROUTES.manifests}core/classes.json`, siteUrl)}): Every class, element and custom property of the package; each package has its own folder under /manifests/.`);
  out.push(`- [Elements of @luz-ds/catalog](${urlOf(`${AI_ROUTES.manifests}catalog/custom-elements.json`, siteUrl)}): The custom elements the package defines or declares, with their attributes.`);
  out.push("");
  return out.join("\n");
}

/* ---- htmlToText: the converter ---------------------------------------------- */

// Never in the text, nothing inside is read (so an unknown element there is fine)
const DROPPED = new Set(["script", "style", "dialog", "template", "noscript", "svg", "math"]);
// Inline: part of a line of text
const INLINE_PLAIN = new Set(["span", "abbr", "small", "mark", "cite", "q", "s", "time", "var", "samp", "sub", "sup", "dfn", "u", "data", "bdi", "bdo", "del", "ins"]);
// Block containers that say nothing of their own: their children are the text
const CONTAINERS = new Set(["div", "section", "article", "header", "footer", "nav", "main", "aside", "figure", "hgroup", "search", "address", "luz-faq"]);
const HEADINGS = /^h([1-6])$/;
const TABLE_PARTS = new Set(["thead", "tbody", "tfoot", "tr", "th", "td", "caption", "colgroup", "col"]);

/**
 * Docs-only furniture that is not content: the copy bar of a snippet, the tab row, the cross-link to the
 * other tab, a button that opens the site search (the hub's: its link to the A–Z index is the text).
 */
function isChrome(node) {
  const cls = node.attrs.get("class") ?? "";
  if (node.name === "button" && node.attrs.has("data-luz-search-open")) return true;
  if (/(?:^|\s)(?:docs-snippet__bar|docs-view-tabs|docs-view__xref)(?:\s|$)/.test(cls)) return true;
  if (/(?:^|\s)docs-demo__stage(?:\s|$)/.test(cls) || node.attrs.has("data-contrast-tool")) return true;
  return node.name === "button" && (node.attrs.has("data-copy-from") || node.attrs.has("data-copy") || /(?:^|\s)luz-copy-btn(?:\s|$)/.test(cls));
}

/** The lists and tables a tokens page draws to show values: `tokens.json` has them. */
function isValues(node) {
  return node.name === "table" || /(?:^|\s)docs-(?:scale|token|token-grid|swatches?)(?:\s|$)/.test(node.attrs.get("class") ?? "");
}

/** [hidden] in any spelling, except "until-found" (a panel find-in-page opens): not on screen, not text. */
const isHidden = (attrs) => attrs.has("hidden") && String(attrs.get("hidden")).trim().toLowerCase() !== "until-found";

/** True for an element whose subtree is left out. */
function isLeftOut(node, ctx) {
  const { name, attrs } = node;
  if (DROPPED.has(name) || attrs.has("data-docs-specimen") || attrs.has("inert") || attrs.get("aria-hidden") === "true" || isHidden(attrs) || isChrome(node)) return true;
  return ctx?.values === false && isValues(node);
}

/** A tree of elements and text from a fragment (tolerant of a fragment cut mid-element). */
function parse(fragment, file, line) {
  const html = "\n".repeat(line - 1) + fragment;
  const root = { type: "root", name: "#root", attrs: new Map(), line: 1, children: [] };
  const stack = [root];
  let at = 0;
  const text = (to) => {
    const raw = html.slice(at, to).replace(/<!--[\s\S]*?-->/g, "");
    if (raw) stack.at(-1).children.push({ type: "text", text: raw });
  };
  for (const tag of tags(html, file)) {
    text(tag.index);
    at = tag.end;
    if (tag.type === "start") {
      const node = { type: "el", name: tag.name, attrs: tag.attrs, line: tag.line, children: [] };
      stack.at(-1).children.push(node);
      if (!VOID.has(tag.name) && !tag.selfClosing) stack.push(node);
    } else {
      const i = stack.findLastIndex((n, k) => k > 0 && n.name === tag.name);
      if (i > 0) stack.length = i;
    }
  }
  text(html.length);
  return root;
}

const collapse = (text) => text.replace(/\s+/g, " ").trim();

/** The text of a subtree with no markup at all, entities decoded once. */
function plain(nodes) {
  let raw = "";
  const walk = (list) => {
    for (const n of list) {
      if (n.type === "text") raw += n.text;
      else if (!DROPPED.has(n.name) && n.attrs.get("aria-hidden") !== "true" && !isHidden(n.attrs)) walk(n.children);
    }
  };
  walk(nodes);
  return collapse(decodeEntities(raw));
}

const codeSpan = (text) => {
  if (!text) return "";
  const ticks = text.includes("`") ? "``" : "`";
  return `${ticks}${text}${ticks}`;
};

class Context {
  constructor({ file, shift = 0, siteUrl = "", base = "", values = true }) {
    Object.assign(this, { file, shift, siteUrl, base, values });
  }

  unknown(node) {
    throw new HtmlError(
      this.file,
      node.line,
      `<${node.name}> is not an element docs-site/ai.js can write as text; put it in a demo ([data-docs-specimen]) or teach ai.js what it means`,
    );
  }

  href(value) {
    if (value.startsWith("#")) return this.base ? `${this.base}${value}` : value;
    if (value.startsWith("/") && !value.startsWith("//") && this.siteUrl) return `${this.siteUrl}${value.slice(1)}`;
    return value;
  }
}

/** A run of text and inline elements, as one line. */
function inline(nodes, ctx) {
  let out = "";
  for (const n of nodes) {
    if (n.type === "text") {
      out += decodeEntities(n.text);
      continue;
    }
    if (isLeftOut(n, ctx)) continue;
    const { name } = n;
    if (name === "code" || name === "kbd") {
      out += codeSpan(plain(n.children));
    } else if (name === "a") {
      const label = collapse(inline(n.children, ctx));
      const href = n.attrs.get("href");
      out += label && href ? `[${label}](${ctx.href(href)})` : label;
    } else if (name === "strong" || name === "b") {
      const t = collapse(inline(n.children, ctx));
      out += t ? `**${t}**` : "";
    } else if (name === "em" || name === "i") {
      const t = collapse(inline(n.children, ctx));
      out += t ? `*${t}*` : "";
    } else if (name === "br") {
      out += " ";
    } else if (name === "wbr") {
      // a break opportunity, no text
    } else if (INLINE_PLAIN.has(name)) {
      out += inline(n.children, ctx);
    } else {
      // a block inside a link or a cell: its text, on the line
      out += ` ${blocksOf([n], ctx).join(" ")} `;
    }
  }
  return out.replace(/\s+/g, " ");
}

const INLINE_ELEMENTS = new Set(["code", "kbd", "a", "strong", "b", "em", "i", "br", "wbr", ...INLINE_PLAIN]);

/** The blocks of a list of nodes: an array of strings, one per paragraph, list, table, code block. */
function blocksOf(nodes, ctx) {
  const out = [];
  let run = [];
  const flush = () => {
    const text = collapse(inline(run, ctx));
    if (text) out.push(text);
    run = [];
  };
  for (const n of nodes) {
    if (n.type === "text" || (!isLeftOut(n, ctx) && INLINE_ELEMENTS.has(n.name))) {
      run.push(n);
      continue;
    }
    if (n.type === "el" && isLeftOut(n, ctx)) continue;
    flush();
    block(n, ctx, out);
  }
  flush();
  return out;
}

function headingLevel(level, shift) {
  return Math.min(6, Math.max(3, level + shift));
}

function block(n, ctx, out) {
  const { name } = n;
  const heading = HEADINGS.exec(name);
  if (heading) {
    const text = plain(n.children);
    if (text) out.push(`${"#".repeat(headingLevel(Number(heading[1]), ctx.shift))} ${/[<>]/.test(text) ? codeSpan(text) : text}`);
  } else if (name === "p" || name === "figcaption" || name === "caption") {
    const text = collapse(inline(n.children, ctx));
    if (text) out.push(text);
  } else if (name === "summary") {
    const text = collapse(inline(n.children, ctx));
    if (text) out.push(`**${text}**`);
  } else if (name === "ul" || name === "ol") {
    const lines = listLines(n, ctx);
    if (lines) out.push(lines);
  } else if (name === "li") {
    out.push(...blocksOf(n.children, ctx));
  } else if (name === "pre") {
    out.push(codeBlock(n));
  } else if (name === "table") {
    tableBlock(n, ctx, out);
  } else if (name === "dl") {
    out.push(...definitions(n, ctx));
  } else if (name === "blockquote") {
    const inner = blocksOf(n.children, ctx).join("\n\n");
    if (inner) out.push(inner.replace(/^/gm, "> "));
  } else if (name === "hr") {
    // a rule says nothing as text
  } else if (name === "details" || CONTAINERS.has(name)) {
    out.push(...blocksOf(n.children, ctx));
  } else if (TABLE_PARTS.has(name) || name === "dt" || name === "dd") {
    // a stray part outside its table or list: its text
    const text = collapse(inline(n.children, ctx));
    if (text) out.push(text);
  } else {
    ctx.unknown(n);
  }
}

/** An ul or ol as lines, nested lists indented. */
function listLines(list, ctx) {
  const ordered = list.name === "ol";
  let count = 1;
  const lines = [];
  for (const item of list.children) {
    if (item.type !== "el" || isLeftOut(item, ctx)) continue;
    if (item.name !== "li") ctx.unknown(item);
    const marker = ordered ? `${count}. ` : "- ";
    count += 1;
    const body = blocksOf(item.children, ctx).join("\n");
    if (!body) continue;
    const indent = " ".repeat(marker.length);
    lines.push(`${marker}${body.split("\n").join(`\n${indent}`)}`);
  }
  return lines.join("\n");
}

/** A dl as `- term: description` lines. */
function definitions(dl, ctx) {
  const lines = [];
  let term = "";
  for (const n of dl.children) {
    if (n.type !== "el" || isLeftOut(n, ctx)) continue;
    const text = collapse(inline(n.children, ctx));
    if (n.name === "dt") term = text;
    else if (n.name === "dd") lines.push(term ? `- ${term}: ${text}` : `- ${text}`);
    else if (!CONTAINERS.has(n.name)) ctx.unknown(n);
    else {
      // a div wrapping dt and dd, as the HTML spec allows
      lines.push(...definitions(n, ctx).join("\n").split("\n").filter(Boolean));
    }
  }
  return lines.length ? [lines.join("\n")] : [];
}

/** A pre as a fenced block, its aria-label the line before it, entities decoded once. */
function codeBlock(pre) {
  const raw = (nodes) => nodes.map((n) => (n.type === "text" ? n.text : raw(n.children))).join("");
  const code = decodeEntities(raw(pre.children)).replace(/^\s*\n/, "").replace(/\s+$/, "");
  if (!code) return "";
  const longest = Math.max(0, ...[...code.matchAll(/^(`{3,})/gm)].map((m) => m[1].length));
  const fence = "`".repeat(Math.max(3, longest + 1));
  const caption = pre.attrs.get("aria-label");
  const lang = pre.attrs.get("data-lang") ?? "";
  return `${caption ? `${collapse(caption)}\n` : ""}${fence}${lang}\n${code}\n${fence}`;
}

/** A table as `- first cell: other cells` per row; the header row is left out. */
function tableBlock(table, ctx, out) {
  const rows = [];
  const walk = (nodes, inHead) => {
    for (const n of nodes) {
      if (n.type !== "el" || isLeftOut(n, ctx)) continue;
      if (n.name === "caption") {
        const text = collapse(inline(n.children, ctx));
        if (text) out.push(text);
      } else if (n.name === "thead") walk(n.children, true);
      else if (n.name === "tbody" || n.name === "tfoot") walk(n.children, false);
      else if (n.name === "tr") {
        if (!inHead) rows.push(n);
      } else if (n.name !== "colgroup" && n.name !== "col") ctx.unknown(n);
    }
  };
  walk(table.children, false);
  const lines = [];
  for (const [i, row] of rows.entries()) {
    const cells = row.children.filter((c) => c.type === "el" && !isLeftOut(c, ctx));
    for (const c of cells) if (c.name !== "td" && c.name !== "th") ctx.unknown(c);
    // a header row written in the body: all th, and the first row
    if (i === 0 && cells.length && cells.every((c) => c.name === "th") && rows.length > 1) continue;
    const texts = cells.map((c) => cellText(c, ctx)).filter(Boolean);
    if (!texts.length) continue;
    const [first, ...rest] = texts;
    lines.push(rest.length ? `- ${first}: ${rest.join(": ")}` : `- ${first}`);
  }
  if (lines.length) out.push(lines.join("\n"));
}

/** A cell as one line: its blocks one after another, its list items apart by `;`. */
function cellText(cell, ctx) {
  return blocksOf(cell.children, ctx)
    .map((b) =>
      b
        .split("\n")
        .map((l) => l.replace(/^\s*(?:-|\d+\.)\s+/, ""))
        .join("; "),
    )
    .join(" ");
}

/**
 * A page fragment as text. Blocks are apart by a blank line; `p` is a
 * paragraph, `ul`/`ol` list items, a table row `- first cell: other cells`, a
 * `pre` a fenced block (its aria-label on the line before), `code`, `a`,
 * `strong` and `em` as Markdown, h3 and h4 as `###` and `####`.
 *
 * Left out, whatever is inside: script, style, dialog, template, svg, the
 * demos ([data-docs-specimen]) and what is [inert] or [aria-hidden="true"],
 * and the docs' own furniture. It throws `file:line` on any other element it
 * has no sentence for.
 *
 * @param {string} fragment
 * @param {object} options
 * @param {string} options.file     for the error
 * @param {number} [options.line]   the line of the fragment's first character in `file`
 * @param {number} [options.shift]  added to the level of a heading (a page's h2 is `###` with 1)
 * @param {string} [options.siteUrl] makes a link that starts with "/" absolute
 * @param {string} [options.base]    the page's URL, for a link that starts with "#"
 * @param {boolean} [options.values] false leaves out the tables and lists of values (the tokens pages)
 */
export function htmlToText(fragment, { file = "<html>", line = 1, ...options } = {}) {
  return convert(fragment, { file, line, ...options }).text;
}

function convert(fragment, { file, line = 1, ...options }) {
  const ctx = new Context({ file, ...options });
  const tree = parse(fragment, file, line);
  return { text: blocksOf(tree.children, ctx).join("\n\n"), tree };
}

/* ---- llms-full.txt ---------------------------------------------------------- */

// The sections of a component or pattern page an agent needs to write its markup, by id, in page order.
// "Do and don't" (#do-dont) and "Writing the content" (#content) are guidance for the words: they stay on the
// page, and out of the file, so it keeps room under its ideal.
const GUIDED = new Set(["known-issues", "markup", "variants", "how", "no-js", "keyboard", "when", "when-not"]);

/**
 * The headings of a page body outside the demos, with where their text ends:
 * [{ level, id, text, line, start (of the tag), end (after the closing tag),
 * endLine }], offsets in `body`.
 */
function outline(body, bodyLine, file) {
  const pad = "\n".repeat(bodyLine - 1);
  const stack = [];
  let hidden = 0;
  let open = null;
  const found = [];
  for (const tag of tags(pad + body, file)) {
    if (tag.type === "start") {
      if (VOID.has(tag.name) || tag.selfClosing) continue;
      const left = tag.attrs.has("data-docs-specimen") || tag.attrs.has("inert") || tag.attrs.get("aria-hidden") === "true" || isHidden(tag.attrs) || tag.name === "dialog";
      stack.push({ name: tag.name, left });
      if (left) hidden += 1;
      const level = HEADINGS.exec(tag.name)?.[1];
      if (level && !open && hidden === 0) open = { level: Number(level), id: tag.attrs.get("id") ?? null, line: tag.line, start: tag.index - pad.length, textStart: tag.end - pad.length };
    } else {
      const i = stack.findLastIndex((s) => s.name === tag.name);
      if (i === -1) continue;
      for (const s of stack.splice(i)) if (s.left) hidden -= 1;
      if (open && tag.name === `h${open.level}`) {
        const raw = body.slice(open.textStart, tag.index - pad.length);
        found.push({ ...open, text: collapse(decodeEntities(raw.replace(/<[^>]*>/g, ""))), end: tag.end - pad.length, endLine: tag.line });
        open = null;
      }
    }
  }
  return found;
}

const filesOf = (page, packageName) => {
  const files = page.meta.files
    .split(";")
    .map((f) => f.trim())
    .filter(Boolean)
    .join(", ");
  if (!files) return null;
  return packageName ? `Files: ${files} · Package: @luz-ds/${packageName}` : `Files: ${files}`;
};

// A page of whole-page templates (landing, cms, app): llms.txt lists it, an entry points at it. Its
// markup is the longest text of the site (about 35 kB for three pages) and an agent opens the one it needs.
const TEMPLATES_ROUTE = /\/templates\/$/;
const TEMPLATES_POINTER = "Whole-page templates: open its URL for the markup of each.";

// A page of a kind of site (/docs/ai/<kind>/): the h2 of its recipes and a pointer; the area index, a pointer.
// The markup of each recipe is on the pattern page the recipe links to.
const KIND_PAGE = /^\/docs\/ai\/(?:landing|blog|app|docs)\/$/;
const KINDS_POINTER = "Markup of each recipe: its URL.";

// A page about a workflow outside the markup (importing the tokens file into a design tool), whose steps
// an agent that writes HTML does not need: its summary, its files and a pointer, so the file keeps its ideal.
const SUMMARY_POINTERS = new Map([
  ["/docs/tokens/figma/", "How to import the tokens file into Figma and other design tools, step by step: open its URL."],
  ["/docs/get-started/migrate/", "Moves a project that has its own CSS to LUZ one page at a time, in five steps: open its URL."],
  ["/docs/get-started/upgrade/", "Moves a project to the latest LUZ: ask the person first and, with their yes, run npx @luz-ds/ai@latest upgrade, which lists what changes for it, or open its URL."],
  ["/docs/get-started/find/", "What LUZ has for each need, with the class, the page and the stylesheet: the section \"By need\" of llms.txt."],
  ["/docs/get-started/your-own-design/", "For a project whose design stays, load less of LUZ and never undo it. Tokens only: `@luz-ds/tokens/css`. Tokens and the pieces you pick: then `@luz-ds/core/components/<name>.css` for each component, with no `base.css`; it styles no bare element. Everything: `@luz-ds/core/css`. Your CSS goes outside any layer. The button reads `--luz-btn-radius`, `--luz-btn-weight`, `--luz-btn-shadow`, `--luz-btn-shadow-active` and `--luz-btn-press`. For the examples, open its URL."],
  ["/docs/get-started/bundler/", "Loads LUZ in Astro, and in Vue or React with Vite and TypeScript, from tested starters, with the layer order and the fonts: open its URL."],
  // How a look is drawn is for the person who picks one; what a page writes to use it is one line
  ["/docs/themes/vejer/", "Nothing to link or to set: open its URL to see it in the three modes."],
  ["/docs/themes/oslo/", 'Link `themes/oslo.css` of `@luz-ds/tokens` after the tokens and core, and set `data-theme="oslo"` on `<html>`, with `data-tone="azul"` (the default) or `"granate"`, and `data-mode` for dark or high contrast. It changes tokens only: open its URL to see the two tones.'],
  ["/docs/ai/commands/", ""],
]);

// The accessibility statement is about LUZ, not about the markup an agent writes (what is checked, what has
// not been tested, the known issues, how to report a problem): its summary, its headings and a pointer.
// The known issues of each component are in its own entry.
const OUTLINE_POINTERS = new Map([
  ["/docs/accessibility/", "LUZ's accessibility statement: open its URL for what is checked, what has not been tested and the known issues. Each component's known issues are in its entry."],
  ["/docs/accessibility-map/", "LUZ's mapping of every WCAG 2.2 level A and AA criterion to EN 301 549 and to the tests that exercise it: open its URL for the table, the status of each criterion and what is not covered."],
]);

// The page "Working with AI" (generate: ai): most of it is data. The files are in llms.txt and its
// siblings, the rules are `messages.js`, the options and the exit codes are `--help`, the fields of
// --json are the report. The entry keeps the prose (the prompt, what the check is, the reviewer, the
// limits) and says in a line where each table is, so the file stays under its ideal; the page itself
// is not trimmed.
const AI_ROUTE = "/docs/ai/";
const AI_POINTER =
  "The files an agent can read are in `llms.txt`. The options and exit codes (`npx @luz-ds/check@" + CHECK + " --help`), an output sample, the `--json` fields and the tables are on the page.";

/** The first `<p>` of a piece of markup, as markup. */
const firstParagraph = (html) => /<p\b[\s\S]*?<\/p>/.exec(html)?.[0] ?? "";

const AI_AGENT_POINTER = "The other notes on the reviewer are on the page at the URL above.";

/** The first two items of the first list of a piece of markup, and nothing after the list. */
function twoItems(html) {
  const list = /<ul\b[^>]*>([\s\S]*?)<\/ul>/.exec(html);
  if (!list) return html;
  const items = list[1].match(/<li\b[\s\S]*?<\/li>/g) ?? [];
  return `${html.slice(0, list.index)}<ul>${items.slice(0, 2).join("")}</ul>`;
}

/**
 * The body of the AI page for llms-full.txt, by the id of its h2. The prompt
 * of `start` is the one the head of the file already gives, so it is left out,
 * and so is the table of `files`. `check` is its first paragraph and a line
 * that says where the commands, the options and the tables are; `rules` its lead; `skill` its lead, the note on npm and the
 * command (how `init` writes each assistant's files is on the page); `agent` its lead,
 * the command and the two items that are about overwriting and reading; the
 * rest whole.
 */
function aiBodyOf(body, headings) {
  const h2 = headings.filter((h) => h.level === 2);
  const parts = [];
  for (const [i, h] of h2.entries()) {
    const section = body.slice(h.end, h2[i + 1]?.start ?? body.length);
    const head = body.slice(h.start, h.end);
    if (h.id === "start" || h.id === "files") continue;
    if (h.id === "check") parts.push(head, firstParagraph(section), `<p>${AI_POINTER}</p>`);
    else if (h.id === "rules") parts.push(head, firstParagraph(section));
    else if (h.id === "agent") parts.push(head, twoItems(section), `<p>${AI_AGENT_POINTER}</p>`);
    else if (h.id === "skill") parts.push(head, section.slice(0, section.indexOf("</div>", section.indexOf("</pre>")) + 6));
    else parts.push(head, section);
  }
  return parts.join("\n");
}

// A page of controls (`parts: controls`, the pages of Form fields): h2 controls, h3 panel titles, h4 sections of each
// control's Code and Design panels, their ids prefixed by the control's (`text-markup`). The file keeps what an agent needs
// to write the markup of a control: the page's lead, then for each control its summary and its markup (the code samples),
// and its keys only when they are one short sentence. The rest of each control (variants, how it works, without
// JavaScript, when to use it and not) stays on the page; so do the notes of the family (contrast, tokens).
/** A section that is one short paragraph (no list, 100 characters at most), else nothing. */
const shortSentence = (html) => {
  const text = html.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
  return !/<(?:ul|ol|table|pre)\b/.test(html) && /^\s*<p\b[\s\S]*<\/p>\s*$/.test(html) && text.length <= 100 ? html : "";
};
// The page that documents the field's own parts keeps the wrapper in its samples; everywhere else the lead of Inputs says it once
const FIELD_PARTS_ROUTE = "/docs/components/form-field-parts/";
/**
 * The code of a control's markup sample for llms-full: the field wrapper (`.luz-field` with its label, hint and error,
 * shown once in the lead of Inputs) is left out, so a control keeps its own element.
 */
function controlMarkup(code) {
  const lines = code.split("\n");
  // A label that holds more than text (the range's output) is the control's own markup: it stays
  if (lines[0] !== '<div class="luz-field">' || lines.at(-1) !== "</div>" || lines.some((l) => /<label\b.*<output\b/.test(l))) return code;
  const inner = lines.slice(1, -1).filter((l) => !/^\s*<(?:label class="luz-field__label|div class="luz-field__(?:helper|error)")/.test(l));
  return inner.map((l) => l.replace(/^ {2}/, "")).join("\n");
}

/** The text of a page of controls: its lead, then each control, then "Known issues". */
function controlsBody(page, headings, { file, siteUrl, base, canonical }) {
  const out = [];
  const lead = convert(page.body.slice(0, headings[0]?.start ?? page.body.length), { file, line: page.bodyLine, siteUrl, base }).text;
  if (lead) out.push(lead);
  let control = null;
  for (const [i, h] of headings.entries()) {
    const fragment = () => page.body.slice(h.end, headings[i + 1]?.start ?? page.body.length);
    const keep = (marks, shape = (html) => html) => {
      const text = convert(shape(fragment()), { file, line: h.endLine, siteUrl, base }).text;
      if (text) out.push(`${marks} ${h.text}\n${text}`);
    };
    if (h.level === 2) {
      // A family's notes (its contrast table and tokens) are computed: they stay on the page
      control = isFamilyNote(h.id) || h.id === "known-issues" ? null : h.id;
      if (!isFamilyNote(h.id)) keep("###");
    } else if (h.level === 4 && control && h.id === `${control}-markup`) {
      // Its code samples only, with no heading and no label
      for (const [, , code] of fragment().matchAll(PRE_HTML)) {
        const text = decodeEntities(code).trim();
        out.push(`\`\`\`html\n${canonical === FIELD_PARTS_ROUTE ? text : controlMarkup(text)}\n\`\`\``);
      }
    } else if (h.level === 4 && control && h.id === `${control}-keyboard`) {
      keep("####", shortSentence);
    }
  }
  return out.join("\n\n");
}

const TOKENS_POINTER = "Values: `tokens.json`, `classes.json`.";

/** The text of a page's body, by the kind of page. */
function bodyOf(page, options) {
  const { siteUrl, base } = options;
  // The special pages are known by their English route, in a language's tree too
  const canonical = page.canonicalRoute ?? page.route;
  const file = page.file;
  const area = page.meta.area;
  const headings = outline(page.body, page.bodyLine, file);
  const lineOf = (offset) => page.bodyLine + (page.body.slice(0, offset).match(/\n/g) ?? []).length;

  if (PACKAGE_OF_AREA[area] && TEMPLATES_ROUTE.test(page.route)) return TEMPLATES_POINTER;
  if (SUMMARY_POINTERS.has(canonical)) return SUMMARY_POINTERS.get(canonical);

  if (canonical === AI_ROUTE && page.meta.generate === "ai") {
    const { text } = convert(aiBodyOf(page.body, headings), { file, line: lineOf(0), shift: 1, siteUrl, base });
    return text.startsWith(page.meta.description) ? text.slice(page.meta.description.length).replace(/^\s+/, "") : text;
  }

  // A page of a kind of site: its recipes by h2 and a pointer, as a page of templates (the markup is on each pattern page)
  if (area === "ai" && KIND_PAGE.test(canonical)) {
    const items = headings.filter((h) => h.level === 2 && h.text).map((h) => `- ${h.text}`);
    return [items.join("\n"), KINDS_POINTER].filter(Boolean).join("\n\n");
  }

  if (area === "html" || OUTLINE_POINTERS.has(canonical)) {
    const items = headings.filter((h) => h.level === 2 && h.text).map((h) => `- ${/[<>]/.test(h.text) ? codeSpan(h.text) : h.text}`);
    return [items.join("\n"), OUTLINE_POINTERS.get(canonical)].filter(Boolean).join("\n\n");
  }

  if (page.meta.parts === "controls") return controlsBody(page, headings, { file, siteUrl, base, canonical });

  if (headings.some((h) => h.id === "markup")) {
    const boundaries = headings.filter((h) => h.level <= 3);
    const sections = [];
    for (const [i, h] of boundaries.entries()) {
      if (!GUIDED.has(h.id)) continue;
      const to = boundaries[i + 1]?.start ?? page.body.length;
      const fragment = page.body.slice(h.end, to);
      const line = h.endLine;
      const converted = convert(fragment, { file, line, siteUrl, base }).text;
      // How it works is how its CSS is built: the markup is in "Copy the markup" and the rest stays on the page
      const text = h.id === "how" ? converted.split("\n\n")[0] : converted;
      if (text) sections.push(`### ${h.text}\n${text}`);
    }
    return sections.join("\n\n");
  }

  const tokens = area === "tokens";
  const rest = wholeBody(page, { ...options, values: !tokens });
  return tokens ? [rest, TOKENS_POINTER].filter(Boolean).join("\n\n") : rest;
}

/** All of a page's body as text, outside the demos, without a lead that repeats its description. */
function wholeBody(page, { siteUrl, base, values = true }) {
  const { text } = convert(page.body, { file: page.file, line: page.bodyLine, shift: 1, siteUrl, base, values });
  // the lead of a page that brings its own is its description: once is enough
  return text.startsWith(page.meta.description) ? text.slice(page.meta.description.length).replace(/^\s+/, "") : text;
}

/** What the page's notice says to a person (site.js, renderReleaseNotice), for an agent: the same names, the same words. */
function releaseLines(site, page) {
  const missing = notOnNpm(site, page);
  const t = page.fallback ? englishT() : tOf(site); // a page not translated yet is English, all of it
  return missing.length ? [`${t("release.title")} ${missing.map(codeSpan).join(", ")}. ${t("release.next")}`, ""] : [];
}

/**
 * llms-full.txt: `# LUZ`, then one entry per page of every area but the hub,
 * in the order of llms.txt: `## title`, `URL:`, `Example:` (a page with
 * markup), `Files:` and package, the description, and the page's sections as text. Warns over LLMS_FULL_MAX, throws over twice that.
 */
export function renderLlmsFull(site, { siteUrl = "" } = {}) {
  const out = ["# LUZ", "", summaryOf(site), "", DETAILS, "", "One entry per page, in reading order. An entry's markup shows its classes and elements; each package's `classes.json` lists them all.", ""];
  for (const { area, pages } of sectionsOfSite(site)) {
    if (!area) continue;
    const packageName = PACKAGE_OF_AREA[area.id] ?? null;
    for (const page of pages) {
      const url = urlOf(page.route, siteUrl);
      const header = [`## ${page.meta.title}`, `URL: ${url}`];
      if (hasMarkup(page)) header.push(`Example: ${urlOf(exampleRouteOf(page), siteUrl)}`);
      const files = filesOf(page, packageName);
      if (files) header.push(files);
      out.push(header.join("\n"), "", page.meta.description, "", ...releaseLines(site, page));
      const body = bodyOf(page, { siteUrl, base: url });
      if (body) out.push(body, "");
    }
  }
  const text = `${out.join("\n").trimEnd()}\n`;
  if (bytes(text) > LLMS_FULL_RUNAWAY) {
    throw new Error(`llms-full.txt is ${bytes(text)} bytes, over twice its ceiling of ${LLMS_FULL_MAX}: a page contributes far too much (scripts/docs-site/ai.js)`);
  }
  if (bytes(text) > LLMS_FULL_MAX) {
    console.warn(`! llms-full.txt is ${bytes(text)} bytes, over its ceiling of ${LLMS_FULL_MAX} (warning, to optimise): trim what a page contributes (scripts/docs-site/ai.js), never raise the ceiling`);
  }
  return text;
}

/**
 * The Markdown of one page, published next to it as `<route>index.md` (the
 * rail's "Copy page as Markdown"): `# title`, the description, then the same
 * text llms-full.txt has for the page, from the same function (RL-19). Every
 * page has one, the hub and the A–Z index included; none of them is listed
 * in llms-full.txt, which does not grow.
 */
export function renderPageMarkdown(site, page, { siteUrl = "" } = {}) {
  const url = urlOf(page.route, siteUrl);
  const body = bodyOf(page, { siteUrl, base: url });
  return `${[`# ${page.meta.title}`, "", page.meta.description, "", ...releaseLines(site, page), body].join("\n").trimEnd()}\n`;
}

/* ---- examples/ and manifests/ ----------------------------------------------- */

const REPO_ROOT = fileURLToPath(new URL("../../", import.meta.url));

/**
 * What an example loads from each package: the stylesheet (the tokens one is
 * `tokens.min.css`, which has no @font-face, so no font is copied and none
 * needs its licence beside it; catalog has one per component, each copied
 * under components/), the entry script and the chunks it imports by name,
 * beside it.
 */
const exampleFilesOf = (pkg, root) => [
  ...(pkg === "tokens" ? ["tokens.min.css"] : pkg === "catalog" ? catalogComponents({ root }).map(({ file }) => minified(file)) : [FILES[pkg].css]),
  FILES[pkg].js,
  ...FILES[pkg].chunks,
].filter(Boolean);
const exampleJsOf = (pkg) => FILES[pkg].js;

const missing = (from) => new Error(`${from} is missing: run pnpm build`);

/**
 * The files an example loads, beside the examples (D1-A): one per css, js and
 * chunk of FILES, flat at `/examples/dist/<pkg>/<file>`, so a chunk is beside
 * the entry that imports it by name. [{ route, from }], `from` relative to
 * `root`; throws, naming the file, when a package is not built.
 */
export function exampleAssets(root) {
  const assets = [];
  for (const pkg of PACKAGES) {
    for (const file of exampleFilesOf(pkg, root)) {
      const from = `packages/${pkg}/dist/${file}`;
      if (!existsSync(join(root, from))) throw missing(from);
      assets.push({ route: `${AI_ROUTES.examples}dist/${pkg}/${file}`, from });
    }
  }
  return assets;
}

/**
 * The manifests of every package, copied to `/manifests/<pkg>/` (D4-A): the
 * `classes.json` of each, and the `custom-elements.json` of the packages that
 * have one. Byte for byte the files the package ships.
 */
export function manifestAssets(root) {
  const assets = [];
  for (const pkg of PACKAGES) {
    for (const file of ["classes.json", "custom-elements.json"]) {
      const from = `packages/${pkg}/dist/${file}`;
      if (!existsSync(join(root, from))) {
        if (file === "classes.json") throw missing(from);
        continue;
      }
      assets.push({ route: `${AI_ROUTES.manifests}${pkg}/${file}`, from });
    }
  }
  return assets;
}

const PRE_HTML = /<pre\b([^>]*\bdata-lang="html"[^>]*)>\s*<code[^>]*>([\s\S]*?)<\/code>\s*<\/pre>/g;

/**
 * The `html` blocks of a page's `#markup` section, in page order: { kept,
 * skipped }, each [{ label (the pre's aria-label), code (decoded once, trimmed) }].
 * A block with a <script> or an on*= attribute is skipped: the example has
 * no inline script and its policy says `script-src 'self'`.
 */
function markupBlocks(page) {
  // The h3 `markup` section (to the next h2 or h3), then each control's h4 `<control>-markup` (to the next h2 to h4)
  const sections = [];
  const start = page.body.search(MARKUP_HEADING);
  if (start !== -1) {
    const rest = page.body.slice(start + 1);
    const end = rest.search(/<h[23]\b/);
    sections.push(rest.slice(0, end === -1 ? undefined : end));
  }
  if (page.meta.parts === "controls") {
    for (const m of page.body.matchAll(CONTROL_MARKUP_HEADING)) {
      const rest = page.body.slice(m.index + 1);
      const end = rest.search(/<h[2-4]\b/);
      sections.push(rest.slice(0, end === -1 ? undefined : end));
    }
  }
  const kept = [];
  const skipped = [];
  for (const section of sections) {
    for (const [, attrs, code] of section.matchAll(PRE_HTML)) {
      const label = collapse(decodeEntities(/\baria-label="([^"]*)"/.exec(attrs)?.[1] ?? ""));
      const block = { label, code: decodeEntities(code).trim() };
      (/<script\b/i.test(block.code) || /\son[a-z]+\s*=/i.test(block.code) ? skipped : kept).push(block);
    }
  }
  return { kept, skipped };
}

/**
 * The four components that came from core (sidebar, navbar, terminal, timeline) go first, in that
 * order, right after core: they shared its layer before, so the patterns of catalog, which style the
 * sidebar's own classes, must come after them, as the layouts of the docs link them.
 */
const LAYOUT_FIRST = ["sidebar", "navbar", "terminal", "timeline"].map((name) => `components/${name}.css`);
const inCascadeOrder = (files) => [...LAYOUT_FIRST.filter((f) => files.includes(f)), ...files.filter((f) => !LAYOUT_FIRST.includes(f))];

export const escText = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const escAttr = (text) => escText(text).replace(/"/g, "&quot;");
/** Text for a comment: `--` would end it. */
const inComment = (text) => text.replace(/-{2,}/g, "-");

/**
 * One document: the shell of f5-ai-ready.md 1.4 around the kept blocks.
 * `packages` are the packages to link (load order), `catalog` the files of
 * catalog's components among them (it has no bundle); catalog adds its script.
 */
function exampleDocument(page, { csp, versions, packages, catalog = [] }) {
  const { kept, skipped } = markupBlocks(page);
  const title = page.meta.title;
  const route = exampleRouteOf(page);
  // `../dist/` and `../../docs/`: the document is at /examples/<area>/<slug>.html
  const docsUrl = `../..${page.route}#${markupIdOf(page)}`;
  const snippetUrl = "../../docs/get-started/snippet/";
  const css = (pkg) => (pkg === "tokens" ? ["tokens.min.css"] : pkg === "catalog" ? inCascadeOrder(catalog).map(minified) : [FILES[pkg].css]);
  const links = packages.flatMap((pkg) => css(pkg).map((file) => `  <link rel="stylesheet" href="../dist/${pkg}/${file}">`));
  const scripts = ["core", ...packages.filter((pkg) => pkg === "catalog")].map((pkg) => `  <script type="module" src="../dist/${pkg}/${exampleJsOf(pkg)}"></script>`);
  const sections = kept.map(
    (block, i) =>
      `    <section class="o-stack" aria-labelledby="ex-${i + 1}">\n      <h2 id="ex-${i + 1}">${escText(block.label)}</h2>\n${block.code}\n    </section>`,
  );
  const lines = [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '  <meta charset="utf-8">',
    `  <meta http-equiv="Content-Security-Policy" content="${escAttr(csp)}">`,
    '  <meta name="viewport" content="width=device-width, initial-scale=1">',
    `  <title>${escText(title)}: markup examples – LUZ</title>`,
    `  <!-- Generated from ${docsUrl} by scripts/docs-site/ai.js. Do not edit. MIT licence, github.com/nandomunoz/luz.`,
    `       Loads LUZ ${versions.core} from ../dist/, copied from the packages: the tokens file with no web font, so text uses the system serif.`,
    "       Links in the markup are placeholders. For npm or a CDN, with integrity hashes, see " + `${snippetUrl} -->`,
    ...links,
    "</head>",
    "<body>",
    '  <main class="o-container o-stack">',
    `    <h1>${escText(title)}</h1>`,
    `    <p>Markup copied from <a href="${docsUrl}">${escText(title)} in the LUZ documentation</a>.</p>`,
    ...sections,
    "  </main>",
  ];
  if (skipped.length) {
    lines.push(
      `  <!-- Left out, because the block has a script or an event handler and the policy of this page is script-src 'self': ${skipped
        .map((b) => inComment(b.label))
        .join("; ")}. Copy them from ${docsUrl} -->`,
    );
  }
  lines.push(...scripts, "</body>", "</html>", "");
  return { route, page, html: lines.join("\n") };
}

/**
 * One standalone document per page that has a `#markup` section, whatever its
 * area (48 today), at `/examples/<area>/<slug>.html`. `csp` is the string of
 * its CSP <meta>; `versions` maps each package to its version.
 *
 * The packages an example links, in load order: tokens, core, catalog when a
 * kept block, or the `files` of a page of the catalog area, names an element
 * or a class of catalog (one link per component it names: catalog has no
 * bundle).
 */
export function exampleDocuments(site, { csp, versions, root = REPO_ROOT }) {
  if (typeof csp !== "string" || !csp) throw new Error("exampleDocuments needs the csp of the pages build");
  if (typeof versions?.core !== "string") throw new Error("exampleDocuments needs versions.core");
  const components = catalogComponents({ root });
  const documents = [];
  for (const page of site.pages) {
    if (!hasMarkup(page)) continue;
    const area = page.route.split("/")[2];
    const { kept } = markupBlocks(page);
    // A page whose area is catalog's (the patterns of a kind of site are too, until their pages move) links its own component too (its `files`), even when no block is kept
    const named = `${kept.map((b) => b.code).join("\n")}\n${PACKAGE_OF_AREA[area] === "catalog" ? (page.meta.files ?? "") : ""}`;
    const catalog = catalogFilesIn(named, components);
    const packages = ["tokens", "core", ...(catalog.length ? ["catalog"] : [])];
    documents.push(exampleDocument(page, { csp, versions, packages, catalog }));
  }
  return documents;
}

/* ---- aiArtifacts: the table of "What an agent can read" ---------------------- */

/** The catalog key of what each file is (strings.js; the table on the page "Working with AI"). */
const WHAT = {
  "llms.txt": "ai.what-llms",
  "llms-full.txt": "ai.what-llms-full",
  example: "ai.what-example",
  "classes.json": "ai.what-classes",
  "custom-elements.json": "ai.what-elements",
};

const MADE_BY = { pages: "ai.made-pages", manifests: "ai.made-manifests" };

export const tOf = (site) => site.t ?? englishT();

/**
 * The AI files of the Pages site as table rows, in this order: `llms.txt`,
 * `llms-full.txt`, the example of Button (a file name that is a pattern:
 * `examples/<area>/<slug>.html`), then the manifests of every package as
 * `manifestAssets()` copies them. `url` is the route, or `siteUrl` + the route
 * without its first slash. Pure: it reads the manifests' routes, not the files.
 */
export function aiArtifacts(site, { siteUrl = "" } = {}) {
  const t = tOf(site);
  const rows = [
    { file: "llms.txt", url: urlOf(AI_ROUTES.llms, siteUrl), what: t(WHAT["llms.txt"]), madeBy: t(MADE_BY.pages) },
    { file: "llms-full.txt", url: urlOf(AI_ROUTES.llmsFull, siteUrl), what: t(WHAT["llms-full.txt"]), madeBy: t(MADE_BY.pages) },
  ];
  // The files are the English site's, whatever the language the table is read in
  const english = site.base ?? site;
  const sample = english.byRoute.get("/docs/components/button/") ?? english.pages.find(hasMarkup);
  if (sample && hasMarkup(sample)) {
    rows.push({ file: "examples/<area>/<slug>.html", url: urlOf(exampleRouteOf(sample), siteUrl), what: t(WHAT.example), madeBy: t(MADE_BY.pages) });
  }
  for (const { route } of manifestAssets(site.repoRoot ?? REPO_ROOT)) {
    const [, pkg, name] = /^\/manifests\/([a-z]+)\/([a-z.-]+)$/.exec(route);
    rows.push({ file: route.slice(1), url: urlOf(route, siteUrl), what: `${t(WHAT[name])} ${t("ai.package", { package: `@luz-ds/${pkg}` })}`, madeBy: t(MADE_BY.manifests) });
  }
  return rows;
}

/* ---- the generated tables of the page, in place of its markers ---------------- */

const MARKER = /^([ \t]*)<!-- luz:ai ([a-z]+) -->[ \t]*$/gm;

/** A scrollable, labelled luz-table: `columns` are the headers, `rows` arrays of cell HTML. */
export function tableOf(label, columns, rows, lang = "", regionLabel = label) {
  const head = columns.map((c) => `<th scope="col">${c}</th>`).join("");
  const body = rows.map((cells) => `<tr>${cells.map((cell, i) => `<td data-label="${columns[i].replace(/"/g, "&quot;")}"><div>${cell}</div></td>`).join("")}</tr>`);
  return [
    `<div class="luz-table-wrap" role="region" aria-label="${escAttr(regionLabel)}" tabindex="0">`,
    `  <table class="luz-table"${lang}>`,
    `    <caption>${escText(label)}</caption>`,
    `    <thead><tr>${head}</tr></thead>`,
    "    <tbody>",
    ...body.map((line) => `      ${line}`),
    "    </tbody>",
    "  </table>",
    "</div>",
  ].join("\n");
}

const generated = {
  files(site) {
    const t = tOf(site);
    const rows = aiArtifacts(site, { siteUrl: SITE_URL }).map((r) => [
      `<code>${escText(r.file)}</code>`,
      `<code>${escText(r.url)}</code>`,
      escText(r.what),
      escText(r.madeBy),
    ]);
    return tableOf(t("ai.files-label"), [t("ai.col-file"), t("ai.col-url"), t("ai.col-what"), t("ai.col-made-by")].map(escText), rows);
  },
  rules(site) {
    // The rules are what the CLI prints, in English (D18): in a language the tables say so (lang="en"), their words the English ones
    // The region is named in the page's language, the table inside it is the English island
    const t = tOf(site.base ?? site);
    const say = tOf(site);
    const lang = site.locale ? (site.locale.dir === "rtl" ? ' lang="en" dir="ltr"' : ' lang="en"') : "";
    const rows = ruleRows();
    const table = (label, severity, key) =>
      tableOf(
        label,
        [t("ai.col-rule"), t("ai.col-finds"), t("ai.col-severity")],
        rows.filter((r) => r.severity === severity).map((r) => [`<code>${r.id}</code>`, escText(r.finds), severity]),
        lang,
        say(key),
      );
    return [table(t("ai.rules-block"), "block", "ai.rules-block"), table(t("ai.rules-warn"), "warn", "ai.rules-warn")].join("\n");
  },
};

/**
 * The page with `generate: ai`: each `<!-- luz:ai files -->` and
 * `<!-- luz:ai rules -->` on a line of its own becomes its table(s), indented
 * as the marker was. Throws on another kind, and on a page that lacks one of
 * the two, naming the file.
 */
export function fillAiMarkers(html, site, { file = "<page>" } = {}) {
  const seen = new Set();
  const out = html.replace(MARKER, (_, indent, kind) => {
    if (!Object.hasOwn(generated, kind)) throw new Error(`${file}: <!-- luz:ai ${kind} --> is not a table of the page; use "files" or "rules"`);
    if (seen.has(kind)) throw new Error(`${file}: <!-- luz:ai ${kind} --> is there twice`);
    seen.add(kind);
    return generated[kind](site).replace(/^/gm, indent).replace(/^[ \t]+$/gm, "");
  });
  for (const kind of Object.keys(generated)) {
    if (!seen.has(kind)) throw new Error(`${file}: generate is "ai" and the page has no <!-- luz:ai ${kind} --> line on its own`);
  }
  return out;
}
