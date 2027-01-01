/**
 * The docs do not teach what npm does not have (scripts/released.js).
 *
 * The site deploys on every push to main and npm gets a release later. `packages/<name>/released.json` is the record
 * of the last release: its files, with the hash npm serves, its exports and its names. A page that teaches more than
 * that says so by itself, and the hash of a CDN tag is the one of the released file, never the one of this build.
 */
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { renderLlmsFull, renderLlmsTxt, renderPageMarkdown } from "../scripts/docs-site/ai.js";
import { localize } from "../scripts/docs-site/docs-i18n.js";
import { renderPage, scanSite } from "../scripts/docs-site/site.js";
import { PUBLISHED } from "../scripts/luz-packages.js";
import { cdnProblems, notOnNpm, readReleases, releaseMismatch, unreleasedIn, writeReleased } from "../scripts/released.js";

const repo = fileURLToPath(new URL("../", import.meta.url));
const json = (path) => JSON.parse(readFileSync(path, "utf-8"));
const sri = (text) => `sha384-${createHash("sha384").update(text).digest("base64")}`;
const CDN = "https://cdn.jsdelivr.net/npm/@luz-ds";

/* ---- A repository of one package, one release behind ---------------------- */

let root;
const put = (path, text) => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), typeof text === "string" ? text : JSON.stringify(text));
};
const classes = (...names) => ({ classes: names.map((name) => ({ name, defined: true, files: [`components/${name.replace(/^luz-|--.*$/g, "")}.css`] })), properties: [{ name: "--luz-old" }], hooks: ["data-luz-old"] });
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "luz-released-"));
  // The CSS exports are objects of conditions in one form and paths in the other: both are read
  put("packages/catalog/package.json", { name: "@luz-ds/catalog", version: "0.1.0", exports: { "./components/*": { types: "./dist/css.d.ts", default: "./dist/components/*" }, "./catalog": "./dist/catalog.js" } });
  put("packages/catalog/pack-files.txt", "LICENSE\ndist/catalog.js\ndist/components/box.css\ndist/components/box.min.css\npackage.json\n");
  put("packages/catalog/dist/catalog.js", "export {}");
  put("packages/catalog/dist/components/box.css", ".luz-box { color: red }");
  put("packages/catalog/dist/components/box.min.css", ".luz-box{color:red}");
  put("packages/catalog/dist/classes.json", classes("luz-box"));
  put("packages/catalog/dist/custom-elements.json", { modules: [{ declarations: [{ tagName: "luz-box" }] }] });
  writeReleased(root);
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

/** What main gets after the release: a new component, a new class of the old one, a new theme-like folder. */
function moveOn() {
  put("packages/catalog/package.json", { name: "@luz-ds/catalog", version: "0.1.0", exports: { "./components/*": { types: "./dist/css.d.ts", default: "./dist/components/*" }, "./catalog": "./dist/catalog.js", "./extra": "./dist/catalog.js" } });
  put("packages/catalog/pack-files.txt", "LICENSE\ndist/catalog.js\ndist/components/box.css\ndist/components/box.min.css\ndist/components/tray.css\ndist/components/tray.min.css\npackage.json\n");
  put("packages/catalog/dist/components/box.min.css", ".luz-box{color:blue}");
  put("packages/catalog/dist/components/tray.css", ".luz-tray { color: red }");
  put("packages/catalog/dist/components/tray.min.css", ".luz-tray{color:red}");
  put("packages/catalog/dist/custom-elements.json", { modules: [{ declarations: [{ tagName: "luz-box", attributes: [{ name: "wide" }] }] }] });
  put("packages/catalog/dist/classes.json", { ...classes("luz-box", "luz-box--wide", "luz-tray"), properties: [{ name: "--luz-old" }, { name: "--luz-new" }], hooks: ["data-luz-old", "data-luz-new"] });
}

