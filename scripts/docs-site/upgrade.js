/**
 * LUZ docs site: what each release asks of a project (`get-started/upgrade`, `generate: upgrade`). Development tooling,
 * nothing here ships. The marker `<!-- luz:releases -->` becomes one `h3` for each release of tokens, core and catalog
 * after 0.3.0, the newest first, with the first sentences of the paragraphs their CHANGELOG.md marks as breaking (`**Breaking:**`,
 * scripts/changelog.js). The releases with none share one line, so the page never goes stale: a release writes it.
 * The words of a CHANGELOG are English, so in another language the lists say `lang="en"`.
 */
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { breakingText, compareVersions, isBreaking, lead, mergeReleases, parseChangelog } from "../changelog.js";
import { BASE } from "../luz-packages.js";
import { escText, tOf } from "./ai.js";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const CHANGELOG = "https://github.com/nandomunoz/luz/blob/main/packages";
/** Up to here the names of catalog changed, with tables: the page says it in its own words. */
export const SINCE = "0.3.0";
/** What a change says here; the rest is in the CHANGELOG, one link below. */
const MAX_TEXT = 450;

const code = (text) => `<code>${escText(text)}</code>`;
/** The inline Markdown of a changeset (code, bold, a link) as HTML; everything else is escaped. */
const inline = (text) =>
  text
    .split(/(`[^`]+`)/)
    .map((part, i) =>
      i % 2
        ? code(part.slice(1, -1))
        : escText(part)
            .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
            .replace(/\[([^\]]+)\]\((https:\/\/[^)\s"]+)\)/g, '<a href="$2">$1</a>'),
    )
    .join("");

/** The releases after SINCE, newest first: { version, changes: [{ packages, text }] }. */
export function releaseRows(root = REPO) {
  const logs = Object.fromEntries(BASE.map((pkg) => [pkg, readFileSync(join(root, "packages", pkg, "CHANGELOG.md"), "utf-8")]));
  const versions = [...new Set(Object.values(logs).flatMap((log) => parseChangelog(log).map((v) => v.version)))].filter((v) => compareVersions(v, SINCE) > 0).sort((a, b) => compareVersions(b, a));
  const breaking = mergeReleases(logs).filter(isBreaking);
  return versions.map((version) => ({
    version,
    changes: breaking.filter((entry) => Object.values(entry.in).includes(version)).map((entry) => ({ packages: Object.keys(entry.in), text: lead(breakingText(entry), MAX_TEXT) })),
  }));
}

export function fillReleaseMarker(html, site, { file = "<page>", root = REPO } = {}) {
  const marker = /^([ \t]*)<!-- luz:releases -->[ \t]*$/gm;
  if (html.match(marker)?.length !== 1) throw new Error(`${file}: generate is "upgrade" and the page needs one <!-- luz:releases --> line on its own`);
  const t = tOf(site);
  const lang = site.locale ? (site.locale.dir === "rtl" ? ' lang="en" dir="ltr"' : ' lang="en"') : "";
  const rows = releaseRows(root);
  const quiet = rows.filter((r) => !r.changes.length).map((r) => r.version);
  const out = rows
    .filter((r) => r.changes.length)
    .flatMap(({ version, changes }) => {
      const packages = BASE.filter((pkg) => changes.some((c) => c.packages.includes(pkg)));
      return [
        `<h3 class="docs-subhead" id="release-${version.replaceAll(".", "-")}">${version}</h3>`,
        `<ul${lang}>`,
        ...changes.map((c) => `  <li>${inline(c.text)}</li>`),
        "</ul>",
        `<p>${escText(t("upgrade.changelog"))} ${packages.map((pkg) => `<a href="${CHANGELOG}/${pkg}/CHANGELOG.md#${version.replaceAll(".", "")}">@luz-ds/${pkg}</a>`).join(", ")}.</p>`,
      ];
    });
  if (quiet.length) out.push(`<p>${escText(t("upgrade.quiet"))}: ${quiet.join(", ")}.</p>`);
  return html.replace(marker, (_, indent) => out.join("\n").replace(/^/gm, indent));
}
