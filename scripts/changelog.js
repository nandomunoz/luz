/**
 * LUZ — reads the CHANGELOG.md files `changeset version` writes, for the scripts that say what a release
 * asks of a project: the READMEs (ai-readme.js), the data of `luz-ai upgrade` (build-ai-facts.js) and the page
 * "Upgrade LUZ" (docs-site/upgrade.js). Development tooling; it only reads text it is given.
 *
 *   parseChangelog(text)  [{ version, entries: [{ section, hash, text }] }], the newest version first. An entry
 *                         is a bullet, de-indented, without its commit hash
 *   isBreaking(entry)     a bullet of "Major Changes", or one with a line that starts `Breaking:` or a bold
 *                         `**Breaking:**` (in 0.x a breaking change ships as a minor). A visible change is marked
 *                         the same way, so this one word is all a changeset has to get right
 *   breakingText(entry)   the paragraphs of it that break
 *   summary(entry, max)   one line of at most `max` characters: its first sentence, and the one that breaks when it is
 *                         another, which is never the part that is cut
 *   lead(text, max)       its first sentences, whole, that fit
 *   clip(text, max)       a text cut at a word, never inside `code`, with … at its end
 *   namesIn(text)         what the `code` of a text names of LUZ: blocks (`luz-modal`, `o-grid`), `data-luz-*`
 *                         hooks, files, subpaths of a package and functions; empty when it is about every page
 *   entryNames(entry)     the names that say whom an entry is for
 *   mergeReleases(logs)   { name: text } -> the entries of every package, newest version first, one for each
 *                         changeset: { in: { package: version }, section, hash, text }
 */

const MARK = /\*\*Breaking[:.]?\*\*[:.]?/;
const LINE = /^Breaking:/m;
const POINTS = /\b(?:below|above)\b/;

export function parseChangelog(changelog) {
  if (typeof changelog !== "string") return [];
  const versions = [];
  let section = "";
  let bullet = null;
  const close = () => {
    if (!bullet) return;
    const text = bullet.join("\n").replace(/\s+$/, "");
    const hash = /^([0-9a-f]{7,40}): /.exec(text);
    versions.at(-1).entries.push({ section, hash: hash?.[1] ?? null, text: hash ? text.slice(hash[0].length) : text });
    bullet = null;
  };
  for (const line of changelog.replace(/\r\n?/g, "\n").split("\n")) {
    if (/^## \S/.test(line)) {
      close();
      section = "";
      versions.push({ version: line.slice(3).trim(), entries: [] });
    } else if (!versions.length) continue;
    else if (/^### /.test(line)) {
      close();
      section = line.slice(4).trim();
    } else if (/^- /.test(line)) {
      close();
      bullet = [line.slice(2)];
    } else if (bullet && (line === "" || /^ {2}/.test(line))) bullet.push(line.replace(/^ {2}/, ""));
    else close();
  }
  if (versions.length) close();
  return versions;
}

const paragraphs = (text) => text.split(/\n{2,}/);
const breaks = (paragraph) => MARK.test(paragraph) || LINE.test(paragraph);

export const isBreaking = ({ section, text }) => section === "Major Changes" || breaks(text);

export function breakingText(entry) {
  const own = paragraphs(entry.text).filter(breaks);
  return (own.length ? own : paragraphs(entry.text).slice(0, 1)).join("\n\n");
}

/** The sentences of a paragraph; a full stop inside `code` ends none. */
function sentences(paragraph) {
  const held = [];
  const text = paragraph.replace(/\s+/g, " ").replace(/`[^`]*`/g, (code) => `\uE001${held.push(code) - 1}\uE001`);
  return text.split(/(?<=[.!?](?:\*\*)?)\s+(?=\S)/).map((s) => s.replace(/\uE001(\d+)\uE001/g, (_, i) => held[i]).trim()).filter(Boolean);
}

/** The first sentences of a text that fit in `max` characters, at least one, as one paragraph. */
export function lead(text, max) {
  let out = "";
  for (const sentence of sentences(text)) {
    if (out && out.length + sentence.length + 1 > max) break;
    out += `${out ? " " : ""}${sentence}`;
  }
  return out;
}

export function summary(entry, max = 320) {
  const all = sentences(paragraphs(entry.text)[0]);
  // "**Breaking.** Site's pieces…": the mark alone is not a sentence
  const first = MARK.test(all[0]) && all[0].replace(MARK, "").trim() === "" && all[1] ? `${all[0]} ${all[1]}` : all[0];
  if (!isBreaking(entry)) return clip(first, max);
  const own = sentences(breakingText(entry));
  const at = own.findIndex(breaks);
  // A sentence that points at a table of the entry says nothing without it
  if (at === -1 || POINTS.test(own[at])) return clip(first, max);
  if (breaks(first)) return clip([first, ...own.slice(at + 1, at + 2).filter((s) => own[at] === first && !POINTS.test(s))].join(" "), max);
  const what = own.slice(at, at + 2).filter((s) => !POINTS.test(s)).join(" ");
  const room = max - what.length - 1;
  return clip(room < 60 ? what : `${clip(first, room)} ${what}`, max);
}

export function clip(text, max) {
  if (text.length <= max) return text;
  let cut = text.slice(0, max - 1).replace(/\s+\S*$/, "");
  if ((cut.match(/`/g) ?? []).length % 2) cut = cut.slice(0, cut.lastIndexOf("`"));
  return `${cut.replace(/[\s,;:(]+$/, "")}…`;
}