describe("the record of a release", () => {
  it("has the version, the exports, the names and every file of the tarball, with the hash of the ones a page loads from the CDN", () => {
    expect(json(join(root, "packages/catalog/released.json"))).toEqual({
      version: "0.1.0",
      exports: ["./components/*", "./catalog"],
      names: ["--luz-old", ".luz-box", "<luz-box>", "data-luz-old"],
      files: { LICENSE: "", "dist/catalog.js": sri("export {}"), "dist/components/box.css": sri(".luz-box { color: red }"), "dist/components/box.min.css": sri(".luz-box{color:red}"), "package.json": "" },
    });
  });

  it("is written when the version moves, and only then", () => {
    moveOn();
    expect(writeReleased(root)).toEqual([]);
    expect(readReleases(root).has("catalog", "dist/components/tray.css")).toBe(false);
    put("packages/catalog/package.json", { ...json(join(root, "packages/catalog/package.json")), version: "0.2.0" });
    expect(writeReleased(root)).toEqual(["packages/catalog/released.json"]);
    expect(readReleases(root).has("catalog", "dist/components/tray.css")).toBe(true);
  });

  it("tells a tarball with other bytes than the record, or a record of another version, before it is published", () => {
    const read = (file) => readFileSync(join(root, "packages/catalog", file));
    expect(releaseMismatch(root, "catalog", read)).toEqual([]);
    moveOn();
    expect(releaseMismatch(root, "catalog", read)).toEqual(["dist/components/box.min.css"]);
    put("packages/catalog/package.json", { version: "0.2.0" });
    expect(releaseMismatch(root, "catalog", read)).toEqual(["released.json is of 0.1.0, not of 0.2.0"]);
  });
});

describe("what a page teaches and the release lacks", () => {
  const missing = (html, files) => unreleasedIn(readReleases(root), html, files);

  it("is nothing for what the release has, whichever way it is named", () => {
    moveOn();
    const html = `<pre><code>&lt;link href=&quot;${CDN}/catalog@0.1.0/dist/components/box.min.css&quot;&gt; @luz-ds/catalog/components/box.css class=&quot;luz-box&quot; data-luz-old</code></pre> @luz-ds/catalog/components/x`;
    expect(missing(html, "components/box.css; .luz-box")).toEqual([]);
  });

  it.each([
    ["the files of its front matter", "", "components/tray.css; .luz-tray", ["@luz-ds/catalog/components/tray.css"]],
    ["a CDN URL", `&quot;${CDN}/catalog@0.1.0/dist/components/tray.min.css&quot;`, "", ["@luz-ds/catalog/components/tray.css"]],
    ["a path under node_modules", "/node_modules/@luz-ds/catalog/dist/components/tray.min.css", "", ["@luz-ds/catalog/components/tray.css"]],
    ["an import", "import &quot;@luz-ds/catalog/components/tray.css&quot;;", "", ["@luz-ds/catalog/components/tray.css"]],
    ["a new export of an old file", "@luz-ds/catalog/extra", "", ["@luz-ds/catalog/extra"]],
    ["a row of a table of exports", "<tr><td><code>@luz-ds/catalog</code></td><td><code>./extra</code></td></tr>", "", ["@luz-ds/catalog/extra"]],
    ["a new class of an old file", "<code>.luz-box--wide</code>", "", [".luz-box--wide"]],
    ["a new attribute of an element, in its tag", "<pre><code>&lt;luz-box id=&quot;a&quot; wide&gt;</code></pre>", "", ["<luz-box wide>"]],
    ["a new attribute", "<code>data-luz-new</code>", "", ["data-luz-new"]],
    ["a new property in a block of code", "<pre><code>--luz-new: 1px</code></pre>", "", ["--luz-new"]],
    ["the class of a file it does not link", "<pre><code>&lt;p class=&quot;luz-tray&quot;&gt;</code></pre>", "", [".luz-tray"]],
  ])("is found in %s", (_, html, files, want) => {
    moveOn();
    expect(missing(html, files)).toEqual(want);
  });

  it("leaves a new property out when a sentence says it: that is how a component is built, not what a reader writes", () => {
    moveOn();
    expect(missing("<p>The chevron is <code>--luz-new</code>.</p>")).toEqual([]);
  });
});

describe("cdnProblems", () => {
  const url = `${CDN}/catalog@0.1.0/dist/components/tray.min.css`;

  it("lets a page of the docs and the skill link a file of the next release: the page has its notice, and the skill is released with the file", () => {
    moveOn();
    put("apps/docs/pages/x.html", url);
    put("packages/ai/skills/luz/assets/facts.json", `"${url}"`);
    expect(cdnProblems(root)).toEqual([]);
  });

  it("fails on it in a README and on the home, which have no notice", () => {
    moveOn();
    put("README.md", `# x\n\n${url}\n`);
    put("apps/landing/index.html", url);
    expect(cdnProblems(root).map((p) => p.split(": ")[0])).toEqual(["apps/landing/index.html:1", "README.md:3"]);
  });

  it("fails on a file no version has, in a page of the docs too", () => {
    put("apps/docs/pages/x.html", `<p>\n${CDN}/catalog@0.1.0/dist/components/bx.min.css`);
    expect(cdnProblems(root)).toEqual([`apps/docs/pages/x.html:2: ${CDN}/catalog@0.1.0/dist/components/bx.min.css is not a file of @luz-ds/catalog`]);
  });
});

/* ---- This repository ------------------------------------------------------ */

