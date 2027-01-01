/**
 * LUZ docs site: the index by need ("I need a confirmation before deleting
 * something"), for a person or an AI agent that does not know the name LUZ
 * gives a piece. Development tooling, nothing here ships.
 *
 * One source, the front matter of each page of core and catalog:
 *
 *   needs: a dialog over the page = .luz-modal; a badge = .luz-badge #variants
 *
 * entries separated by `; `, each the need in the words a person types, ` = `,
 * the piece that answers it (a class, a tag, or the stylesheet when linking it
 * is all there is to do) and, when it is not the whole page, the id of the
 * part of the page. parseNeeds() refuses one it cannot read, an id the page
 * does not have and a piece the page never names, so an entry cannot go stale.
 *
 *   parseNeeds(value, { file, body })  [{ need, piece, id }]
 *   needRows(site)        [{ need, piece, id, page, title, aliases, pkg, sheet, group }] in the
 *                         order of the galleries: `sheet` is the stylesheet of catalog to
 *                         link, "" in core, whose luz.css has all of it
 *   renderNeeds(site)     the tables of /docs/get-started/find/ (`generate: needs`)
 *
 * The same rows are in llms.txt (ai.js), in references/components.md of the
 * luz skill (scripts/build-ai-facts.js) and in the search of the site (site.js).
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { escapeHtml, sectionsOf } from "./site.js";

const ENTRY = /^(\S.*?) = (\.[a-z0-9]+(?:[_-]+[a-z0-9]+)*|<[a-z][a-z0-9-]*(?: [a-z]+="[a-z]+")?>|components\/[a-z0-9-]+\.css)(?: #([a-z][a-z0-9-]*))?$/;
/** The areas whose pages say what they are for, and the package each documents. */
const AREAS = { components: "core", catalog: "catalog" };

/** A name of a piece without its dot or its angle brackets: what the text of the page has. */
const bare = (piece) => piece.replace(/^[.<]/, "").replace(/[ >].*$/, "");

export function parseNeeds(value, { file = "<page>", body = "", area = "components" } = {}) {
  if (!value) return [];
  if (!Object.hasOwn(AREAS, area)) throw new Error(`${file}: "needs" belongs to the pages of ${Object.keys(AREAS).join(" and ")}, not to this page`);
  return value.split(/;\s*/).map((text) => {
    const [, need, piece, id = ""] = ENTRY.exec(text) ?? [];
    if (!need) throw new Error(`${file}: needs: "${text}" is not "what a person needs = .class" or "= <tag>", with an optional " #id" of the page`);
    if (id && !body.includes(`id="${id}"`)) throw new Error(`${file}: needs: "${text}" points at #${id}, which the page does not have`);
    if (!new RegExp(`(?<![\\w-])${bare(piece).replaceAll(".", "\\.")}(?![\\w-])`).test(body)) throw new Error(`${file}: needs: the page never names ${piece}`);
    return { need, piece, id };
  });
}

/** The stylesheet of catalog a page to link for `piece`: the one named after the piece when the page has several. */
function sheetOf(site, page, piece) {
  const listed = [...page.meta.files.matchAll(/components\/[a-z0-9-]+\.css/g)].map((m) => m[0]);
  const own = `components/${bare(piece).replace(/^luz-|(?:__|--).*$/g, "")}.css`;
  const there = (file) => existsSync(join(site.repoRoot, "packages/catalog/src", file));
  const sheet = piece.startsWith("components/") ? piece : listed.includes(own) ? own : (listed[0] ?? own);
  if (!there(sheet)) throw new Error(`${page.file}: needs: ${piece} has no stylesheet ${sheet} in packages/catalog/src`);
  return sheet;
}

export function needRows(site) {
  const rows = [];
  for (const area of site.areas.filter((a) => Object.hasOwn(AREAS, a.id))) {
    for (const section of sectionsOf(site, area)) {
      for (const page of section.pages) {
        const english = page.english ?? page;
        for (const entry of parseNeeds(english.meta.needs, { file: page.file, body: english.body, area: area.id })) {
          const pkg = AREAS[area.id];
          rows.push({ ...entry, page, pkg, area, group: section.group ?? null, sheet: pkg === "catalog" ? sheetOf(site, english, entry.piece) : "" });
        }
      }
    }
  }
  return rows;
}

/** The tables of the page: an h2 for core and one for catalog, and an h3 with its table for each of their groups. The needs are English in every language. */
export function renderNeeds(site) {
  const { t } = site;
  const say = (key) => escapeHtml(t(key));
  const english = site.locale ? (site.locale.dir === "rtl" ? ' lang="en" dir="ltr"' : ' lang="en"') : "";
  const rows = needRows(site);
  const cell = (label, html, attrs = "") => `<td data-label="${say(label)}"><div${attrs}>${html}</div></td>`;
  const out = [];
  for (const area of site.areas.filter((a) => rows.some((row) => row.area === a))) {
    out.push(`<section class="docs-block" aria-labelledby="needs-${area.id}">`, `<h2 class="docs-chapter__title" id="needs-${area.id}">${escapeHtml(area.label)}</h2>`, `<p>${say(`needs.${area.id}`)}</p>`);
    for (const group of area.groups ?? []) {
      const own = rows.filter((row) => row.area === area && row.page.meta.group === group.id);
      if (!own.length) continue;
      const head = ["needs.need", "needs.use", "needs.page", ...(area.package.endsWith("catalog") ? ["needs.file"] : [])];
      out.push(
        `<h3 class="docs-subhead" id="needs-${area.id}-${group.id}">${escapeHtml(group.label)}</h3>`,
        `<div class="luz-table-wrap" role="region" aria-label="${escapeHtml(`${area.label}: ${group.label}`)}" tabindex="0">`,
        `  <table class="luz-table">`,
        `    <caption>${escapeHtml(`${area.label}: ${group.label}`)}</caption>`,
        `    <thead><tr>${head.map((key) => `<th scope="col">${say(key)}</th>`).join("")}</tr></thead>`,
        `    <tbody>`,
        ...own.map(({ need, piece, id, page, sheet }) => {
          const title = `<a href="${page.route}${id ? `#${id}` : ""}"${page.fallback ? english : ""}>${escapeHtml(page.meta.title)}</a>`;
          const code = (text) => `<code>${escapeHtml(text)}</code>`;
          return `      <tr>${cell("needs.need", escapeHtml(need), english)}${cell("needs.use", code(piece))}${cell("needs.page", title)}${sheet ? cell("needs.file", code(sheet)) : ""}</tr>`;
        }),
        `    </tbody>`,
        `  </table>`,
        `</div>`,
      );
    }
    out.push("</section>");
  }
  return out.map((line) => `${/^<\/?section/.test(line) ? "    " : "      "}${line}`).join("\n");
}
