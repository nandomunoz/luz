/**
 * The table of "LUZ in an app" (apps/docs/pages/get-started/app.html): a row per JavaScript module of core and catalog,
 * and what an app does with it. Read by tests/app-page.test.js (the rows are the exports) and by tests/app-modules.spec.js
 * (each row is true in a browser).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { columnOf, readPage, repo, tablesOf } from "./page-facts.js";

export const ALONE = "Works by itself";
export const START = "Start it after each render";
export const NEVER = "Not needed";

/** `{ "@luz-ds/core/tabs": "Start it after each render", … }`, as the page says it. */
export function appTable() {
  const table = tablesOf(readPage("get-started/app.html").body).find((t) => columnOf(t, /^module/i) >= 0);
  if (!table) throw new Error("get-started/app.html has no table with a Module column");
  const [module, what] = [columnOf(table, /^module/i), columnOf(table, /^in an app/i)];
  return Object.fromEntries(table.rows.map((row) => [row.cells[module].codes[0], row.cells[what].text.trim()]));
}

/** The code block that keeps the color of the browser in step with the mode. */
export const colorCode = () => blocksOf(readPage("get-started/app.html").body)["code-app-color"];

/** `{ id: code }` of the code blocks of a page, as a reader copies them. */
export const blocksOf = (body) => Object.fromEntries([...body.matchAll(/<code id="(code-[^"]+)">([\s\S]*?)<\/code>/g)].map(([, id, code]) => [id, code.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&")]));

/** Every module someone imports by name: an export that is a script, without the minified twins and the language files. */
export function modules() {
  return ["core", "catalog"].flatMap((name) => {
    const { exports } = JSON.parse(readFileSync(join(repo, "packages", name, "package.json"), "utf-8"));
    return Object.entries(exports)
      .filter(([key, entry]) => /\.js$/.test(entry.default ?? entry) && !/\.js$|\*/.test(key))
      .map(([key]) => `@luz-ds/${name}${key.slice(1)}`);
  });
}
