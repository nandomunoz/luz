/**
 * LUZ — what the last release of each package has, so the docs never teach what npm does not.
 *
 * The site deploys on every push to main and npm gets a release later, so a page can link a file of the CDN that is
 * a 404, or give an `integrity` hash of main's build for a file npm serves with other bytes (the browser blocks it).
 * `packages/<name>/released.json` is the record of the last release, in the repository and never in the tarball:
 *
 *   { version, exports: [subpath], names: [".luz-x", "<luz-x>", "<luz-x attribute>", "--luz-x", "data-luz-x"], files: { path: sha384 or "" } }
 *
 * `scripts/release-sync.js` writes it in the version commit, which is the one that gets published, for each package
 * whose version moved; nobody edits it. The hash is of the stylesheets and scripts a page loads from the CDN.
 *
 *   writeReleased(root)      write the records whose version moved; returns the files it wrote
 *   readReleases(root)       the records with what the working tree has, or null (a folder with no record)
 *   notOnNpm(site, page)     what a page of the docs teaches and the last release lacks: ["@luz-ds/catalog/components/x.css", ".luz-x"]
 *   cdnProblems(root)        "file:line: …" for each CDN URL to a file no release has, where no notice can say so
 *   releaseMismatch(root, name, read)   the files of a tarball that are not the ones of the record (publish.js)
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { BASE, PUBLISHED } from "./luz-packages.js";

const json = (path) => JSON.parse(readFileSync(path, "utf-8"));
const linesOf = (path) => readFileSync(path, "utf-8").split("\n").filter(Boolean);
const sri = (bytes) => `sha384-${createHash("sha384").update(bytes).digest("base64")}`;
const isCdnFile = (name, file) => BASE.includes(name) && /^dist\/.*\.(?:css|js)$/.test(file);

/** The names a page writes in its markup, from the manifests of a package's dist: [{ name, files }]; [] before the first build. */
function namesOf(dist) {
  const names = [];
  if (existsSync(join(dist, "classes.json"))) {
    const { classes = [], properties = [], hooks = [] } = json(join(dist, "classes.json"));
    names.push(...classes.filter((c) => c.defined).map((c) => ({ name: `.${c.name}`, files: c.files })));
    names.push(...properties.map((p) => ({ name: p.name, files: p.files })), ...hooks.map((h) => ({ name: h.name ?? h, files: h.files })));
  }
  if (existsSync(join(dist, "custom-elements.json"))) {
    for (const module of json(join(dist, "custom-elements.json")).modules ?? []) {
      for (const d of module.declarations ?? []) {
        if (!d.tagName) continue;
        const files = d.stylesheet ? [d.stylesheet] : [];
        names.push({ name: `<${d.tagName}>`, files }, ...(d.attributes ?? []).map((a) => ({ name: `<${d.tagName} ${a.name}>`, files })));
      }
    }
  }
  return names;
}

/** The record of a package as `dir` has it now (package.json and dist/), for the files its tarball ships. */
export function releasedRecord(name, dir, files) {
  const manifest = json(join(dir, "package.json"));
  return {
    version: manifest.version,
    exports: typeof manifest.exports === "object" ? Object.keys(manifest.exports) : [],
    names: BASE.includes(name) ? [...new Set(namesOf(join(dir, "dist")).map((n) => n.name))].sort() : [],
    files: Object.fromEntries(files.map((file) => [file, isCdnFile(name, file) ? sri(readFileSync(join(dir, file))) : ""])),
  };
}

export function writeReleased(root) {
  const written = [];
  for (const name of PUBLISHED) {
    const dir = join(root, "packages", name);
    const record = join(dir, "released.json");
    if (!existsSync(join(dir, "pack-files.txt"))) continue;
    if (existsSync(record) && json(record).version === json(join(dir, "package.json")).version) continue;
    writeFileSync(record, `${JSON.stringify(releasedRecord(name, dir, linesOf(join(dir, "pack-files.txt"))), null, 2)}\n`);
    written.push(`packages/${name}/released.json`);
  }
  return written;
}

/** The files of a tarball of `name` that are not the ones its record says; `read(path)` gives the bytes of one. */
export function releaseMismatch(root, name, read) {
  const path = join(root, "packages", name, "released.json");
  if (!existsSync(path)) return ["released.json is missing"];
  const record = json(path);
  const { version } = json(join(root, "packages", name, "package.json"));
  if (record.version !== version) return [`released.json is of ${record.version}, not of ${version}`];
  return Object.entries(record.files).filter(([file, hash]) => hash && sri(read(file)) !== hash).map(([file]) => file);
}

