/**
 * LUZ check: one version for tokens, core and catalog, which are released together and tested only together
 * (their peer ranges accept older ones, so an install says nothing).
 *
 *   load/versions   two of the three are at different versions (a warning)
 *
 * What is read, offline: the versions in the CDN addresses of a page (its `<link>`, its `<script>` and the `@import`s
 * of its `<style>`), at the first that is not the one before it; and, once a run, the packages of node_modules that a
 * checked file sees or, with none of them installed, the ranges of the package.json of the working directory.
 * A range counts as its lowest version; one with no version (`latest`, `workspace:*`) says nothing.
 */
import { join } from "node:path";
import { finding } from "../report.js";
import { readLimited } from "../walk.js";
import { importsOf } from "./load.js";

const ADDRESS = /\/\/[^\s"']{1,200}?@luz-ds\/(tokens|core|catalog)@(\d{1,6}\.\d{1,6}\.\d{1,6}[0-9A-Za-z.+-]{0,24})(?=\/|$)/;
const LOWEST = /^[\^~>=v\s]{0,4}(\d{1,6}\.\d{1,6}\.\d{1,6}[0-9A-Za-z.+-]{0,24})(?=\s|$)/;
const PACKAGES = ["tokens", "core", "catalog"];

/** The first two packages at different versions of [{ name, version }], as the variables of the message, or null. */
function mismatch(list) {
  const [first] = list;
  const other = list.find((entry) => entry.version !== first.version);
  return other === undefined ? null : { package: other.name, version: other.version, other: first.name, expected: first.version };
}

/** The finding of one page, or none. */
export function pageVersions({ file, records }) {
  const seen = [];
  for (const record of records) {
    const url = record.name === "link" ? record.attrs.get("href")?.value : record.name === "script" ? record.attrs.get("src")?.value : undefined;
    const urls = url !== undefined ? [url] : record.name === "style" && record.text ? importsOf(record.text) : [];
    for (const address of urls) {
      const named = ADDRESS.exec(address);
      if (named === null) continue;
      seen.push({ name: named[1], version: named[2] });
      const vars = mismatch(seen);
      if (vars !== null) return [finding("load/versions", { file, line: record.line, column: record.column, vars })];
    }
  }
  return [];
}

/** The finding of the project, or none. `worlds` are the facts of the folders of the run, each with the file that asked for it. */
export function projectVersions({ worlds, cwd }) {
  let installed = false;
  for (const { world, file } of worlds) {
    const list = world.packages.filter((entry) => entry.source === "node_modules").map((entry) => ({ name: entry.package.slice("@luz-ds/".length), version: entry.version }));
    if (list.length === 0) continue;
    installed = true;
    const vars = mismatch(list);
    if (vars !== null) return [finding("load/versions", { file, vars })];
  }
  if (installed) return [];
  const read = readLimited(join(cwd, "package.json"), 1 << 18);
  if (read.reason !== undefined) return [];
  let manifest;
  try {
    manifest = JSON.parse(read.text);
  } catch {
    return [];
  }
  const ranges = { ...manifest?.peerDependencies, ...manifest?.devDependencies, ...manifest?.dependencies };
  const list = PACKAGES.map((name) => ({ name, version: LOWEST.exec(String(ranges[`@luz-ds/${name}`]))?.[1] })).filter((entry) => entry.version !== undefined);
  const vars = list.length ? mismatch(list) : null;
  return vars === null ? [] : [finding("load/versions", { file: "package.json", vars })];
}
