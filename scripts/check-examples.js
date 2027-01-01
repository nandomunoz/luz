/**
 * LUZ: the starters of examples/ (Astro, Vue, React), built and opened with the packages of this commit.
 * The guide "With a bundler or framework" shows their files, so a green run means the guide works.
 *
 * For each starter, in a temporary copy:
 *   1. `npm ci` from its lockfile, then the tarballs of this commit over the released @luz-ds packages;
 *   2. every direct dependency has an accepted licence (checkNpmFolder);
 *   3. `npm run check` (the types) and `npm run build`;
 *   4. the built page in Chromium: no error, the tokens and core apply, the CSS of the starter wins, the color mode is
 *      set by the script of the head before any module runs and is remembered, axe finds nothing in light and dark; and
 *      in an app, the tabs, the form and the dialog, which the framework writes after LUZ has started.
 *
 * Needs the packages built (`pnpm build`), Chromium (`pnpm test:ui:install`) and the npm registry. It runs in
 * .github/workflows/examples.yml. Dependency scripts never run (--ignore-scripts).
 *
 * Usage: node scripts/check-examples.js [astro] [vue] [react] [--keep]
 *   --keep   leave the temporary folder in place and print its path
 */
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { basename, dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "@playwright/test";
import { checkNpmFolder } from "./check-license.js";
import { PACKAGES } from "./luz-packages.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const names = args.filter((arg) => !arg.startsWith("--"));
const all = readdirSync(join(root, "examples"), { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
const unknown = names.filter((name) => !all.includes(name));
if (unknown.length) {
  console.error(`✗ no such example: ${unknown.join(", ")}. There is ${all.join(", ")}.`);
  process.exit(1);
}
for (const name of PACKAGES) {
  if (!existsSync(join(root, "packages", name, "dist"))) {
    console.error(`✗ packages/${name}/dist is missing: run "pnpm build" first`);
    process.exit(1);
  }
}

let failed = 0;
const check = (name, ok, detail = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "✓" : "✗"} ${name}${!ok && detail ? `\n    ${String(detail).trim().replace(/\n/g, "\n    ")}` : ""}`);
  return ok;
};

// npm is npm.cmd on Windows, which only a shell starts. Every argument is written in this file or is a path under `work`
const npm = (cwd, ...argv) => {
  const options = { cwd, encoding: "utf-8" };
  const run = process.platform === "win32" ? spawnSync(["npm", ...argv].join(" "), { ...options, shell: true }) : spawnSync("npm", argv, options);
  return { ok: run.status === 0, text: `${run.stdout ?? ""}${run.stderr ?? ""}${run.error ?? ""}` };
};

const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".woff2": "font/woff2", ".svg": "image/svg+xml" };
async function serve(dir) {
  const server = createServer((request, response) => {
    let file = join(dir, decodeURIComponent(new URL(request.url, "http://localhost").pathname));
    if (file.endsWith(sep)) file = join(file, "index.html");
    if (!file.startsWith(dir + sep) || !existsSync(file) || !statSync(file).isFile()) return response.writeHead(404).end();
    response.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" }).end(readFileSync(file));
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() };
}

const axe = async (page) => (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`).join("\n");

/** What every starter must show. */
async function look(name, browser, url) {
  const context = await browser.newContext({ colorScheme: "dark", reducedMotion: "reduce" });
  const page = await context.newPage();
  const errors = [];
  page.on("console", (message) => ["error", "warning"].includes(message.type()) && errors.push(message.text()));
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("response", (response) => response.status() >= 400 && !response.url().endsWith("/favicon.ico") && errors.push(`${response.status()} ${response.url()}`));

  // The modules held back: what the script of the head does on its own
  await page.route("**/*.js", (route) => route.abort());
  await page.goto(url);
  const first = await page.evaluate(() => document.documentElement.dataset.mode);
  check(`${name}: the script of the head sets the color mode with no module loaded`, first === "dark", `data-mode is ${first}`);
  await page.unroute("**/*.js");
  errors.length = 0;

  await page.goto(url);
  const mode = page.getByRole("button", { name: "Color mode: Auto" });
  await mode.waitFor();
  const seen = await page.evaluate(() => {
    const resolved = (property, value) => {
      const probe = document.createElement("span");
      probe.style.setProperty(property, value);
      document.body.append(probe);
      const found = getComputedStyle(probe).getPropertyValue(property);
      probe.remove();
      return found;
    };
    const primary = document.querySelector(".luz-btn--primary");
    const html = getComputedStyle(document.documentElement);
    return {
      button: getComputedStyle(primary).backgroundColor,
      fill: resolved("background-color", "var(--luz-brand-fill)"),
      base: html.getPropertyValue("--luz-type-base").trim(),
      fonts: [...document.fonts].some((face) => /ET ?Book/i.test(face.family)),
    };
  });
  check(`${name}: a button of core is painted with the token`, seen.button === seen.fill && seen.fill !== "rgba(0, 0, 0, 0)", JSON.stringify(seen));
  check(`${name}: the CSS of the starter, outside any layer, wins over LUZ`, seen.base === "1.125rem", seen.base);
  check(`${name}: the font of the tokens is there`, seen.fonts);
  const dark = await axe(page);
  check(`${name}: axe finds nothing in dark`, !dark, dark);

  await mode.click();
  await page.reload();
  await page.getByRole("button", { name: "Color mode: Light" }).waitFor();
  check(`${name}: the chosen mode is remembered`, (await page.evaluate(() => document.documentElement.dataset.mode)) === "light");
  const light = await axe(page);
  check(`${name}: axe finds nothing in light`, !light, light);

  if (await page.locator(".luz-tabs").count()) await app(name, page);
  check(`${name}: no error in the console and no failed request`, !errors.length, errors.join("\n"));
  await context.close();
}

/** What the framework writes after LUZ has started, in the two apps. */
async function app(name, page) {
  const panel = page.locator("#danger");
  const first = await panel.isVisible();
  await page.getByRole("tab", { name: "Details" }).focus();
  await page.keyboard.press("ArrowRight");
  check(`${name}: the tabs work with the keyboard`, !first && (await panel.isVisible()) && !(await page.locator("#details").isVisible()));

  await page.getByRole("button", { name: "Delete project" }).click();
  const dialog = page.getByRole("dialog", { name: "Delete this project?" });
  const open = await dialog.isVisible();
  const inDialog = await axe(page);
  check(`${name}: axe finds nothing in the open dialog`, !inDialog, inDialog);
  await page.keyboard.press("Escape");
  const back = await page.evaluate(() => document.activeElement?.textContent.trim());
  check(`${name}: the dialog opens, closes with Escape and gives the focus back`, open && !(await dialog.isVisible()) && back === "Delete project", `focus on ${back}`);

  // A render of the framework after that leaves the tabs as they are
  await page.getByRole("tab", { name: "Details" }).click();
  await page.getByLabel("Project name").fill("Vejer");
  await page.getByRole("button", { name: "Save changes" }).click();
  await page.getByText("Saved: Vejer").waitFor();
  check(`${name}: the tabs stay as they are when the framework renders again`, (await page.getByRole("tab", { selected: true }).textContent()) === "Details" && !(await panel.isVisible()));
}

const work = mkdtempSync(join(tmpdir(), "luz-examples-"));
const packs = join(work, "packs");
mkdirSync(packs);
const browser = await chromium.launch();
try {
  for (const name of PACKAGES) {
    const packed = npm(join(root, "packages", name), "pack", "--ignore-scripts", "--pack-destination", packs);
    if (!packed.ok) throw new Error(packed.text);
  }
  const tarballs = readdirSync(packs).map((file) => join(packs, file));

  for (const name of names.length ? names : all) {
    console.log(`\n${name}`);
    const dir = join(work, name);
    cpSync(join(root, "examples", name), dir, { recursive: true, filter: (from) => !["node_modules", "dist", ".astro"].includes(basename(from)) });
    const locked = npm(dir, "ci", "--ignore-scripts", "--no-audit", "--no-fund");
    if (!check(`${name}: npm ci`, locked.ok, locked.text)) continue;
    const over = npm(dir, "install", "--no-save", "--no-package-lock", "--ignore-scripts", "--no-audit", "--no-fund", ...tarballs);
    if (!check(`${name}: the packages of this commit install over the released ones`, over.ok, over.text)) continue;
    const licences = checkNpmFolder(dir);
    check(`${name}: licences`, !licences.length, licences.join("\n"));
    const types = npm(dir, "run", "check");
    check(`${name}: the types`, types.ok, types.text);
    const built = npm(dir, "run", "build");
    if (!check(`${name}: the build`, built.ok, built.text)) continue;
    const server = await serve(join(dir, "dist"));
    try {
      await look(name, browser, server.url);
    } catch (error) {
      check(`${name}: the page in Chromium`, false, error.message);
    } finally {
      server.close();
    }
  }
} finally {
  await browser.close();
  if (args.includes("--keep")) console.log(`\nKept: ${work}`);
  else rmSync(work, { recursive: true, force: true, maxRetries: 3 });
}
console.log(failed ? `\n${failed} failed` : "\nThe starters build and work with the packages of this commit");
process.exit(failed ? 1 : 0);