/* ---- What the working tree has and the release does not ------------------- */

/** The files an export points at, whether it is a path or an object of conditions ({ types, default }). */
const targetsOf = (value) => (typeof value === "string" ? [value] : value ? Object.values(value).flatMap(targetsOf) : []);
/** The export that answers `./x` (its key), and what its `*` stands for. */
function exportOf(keys, subpath) {
  if (keys.includes(subpath)) return { key: subpath, star: "" };
  for (const key of keys.filter((k) => k.includes("*")).sort((a, b) => b.length - a.length)) {
    const [head, tail] = key.split("*");
    if (subpath.length > head.length + tail.length && subpath.startsWith(head) && subpath.endsWith(tail)) return { key, star: subpath.slice(head.length, subpath.length - tail.length) };
  }
  return null;
}

export function readReleases(root) {
  const packages = {};
  for (const name of PUBLISHED) {
    const dir = join(root, "packages", name);
    if (!existsSync(join(dir, "released.json"))) continue;
    const shipped = existsSync(join(dir, "pack-files.txt")) ? linesOf(join(dir, "pack-files.txt")) : [];
    packages[name] = { ...json(join(dir, "released.json")), shipped: new Set(shipped), now: json(join(dir, "package.json")).exports ?? {}, built: BASE.includes(name) ? namesOf(join(dir, "dist")) : [] };
  }
  if (!Object.keys(packages).length) return null;
  const known = new Set(Object.values(packages).flatMap((p) => p.names));
  const fresh = Object.values(packages).flatMap((p) => p.built).filter((n) => !known.has(n.name));
  const has = (name, file) => !packages[name] || Object.hasOwn(packages[name].files, file);
  return {
    packages,
    fresh,
    /** Is `file` (a path of the tarball) in the last release? A package with no record is not judged. */
    has,
    /** The hash npm's file has, or undefined: the record is of another version, or lacks the file. */
    integrityOf: (name, version, file) => (packages[name]?.version === version ? packages[name].files[file] || undefined : undefined),
  };
}