describe("this repository", () => {
  const site = scanSite(join(repo, "apps/docs"));
  // Page by page and not buildSite(), which takes minutes on a laptop: the pages with a CDN URL or something npm lacks,
  // and of the others of catalog (their CDN tags are the generator's, one code for all) the first five
  const others = site.pages.filter((page) => page.meta.area === "catalog" && !notOnNpm(site, page).length).slice(0, 5);
  const looked = site.pages.filter((page) => notOnNpm(site, page).length || page.body.includes("cdn.jsdelivr.net") || page.meta.generate === "snippets" || others.includes(page));
  const views = [site, ...site.docsI18n.languages.map((language) => localize(site, language))];
  const rendered = new Map();
  beforeAll(() => {
    for (const view of views) for (const page of view.pages) if (looked.includes(page.english ?? page)) rendered.set(page.route, renderPage(page, view, { dev: true }));
  }, 120_000);
  const unescape = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

  it("has the record of every published package, at the version of its package.json, and no tarball ships it", () => {
    for (const name of PUBLISHED) {
      expect(json(join(repo, "packages", name, "released.json")).version, name).toBe(json(join(repo, "packages", name, "package.json")).version);
      expect(readFileSync(join(repo, "packages", name, "pack-files.txt"), "utf-8"), name).not.toContain("released.json");
    }
  });

  it("links no file of the CDN that npm lacks where nothing says so", () => {
    expect(cdnProblems(repo)).toEqual([]);
  });

  it("every page with a CDN URL npm does not have, or a component it lacks, has the notice, in its language; no other page has it", () => {
    const releases = readReleases(repo);
    let urls = 0;
    for (const page of looked) {
      const names = notOnNpm(site, page);
      for (const [prefix, title] of [["", "Not on npm yet:"], ["/es", "Todavía no está en npm:"]]) {
        const html = rendered.get(prefix + page.route);
        const notice = /<div class="luz-alert luz-alert--warning docs-release">[\s\S]*?\n {2}<\/div>/.exec(html)?.[0] ?? "";
        for (const [, name, version, file] of html.matchAll(/npm\/@luz-ds\/([a-z]+)@([\d.]+)\/([\w./-]*\w)/g)) {
          urls++;
          if (releases.packages[name].version === version && !releases.has(name, file)) expect(notice, `${prefix}${page.route}: ${file}`).not.toBe("");
        }
        if (!names.length) expect(notice, prefix + page.route).toBe("");
        else {
          expect(notice, prefix + page.route).toContain(title);
          for (const name of names) expect(unescape(notice)).toContain(name);
          expect(notice).not.toMatch(/<script|role=|hidden(?!=)/);
        }
      }
    }
    expect(urls).toBeGreaterThan(50);
  });

  it("gives the hash of the released file with every CDN tag of a file npm has: the hash of this build would make the browser block it", () => {
    const releases = readReleases(repo);
    let seen = 0;
    for (const [route, html] of rendered) {
      const code = unescape(html);
      for (const [, name, version, file, hash] of code.matchAll(/npm\/@luz-ds\/([a-z]+)@([\d.]+)\/([\w./-]*\w)"(?: integrity=|: )"(sha384-[A-Za-z0-9+/=]{64})"/g)) {
        if (!releases.has(name, file)) continue;
        seen++;
        expect(hash, `${route}: ${file}`).toBe(releases.integrityOf(name, version, file));
      }
    }
    expect(seen).toBeGreaterThan(50);
  });

  it("links in the snippets only files npm has", () => {
    const releases = readReleases(repo);
    const html = rendered.get("/docs/get-started/snippet/");
    for (const [, name, file] of html.matchAll(/npm\/@luz-ds\/([a-z]+)@[\d.]+\/([\w./-]*\w)/g)) expect(releases.has(name, file), file).toBe(true);
  });

  it("tells an agent the same: llms.txt, llms-full.txt and the Markdown of the page (red line 19)", () => {
    const [index, full] = [renderLlmsTxt(site), renderLlmsFull(site)];
    for (const page of site.pages) {
      const names = notOnNpm(site, page);
      const text = renderPageMarkdown(site, page);
      expect(text.includes("Not on npm yet:"), page.route).toBe(names.length > 0);
      for (const name of names) expect(text, page.route).toContain(`\`${name}\``);
      expect(index.split("\n").some((line) => line.includes("on npm yet") && line.split(": ")[1].slice(0, -1).split(", ").includes(page.meta.title)), page.route).toBe(names.length > 0);
      const entry = full.split("\n## ").find((part) => part.includes(`\nURL: ${page.route}\n`));
      if (entry) expect(entry.includes("Not on npm yet:"), page.route).toBe(names.length > 0);
    }
  });
});
