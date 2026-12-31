/**
 * LUZ — size budgets (PRINCIPLES.md §7, red line 17). Fails when a built
 * artifact is larger than its min+gzip `max` in budgets.json; warns when it
 * is above `ideal` or below `floor`. Run after `pnpm build`.
 *
 * A budget with a `glob` instead of a `file` applies to each file it
 * matches ("dir/**\/*.ext", or "dir/*.ext" for one folder): the docs pages,
 * each measured as raw bytes (`"compression": "none"`) in docs/, the Pages
 * build (`pnpm pages:build`; git-ignored output).
 * The file part of a glob may start with a list of prefixes
 * ("dir/{a,b}-*.ext": a list of names),
 * and a row may have an `except` glob, so a file is in one row only.
 *
 * @luz-ds/catalog has NO weight limit (PRINCIPLES.md red line 17, owner,
 * 2026-11-02): it has no bundle, and a site links only what it uses. Its
 * files are only reported, at the end ("catalog (no limit, reported)"),
 * never compared with a ceiling; the structural checks on its chunks
 * (SEC-CHUNK-1, SEC-CHUNK-2) still fail.
 *
 * A row with `"warn": true` (the docs pages, llms.txt and llms-full.txt, the
 * debug page; owner, 2026-11-02; core CSS and core conditional CSS; owner,
 * 2026-12-31) is a warning: over its `max` it prints "!" and never fails. Its
 * numbers stay as the targets to optimise; nothing is raised or deleted. The
 * rows of tokens, core's scripts and check stay hard.
 *
 * A `file` budget of a package that does not exist yet (no
 * packages/<name>/package.json) passes vacuously with a note; once the package
 * exists, a missing file fails ("run pnpm build first").
 *
 * Two more guards keep the ceiling honest:
 *   - each `max` equals the ceiling in the PRINCIPLES.md table (same order),
 *     which changes only with its own changeset, so budgets.json cannot be
 *     raised quietly;
 *   - every chunk a budgeted JS file imports lazily is budgeted too, and it
 *     imports no other file statically (catalog is not budgeted);
 *   - no published packages/*\/dist/*.min.js imports a bare specifier (an
 *     inlined or missing dependency would escape its budget);
 *   - the lazy chunks (SEC-CHUNK-1, SEC-CHUNK-2): every import() of a
 *     published .min.js names a string literal; every chunk (a file another
 *     one imports lazily, in any package, and catalog's search, consent,
 *     mode, timeline, embed, chart and sidebar) imports nothing, static or dynamic; catalog.min.js, the presence
 *     loader, has no static import, and its dynamic imports are exactly its
 *     chunks (the LOADERS map) (a file that is a loader may import its own
 *     chunks, lazily, and nothing else).
 *
 * Usage: node scripts/check-size.js
 */
import { readFileSync, readdirSync, existsSync } from "fs";
import { gzipSync } from "zlib";
import { dirname, relative, resolve } from "path";
import { fileURLToPath } from "url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const { budgets } = JSON.parse(readFileSync(resolve(root, "budgets.json"), "utf-8"));

let failed = false;
const kB = (bytes) => `${(bytes / 1024).toFixed(2)} kB`;

// --- The ceilings are the ones in PRINCIPLES.md ---
const principles = readFileSync(resolve(root, "PRINCIPLES.md"), "utf-8").split("\n");
const header = principles.findIndex((line) => /^\|\s*Artifact\s*\|.*\|\s*Ceiling\s*\|$/.test(line));
const rows = principles
  .slice(header + 2)
  .filter((line, i, all) => all.slice(0, i + 1).every((l) => l.startsWith("|")))
  .map((line) => line.split("|").slice(1, -1).map((cell) => cell.trim()));
if (header === -1 || rows.length !== budgets.length) {
  console.error(`✗ PRINCIPLES.md budget table has ${rows.length} rows, budgets.json ${budgets.length}: keep them in step`);
  failed = true;
} else {
  rows.forEach((cells, i) => {
    const ceiling = Math.round(parseFloat(cells.at(-1)) * 1024);
    if (budgets[i].max !== ceiling) {
      console.error(`✗ ${budgets[i].name}: budgets.json max ${kB(budgets[i].max)} ≠ PRINCIPLES.md ceiling ${cells.at(-1)} (${cells[0]})`);
      failed = true;
    }
  });
}