// Stylesheets and scripts every page loads, and the commands: a change that names one of them is about every page
const COMMON = new Set(["luz.css", "luz.js", "luz-tokens.css", "tokens.css", "catalog.js", "semantic.css", "tokens.json", "_template.css", "classes.json"]);
const NOT_A_PIECE = /^luz-(?:check|tokens|ai|ds|agent)\b/;

export function namesIn(text) {
  const names = new Set();
  for (const [, code] of text.matchAll(/`([^`]+)`/g)) {
    // The block of a class or a tag: a part or a modifier of it is the same piece
    for (const [, block] of code.matchAll(/(?:^|[\s>~+,(.])[.<](luz-[a-z0-9]+(?:-[a-z0-9]+)*|o-[a-z0-9]+(?:-[a-z0-9]+)*|u-[a-z0-9]+(?:-[a-z0-9]+)*)/g)) if (!NOT_A_PIECE.test(block)) names.add(block);
    for (const [hook] of code.matchAll(/data-luz-[a-z0-9]+(?:-[a-z0-9]+)*/g)) names.add(hook);
    const path = /^(?:@luz-ds\/[a-z]+\/)?(?:dist\/)?((?:components\/)?[a-z0-9][a-z0-9.-]*?)(?:\.min)?\.(css|js)$/.exec(code);
    if (path && !COMMON.has(`${path[1]}.${path[2]}`)) names.add(`${path[1].replace("components/", "")}.${path[2]}`);
    const sub = /^@luz-ds\/(?:tokens|core|catalog)\/[a-z][a-z0-9-]*$/.exec(code);
    if (sub) names.add(sub[0]);
    const call = /^([A-Za-z][a-z]+[A-Z]\w*)[.(]/.exec(code);
    if (call) names.add(call[1]);
  }
  return [...names].sort();
}

/** The first column of the tables of an entry: the old names of a rename. */
const firstColumn = (text) => [...text.matchAll(/^\|([^|]*)\|/gm)].map((m) => m[1]).join("\n");

export function entryNames(entry) {
  if (isBreaking(entry)) return namesIn(`${breakingText(entry)}\n${firstColumn(entry.text)}`);
  return namesIn(paragraphs(entry.text)[0]);
}

const numbers = (version) => version.split(/[.+-]/).slice(0, 3).map(Number);
/** Negative when `a` is older than `b`. A prerelease reads as its release. */
export function compareVersions(a, b) {
  const [x, y] = [numbers(a), numbers(b)];
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
}

export function mergeReleases(logs) {
  const merged = new Map();
  for (const [name, log] of Object.entries(logs)) {
    for (const { version, entries } of parseChangelog(log)) {
      for (const entry of entries) {
        if (/^Updated dependencies\b/.test(entry.text)) continue;
        const key = entry.hash ?? entry.text;
        // One commit can hold two changesets: the same hash with another text is another entry
        const id = `${key} ${entry.text.slice(0, 80)}`;
        const known = merged.get(id);
        if (known) known.in[name] ??= version;
        else merged.set(id, { in: { [name]: version }, ...entry });
      }
    }
  }
  const newest = (entry) => entry.in.tokens ?? entry.in.core ?? entry.in.catalog ?? Object.values(entry.in)[0];
  return [...merged.values()].map((entry, i) => ({ entry, i })).sort((a, b) => compareVersions(newest(b.entry), newest(a.entry)) || a.i - b.i).map(({ entry }) => entry);
}