const CDN_URL = /https:\/\/cdn\.jsdelivr\.net\/npm\/@luz-ds\/([a-z]+)@(\d[0-9A-Za-z.+-]*)\/([\w./-]*\w)/g;
const SPECIFIER = /@luz-ds\/([a-z]+)(?:@[0-9A-Za-z.+-]+)?\/([\w./-]*\w)/g;
const decode = (text) => text.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** What `html` and the `files` of a page's front matter name and the last release lacks, as an author writes it. */
export function unreleasedIn(releases, html, files = "") {
  const found = new Set();
  const sheets = new Set();
  const file = (name, path) => {
    if (releases.has(name, path) || !releases.packages[name].shipped.has(path)) return;
    const short = path.replace(/^dist\//, "").replace(/\.min\.(css|js)$/, ".$1");
    sheets.add(short);
    found.add(`@luz-ds/${name}/${short}`);
  };
  for (const entry of files.split(/[;,]/).map((f) => f.trim()).filter(Boolean)) for (const name of Object.keys(releases.packages)) file(name, `dist/${entry}`);
  for (const [, name, sub] of html.matchAll(SPECIFIER)) {
    const pkg = releases.packages[name];
    if (!pkg) continue;
    if (pkg.shipped.has(sub)) {
      file(name, sub); // a path of the tarball: a CDN URL, or node_modules
      continue;
    }
    const now = typeof pkg.now === "object" ? exportOf(Object.keys(pkg.now), `./${sub}`) : null;
    if (!now) continue;
    const targets = targetsOf(pkg.now[now.key]).filter((t) => !t.endsWith(".d.ts")).map((t) => t.replace(/^\.\//, "").replaceAll("*", now.star));
    if (!targets.some((t) => pkg.shipped.has(t))) continue; // a name in prose, such as components/x
    targets.forEach((t) => file(name, t));
    if (targets.every((t) => releases.has(name, t)) && !exportOf(pkg.exports, `./${sub}`)) found.add(`@luz-ds/${name}/${sub}`);
  }
  // A table of exports: the package in a cell and the subpath in another of the same row
  for (const [row] of html.matchAll(/<tr>[\s\S]*?<\/tr>/g)) {
    const name = /<code>@luz-ds\/([a-z]+)<\/code>/.exec(row)?.[1];
    const pkg = releases.packages[name];
    if (pkg) for (const [, key] of row.matchAll(/<code>(\.\/[^<]+)<\/code>/g)) if (Object.hasOwn(pkg.now, key) && !pkg.exports.includes(key)) found.add(`@luz-ds/${name}/${key.slice(2)}`);
  }
  // A new class, element, property or attribute the code of the page writes, unless the file it lives in is named already.
  // A property counts in a block of code only: in a sentence it says how a component is built, not what a reader writes
  if (releases.fresh.length) {
    const codeOf = (tags) => [...html.matchAll(new RegExp(`<(${tags})\\b[^>]*>([\\s\\S]*?)</\\1>`, "g"))].map((m) => decode(m[2])).join("\n");
    const [blocks, code] = [codeOf("pre"), codeOf("pre|code")];
    for (const { name, files: from } of releases.fresh) {
      if (from?.length && from.every((f) => sheets.has(f))) continue;
      const [, tag, attribute] = /^<(\S+) (\S+)>$/.exec(name) ?? [];
      if (attribute) {
        // In the tag, or alone in a code of the page of its element: many elements share a word such as "label"
        const alone = new RegExp(`^${attribute}(?:=|$)`, "m").test(code) && code.includes(`<${tag}`);
        if (alone || new RegExp(`<${tag}\\s[^>]*(?<![\\w-])${attribute}(?![\\w-])`).test(code)) found.add(name);
        continue;
      }
      if (new RegExp(`(?<![\\w-])${escapeRe(name.replace(/^[.<]|>$/g, ""))}(?![\\w-])`).test(name.startsWith("--") ? blocks : code)) found.add(name);
    }
  }
  return [...found].sort();
}

const cache = new WeakMap();
/** The releases of a site, read once per scan. */
function releasesOf(site) {
  const base = site.base ?? site;
  if (!cache.has(base)) cache.set(base, readReleases(base.repoRoot));
  return cache.get(base);
}

/** The English page decides in every language: a translation has the same code. */
export function notOnNpm(site, page) {
  const releases = releasesOf(site);
  const english = page.english ?? page;
  return releases ? unreleasedIn(releases, english.body, english.meta.files) : [];
}

/* ---- The CDN URLs no notice covers ---------------------------------------- */

const TEXT = /\.(?:html|md|json|tpl)$/;
function filesUnder(path) {
  if (!existsSync(path)) return [];
  return readdirSync(path, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? filesUnder(join(path, e.name)) : e.isFile() && TEXT.test(e.name) ? [join(path, e.name)] : []));
}

export function cdnProblems(root) {
  const releases = readReleases(root);
  if (!releases) return [];
  const markdown = ["README.md", "SECURITY.md", "dev/QUICK-REFERENCE.md", ...PUBLISHED.map((name) => `packages/${name}/README.md`)].map((f) => join(root, f)).filter((f) => existsSync(f));
  // A page of the docs gets its notice from the generator, and the skill is released with the files it links: both may name a file of the next release
  const sources = [
    ...["apps/docs/pages", "apps/docs/i18n", "packages/ai/skills", "packages/ai/src"].flatMap((dir) => filesUnder(join(root, dir))).map((path) => ({ path, next: true })),
    ...["apps/landing", "apps/site"].flatMap((dir) => filesUnder(join(root, dir))).concat(markdown).map((path) => ({ path, next: false })),
  ];
  const problems = [];
  for (const { path, next } of sources) {
    readFileSync(path, "utf-8").split("\n").forEach((line, i) => {
      for (const [url, name, version, file] of line.replaceAll("{{version}}", releases.packages.core?.version ?? "{{version}}").matchAll(CDN_URL)) {
        const pkg = releases.packages[name];
        // Another version is release-sync.js's matter (releaseDrift)
        if (!pkg || pkg.version !== version || releases.has(name, file)) continue;
        const where = `${relative(root, path).split(sep).join("/")}:${i + 1}: ${url}`;
        if (!pkg.shipped.has(file)) problems.push(`${where} is not a file of @luz-ds/${name}`);
        else if (!next) problems.push(`${where} is not on npm yet, and this file has no notice: name it as an import (@luz-ds/${name}/…) or link its page of the docs`);
      }
    });
  }
  return problems;
}