// --- Every lazy chunk is budgeted ---
const budgeted = new Set(budgets.filter((b) => b.file).map((b) => resolve(root, b.file)));
for (const { file } of budgets.filter((b) => b.file?.endsWith(".js"))) {
  const path = resolve(root, file);
  if (!existsSync(path)) continue;
  const code = readFileSync(path, "utf-8");
  for (const [, from, bare] of code.matchAll(/(?:^|[;}\s])(?:import|export)\b[^"'();]*?\bfrom\s*["'](\.{1,2}\/[^"']+)["']|(?:^|[;}\s])import\s*["'](\.{1,2}\/[^"']+)["']/g)) {
    const file = from ?? bare;
    if (!budgeted.has(resolve(dirname(path), file))) {
      console.error(`✗ ${relative(root, path)} imports ${file} statically, which has no budget: bundle it into the budgeted file`);
      failed = true;
    }
  }
  for (const [, target] of code.matchAll(/import\(\s*["'](\.{1,2}\/[^"']+)["']\s*\)/g)) {
    const chunk = resolve(dirname(path), target);
    if (!budgeted.has(chunk)) {
      console.error(`✗ ${file} lazy-loads ${relative(root, chunk)}, which has no budget`);
      failed = true;
    }
  }
}

// --- No published .min.js imports another package (RL-1) ---
// A bare specifier ("@luz-ds/core/…", "lit") in a file a CDN serves would
// fail there, or pull in a dependency. Every packages/*/dist/*.min.js may
// import only its own relative files.
const SPECIFIERS = [
  /(?:^|[;}\s])(?:import|export)\b[^"'();]*?\bfrom\s*["']([^"']+)["']/g,
  /(?:^|[;}\s])import\s*["']([^"']+)["']/g,
  /\bimport\(\s*["']([^"']+)["']\s*\)/g,
];
// --- The lazy chunks (security.md, Phase F3) ---
// SEC-CHUNK-1: every import() names a string literal, never a URL built
// from the page. SEC-CHUNK-2: a chunk is one file that loads nothing (so
// one integrity hash covers it), and the loader loads exactly its chunks.
// These replace the "one self-contained file" rule of the phase 4 review
// (answer 5b), which a loader with chunks cannot keep.
const IMPORT_CALL = /\bimport\s*\(/g;
const LITERAL_IMPORT = /\bimport\s*\(\s*(["'])([^"'`]+)\1\s*\)/g;
const STATIC_IMPORT = /(?:^|[;}\s])(?:import\b(?!\s*[(.])|export\b[^"'();]*?\bfrom\b)/;
const LOADERS = {
  "packages/catalog/dist/catalog.min.js": ["./cookie-consent.min.js", "./theme-time.min.js", "./theme-time-bar.min.js", "./search.min.js", "./sidebar.min.js", "./timeline.min.js", "./embed.min.js", "./chart.min.js"],
};
const chunks = new Set(Object.entries(LOADERS).flatMap(([loader, targets]) => targets.map((t) => relative(root, resolve(root, dirname(loader), t)))));
const published = [];
for (const pkg of readdirSync(resolve(root, "packages"))) {
  const dist = resolve(root, "packages", pkg, "dist");
  if (!existsSync(dist)) continue;
  for (const name of readdirSync(dist).filter((f) => f.endsWith(".min.js"))) {
    const file = `packages/${pkg}/dist/${name}`;
    const code = readFileSync(resolve(root, file), "utf-8");
    published.push([file, code]);
    for (const [, , target] of code.matchAll(LITERAL_IMPORT)) {
      if (/^\.{1,2}\//.test(target)) chunks.add(relative(root, resolve(root, dirname(file), target)));
    }
  }
}
for (const [file, code] of published) {
  for (const specifier of SPECIFIERS.flatMap((re) => [...code.matchAll(re)].map((m) => m[1]))) {
    if (!/^\.{1,2}\//.test(specifier)) {
      console.error(`✗ ${file} imports "${specifier}": a published file imports only its own relative files (red line 1)`);
      failed = true;
    }
  }
  const calls = code.match(IMPORT_CALL)?.length ?? 0;
  const targets = [...code.matchAll(LITERAL_IMPORT)].map((m) => m[2]);
  if (calls !== targets.length) {
    console.error(`✗ ${file} has an import() whose argument is not a string literal: a lazy chunk is named, never built (SEC-CHUNK-1)`);
    failed = true;
  }
  // A chunk that is itself a loader (globe.js) answers to the loader's rules below
  if (chunks.has(file) && !LOADERS[file] && (calls || STATIC_IMPORT.test(code))) {
    console.error(`✗ ${file} is a lazy chunk and imports a file: a chunk imports nothing, static or dynamic (SEC-CHUNK-2)`);
    failed = true;
  }
  // A catalog script that is neither the loader nor a chunk (theme-time-boot, a <head> script) imports nothing:
  // it had a budget row, and with the rows gone this keeps its structural rule (SEC-CHUNK-2)
  if (file.startsWith("packages/catalog/dist/") && !LOADERS[file] && !chunks.has(file) && (calls || STATIC_IMPORT.test(code))) {
    console.error(`✗ ${file} is a catalog script that is neither the loader nor a lazy chunk, and it imports a file: it imports nothing (SEC-CHUNK-2)`);
    failed = true;
  }
  const expected = LOADERS[file];
  if (expected) {
    if (STATIC_IMPORT.test(code)) {
      console.error(`✗ ${file} has a static import: the loader imports its chunks lazily, and nothing else (SEC-CHUNK-2)`);
      failed = true;
    }
    for (const target of new Set(targets)) {
      if (!expected.includes(target)) {
        console.error(`✗ ${file} imports ${target}: the loader imports only ${expected.join(" and ")} (SEC-CHUNK-1)`);
        failed = true;
      }
    }
    for (const target of expected.filter((t) => !targets.includes(t))) {
      console.error(`✗ ${file} does not import ${target}: the loader must load each of its chunks (SEC-CHUNK-1)`);
      failed = true;
    }
  }
}

/**
 * Files matched by "dir/**\/*.ext" (any depth) or "dir/*.ext" (that folder only; `ext` may be `.min.css`),
 * repo-relative, sorted. The file part may start with a list of prefixes, "dir/{a,b}-*.ext": the files
 * named "a-…" or "b-…" (a family of files), or
 * `dir/{a-*,b}.ext`: named "a-…" or exactly "b.ext" (a list of exact names).
 */
function globFiles(glob) {
  // "dir/{a-*,b,c}.ext": files named "a-…", "b.ext" or "c.ext"
  const list = /^(.*?)\/\{([a-z*,-]+)\}(\.[a-z.]+)$/.exec(glob);
  if (list) {
    const [, folder, names, suffix] = list;
    const items = names.split(",");
    if (!existsSync(resolve(root, folder))) return [];
    return readdirSync(resolve(root, folder))
      .filter((f) => f.endsWith(suffix) && items.some((i) => (i.endsWith("-*") ? f.startsWith(i.slice(0, -1)) : f === `${i}${suffix}`)))
      .map((f) => `${folder}/${f}`)
      .sort();
  }
  const [dir, deep, prefixes, ext] = /^(.*?)\/(\*\*\/)?(?:\{([a-z,]+)\}-)?\*(\.[a-z.]+)$/.exec(glob)?.slice(1) ?? [];
  if (!dir) throw new Error(`unsupported glob ${glob}: use "dir/**/*.ext", "dir/*.ext" or "dir/{a,b}-*.ext"`);
  const starts = prefixes?.split(",").map((p) => `${p}-`);
  const out = [];
  const walk = (d) => {
    if (!existsSync(resolve(root, d))) return;
    for (const entry of readdirSync(resolve(root, d), { withFileTypes: true })) {
      const p = `${d}/${entry.name}`;
      if (entry.isDirectory()) {
        if (deep) walk(p);
      } else if (entry.name.endsWith(ext) && (!starts || starts.some((start) => entry.name.startsWith(start)))) out.push(p);
    }
  };
  walk(dir);
  return out.sort();
}

/** The files a budget row measures: its glob, less its `except` glob (one file is in one row). */
const rowFiles = ({ glob, except }) => {
  const skip = new Set(except ? globFiles(except) : []);
  return globFiles(glob).filter((f) => !skip.has(f));
};

const sizeOf = (path, compression) => (compression === "none" ? readFileSync(path).length : gzipSync(readFileSync(path), { level: 9 }).length);

for (const { name, glob, except, compression, floor, ideal, max, warn } of budgets.filter((b) => b.glob)) {
  const sizes = rowFiles({ glob, except }).map((f) => [f, sizeOf(resolve(root, f), compression)]).sort((a, b) => b[1] - a[1]);
  if (!sizes.length) {
    console.error(`✗ ${name}: nothing matches ${glob} — run ${glob.startsWith("packages/") ? "pnpm build" : "pnpm pages:build"} first`);
    failed = true;
    continue;
  }
  const over = sizes.filter(([, size]) => size > max);
  for (const [f, size] of over) {
    if (warn) {
      console.warn(`! ${name}: ${f} ${kB(size)} (max ${kB(max)}) — over its ceiling (warning, to optimise): ${f.endsWith(".html") ? "split the page" : "make it smaller"}, never raise it`);
      continue;
    }
    console.error(`✗ ${name}: ${f} ${kB(size)} (max ${kB(max)}) — over the ceiling: ${f.endsWith(".html") ? "split the page" : "make it smaller"}, never raise it`);
    failed = true;
  }
  const [largest, size] = sizes[0];
  const line = `${name}: ${sizes.length} files, largest ${largest} ${kB(size)} (max ${kB(max)})`;
  if (over.length) continue;
  if (ideal && size > ideal) console.warn(`! ${line} — above the ideal ${kB(ideal)}`);
  else if (floor && size < floor) console.warn(`! ${line} — below ${kB(floor)}`);
  else console.log(`✓ ${line}`);
}

for (const { name, file, floor, ideal, max, warn } of budgets.filter((b) => b.file)) {
  const path = resolve(root, file);
  // A package that is not created yet has nothing to measure: its row passes
  // vacuously, with a note, until packages/<name>/package.json exists. From
  // then on a missing file is a failure like any other (the row is not weakened).
  const pkg = /^packages\/([^/]+)\//.exec(file)?.[1];
  if (pkg && !existsSync(resolve(root, "packages", pkg, "package.json"))) {
    console.log(`- ${name}: packages/${pkg} has no package.json yet, not measured`);
    continue;
  }
  if (!existsSync(path)) {
    console.error(`✗ ${name}: ${file} not found — run pnpm build first`);
    failed = true;
    continue;
  }
  const size = gzipSync(readFileSync(path), { level: 9 }).length;
  const line = `${name}: ${kB(size)} (max ${kB(max)})`;
  if (size > max && warn) {
    console.warn(`! ${line} — over its ceiling (warning, to optimise): give the reason in the changeset`);
  } else if (size > max) {
    console.error(`✗ ${line} — over the ceiling: optimise or remove, never raise it`);
    failed = true;
  } else if (ideal && size > ideal) {
    console.warn(`! ${line} — above the ideal ${kB(ideal)}, review before adding more`);
  } else if (floor && size < floor) {
    console.warn(`! ${line} — below ${kB(floor)}, a theme or scale is probably missing`);
  } else {
    console.log(`✓ ${line}`);
  }
}

// --- catalog (no limit, reported) ---
// @luz-ds/catalog has no weight limit (PRINCIPLES.md red line 17, 2026-11-02):
// no ceiling, no ideal, no failure. The sizes are printed so growth stays visible.
const catalogDist = "packages/catalog/dist";
if (existsSync(resolve(root, catalogDist))) {
  const files = [
    ...readdirSync(resolve(root, catalogDist)).filter((f) => f.endsWith(".min.js")).map((f) => `${catalogDist}/${f}`),
    ...globFiles(`${catalogDist}/components/*.min.css`),
  ];
  const sizes = files.map((f) => [f, sizeOf(resolve(root, f))]).sort((a, b) => b[1] - a[1]);
  const total = sizes.reduce((sum, [, size]) => sum + size, 0);
  console.log(`\ncatalog (no limit, reported): ${sizes.length} files, ${kB(total)} min+gzip in all`);
  for (const [f, size] of sizes) console.log(`  ${kB(size).padStart(9)}  ${relative(catalogDist, f)}`);
} else {
  console.log("- catalog (no limit, reported): packages/catalog/dist not built, not measured");
}
process.exit(failed ? 1 : 0);
