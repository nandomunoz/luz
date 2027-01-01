/**
 * LUZ docs site generator (scripts/docs-site): front matter, routes, relative
 * URLs per depth, includes and placeholders, the strict HTML reader, the link
 * check and the security rules of .claude/plans/docs-redesign/security.md
 * (SEC-PLG-*). The real site is checked too: it must build with no problem.
 */
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { decodeEntities, readHtml } from "../scripts/docs-site/html.js";
import { FITS_KINDS } from "../scripts/docs-site/kinds.js";
import { classesOf, findAll, hasClass, isInside, isLive, parse, query, queryAllLive, textOf } from "./helpers/html-dom.js";
import { PATTERN_AREAS } from "./helpers/package-areas.js";
import { quoted } from "./helpers/quoted-attributes.js";
import { levelPagesOf } from "./helpers/level-pages.js";
import { readIndex, search } from "../packages/catalog/src/search.js";
import {
  SEARCH_INDEX_ROUTE,
  buildSearchIndex,
  buildSite,
  checkLinks,
  currentOf,
  landingDocuments,
  MAX_ESSENTIALS,
  essentialsOf,
  readingOrder,
  escapeHtml,
  expand,
  indexData,
  indexEntries,
  markCurrent,
  parseFrontMatter,
  readInside,
  relativizeLinks,
  renderPage,
  renderToc,
  rootOf,
  routeOfPage,
  scanSite,
} from "../scripts/docs-site/site.js";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/* ---- Fixture sites ------------------------------------------------------ */

const temps = [];
afterEach(() => {
  for (const dir of temps.splice(0)) rmSync(dir, { recursive: true, force: true });
});

const PAGE = (title, body = "<p>Hello.</p>", extra = "") =>
  `<!-- luz:page\ntitle: ${title}\ndescription: About ${title}.\narea: components\n${extra}-->\n${body}\n`;

const LAYOUT = `<!DOCTYPE html>
<html lang="en">
<head>
  <title>{{title}}</title>
  <meta name="description" content="{{description}}">
</head>
<body>
  <!-- luz:include header -->
  <main id="main-content">
{{content}}
  </main>
</body>
</html>
`;

const HEADER = `<header id="site-header">
  <a class="brand" href="/">LUZ</a>
  <nav aria-label="Site">
    <a href="/">Home</a>
    <a href="/docs/">Docs</a>
  </nav>
</header>
`;

/** Write a docs folder: { "pages/index.html": "...", ... } plus defaults. */
function fixture(files = {}) {
  const repoRoot = mkdtempSync(join(tmpdir(), "luz-docs-site-"));
  temps.push(repoRoot);
  const docsDir = join(repoRoot, "apps/docs");
  const all = {
    "site.json": JSON.stringify({ areas: [{ id: "components", label: "Components", slug: "components" }] }),
    "_layouts/page.html": LAYOUT,
    "_partials/header.html": HEADER,
    "pages/index.html": PAGE("Home"),
    ...files,
  };
  for (const [path, text] of Object.entries(all)) {
    if (text === null) continue;
    mkdirSync(dirname(join(docsDir, path)), { recursive: true });
    writeFileSync(join(docsDir, path), text);
  }
  return { repoRoot, docsDir };
}

/* ---- Routes and URLs ---------------------------------------------------- */

describe("routes", () => {
  it("maps a page file to its route", () => {
    expect(routeOfPage("index.html")).toBe("/docs/");
    expect(routeOfPage("get-started.html")).toBe("/docs/get-started/");
    expect(routeOfPage("components/index.html")).toBe("/docs/components/");
    expect(routeOfPage("components/button.html")).toBe("/docs/components/button/");
  });

  it("refuses route segments outside [a-z0-9-] (SEC-PLG-4)", () => {
    for (const bad of ["Button.html", "-x.html", "a b.html", "../x.html", ".hidden.html", "café.html", "a/../b.html", "x.htm"]) {
      expect(() => routeOfPage(bad), bad).toThrow();
    }
  });

  it("gives the way back to the site root at any depth", () => {
    expect(rootOf("/")).toBe("./");
    expect(rootOf("/docs/")).toBe("../");
    expect(rootOf("/docs/components/button/")).toBe("../../../");
    expect(rootOf("/404.html")).toBe("./");
  });

  it("marks Home on the landing, Docs on every docs page and Components in its area", () => {
    const marks = (route) => Object.fromEntries(currentOf(route));
    expect(marks("/")).toEqual({ "/": "page" });
    expect(marks("/docs/")).toEqual({ "/docs/": "page" });
    expect(marks("/docs/tokens/color/")).toEqual({ "/docs/": "true" });
    expect(marks("/docs/components/")).toEqual({ "/docs/": "true", "/docs/components/": "page" });
    expect(marks("/docs/components/button/")).toEqual({ "/docs/": "true", "/docs/components/": "true" });
    expect(marks("/404.html")).toEqual({});
  });

  it("makes root-absolute links to known routes relative, the shortest way, and leaves the rest", () => {
    const routes = new Set(["/", "/docs/", "/docs/a/", "/docs/a/b/", "/docs/components/button/", "/es/docs/html/", "/es/docs/html/inline/"]);
    const rel = (html, route, root) => relativizeLinks(html, route, routes, root);
    // Up to the folder both share, then down
    expect(rel('<a href="/docs/#x">b</a>', "/docs/a/")).toBe('<a href="../#x">b</a>');
    expect(rel('<a href="/docs/a/b/">b</a>', "/docs/a/")).toBe('<a href="b/">b</a>');
    expect(rel('<a href="/docs/a/">a</a>', "/docs/a/")).toBe('<a href="./">a</a>');
    expect(rel('<a href="/docs/#x">b</a><a href="/">h</a>', "/")).toBe('<a href="docs/#x">b</a><a href="./">h</a>');
    expect(rel('<a href="/es/docs/html/inline/#el-a">a</a>', "/es/docs/html/")).toBe('<a href="inline/#el-a">a</a>');
    expect(rel('<a href="/docs/a/">a</a>', "/es/docs/html/")).toBe('<a href="../../../docs/a/">a</a>');
    expect(rel('<a href="/">a</a>', "/docs/components/button/")).toBe('<a href="../../../">a</a>');
    // Unknown routes, assets, other origins and a missing slash are left alone
    const html = '<a href="/">a</a><a href="/docs/#x">b</a><a href="/docs/components/button/">c</a><a href="/packages/x.css">d</a><a href="/docs">e</a><a href="https://x.org/docs/">f</a>';
    expect(rel(html, "/docs/components/button/")).toBe(
      '<a href="../../../">a</a><a href="../../#x">b</a><a href="./">c</a><a href="/packages/x.css">d</a><a href="/docs">e</a><a href="https://x.org/docs/">f</a>',
    );
    // The not-found page: from the site's path
    expect(rel('<a href="/">a</a><a href="/docs/#x">b</a>', "/404.html", "/luz/")).toBe('<a href="/luz/">a</a><a href="/luz/docs/#x">b</a>');
    // The search index URL of the dialog, the shortest way too
    const dialog = '<dialog class="luz-search" data-luz-search-src="/docs/search-index.json"></dialog>';
    expect(rel(dialog, "/docs/components/button/")).toContain('data-luz-search-src="../../search-index.json"');
    expect(rel(dialog, "/")).toContain('data-luz-search-src="docs/search-index.json"');
  });
});

/* ---- Front matter ------------------------------------------------------- */

describe("front matter", () => {
  const areas = [{ id: "components", label: "Components" }];

  it("reads key: value lines, applies defaults and returns the body with its line", () => {
    const { meta, body, bodyLine } = parseFrontMatter(PAGE("Button", "\n\n<p>Body.</p>", "order: 30\n"), "x.html", areas);
    expect(meta).toMatchObject({ title: "Button", description: "About Button.", area: "components", order: "30", layout: "page", toc: "h2" });
    expect(body).toBe("<p>Body.</p>");
    expect(bodyLine).toBe(9);
  });

  it("fails on a missing comment, unknown key, missing required key or unknown area", () => {
    expect(() => parseFrontMatter("<p>x</p>", "x.html")).toThrow(/front matter/);
    expect(() => parseFrontMatter(PAGE("A", "", "colour: red\n"), "x.html")).toThrow(/unknown front matter key "colour"/);
    expect(() => parseFrontMatter("<!-- luz:page\ntitle: A\narea: components\n-->\n", "x.html")).toThrow(/needs "description"/);
    expect(() => parseFrontMatter(PAGE("A").replace("components", "widgets"), "x.html", areas)).toThrow(/unknown area "widgets"/);
    expect(() => parseFrontMatter(PAGE("A", "", "layout: ../evil\n"), "x.html")).toThrow(/layout/);
  });

  // "notfound" is the 404: the generator writes, at <!-- luz:generated -->, one block per other docs language
  it("allows generate: gallery, a-z, snippets, ai and notfound, and nothing else", () => {
    for (const value of ["gallery", "a-z", "snippets", "ai", "notfound"]) {
      expect(parseFrontMatter(PAGE("A", "", `generate: ${value}\n`), "x.html", areas).meta.generate, value).toBe(value);
    }
    expect(() => parseFrontMatter(PAGE("A", "", "generate: tokens\n"), "x.html", areas)).toThrow(/generate/);
  });
});

/* ---- Strict HTML reader ------------------------------------------------- */

describe("HTML reader", () => {
  it("collects ids, links and headings, skipping raw text and comments", () => {
    const html = `<section id="s">
  <h2 id="t">Title &amp; more</h2>
  <!-- <a href="#nope"> -->
  <script type="module" src="x.js"></script>
  <pre><code>&lt;a href="#nope"&gt;</code></pre>
  <div data-docs-specimen><h3 id="demo">Demo</h3></div>
  <p><a href="#t">Back</a> <img src="x.png" alt=""><br></p>
  <svg viewBox="0 0 1 1"><rect x="0" y="0" width="1" height="1"/></svg>
</section>`;
    const { ids, links, headings } = readHtml(html, "f.html");
    expect([...ids.keys()]).toEqual(["s", "t", "demo"]);
    expect(links).toEqual([{ href: "#t", line: 7 }]);
    expect(headings).toEqual([
      { level: 2, id: "t", text: "Title & more", line: 2, specimen: false },
      { level: 3, id: "demo", text: "Demo", line: 6, specimen: true },
    ]);
  });

  it("collects the short <code> names: their section, their own id and their table cell, never a sample or a demo", () => {
    const html = `<h2 id="v">Variants</h2>
<table><tr><td data-label="Class"><div><code>.luz-btn</code></div></td></tr></table>
<ul><li id="luz-brand-primary"><code>--luz-brand-primary</code></li></ul>
<pre><code>.not-a-name</code></pre>
<div data-docs-specimen><h3 id="demo">Demo</h3><code>.luz-demo</code></div>
<p><code>a &amp; b</code></p>`;
    const { codes } = readHtml(html, "f.html");
    expect(codes).toEqual([
      { text: ".luz-btn", line: 2, heading: "v", own: null, cell: "Class", specimen: false },
      { text: "--luz-brand-primary", line: 3, heading: "v", own: "luz-brand-primary", cell: null, specimen: false },
      { text: ".luz-demo", line: 5, heading: "v", own: null, cell: null, specimen: true },
      { text: "a & b", line: 6, heading: "v", own: null, cell: null, specimen: false },
    ]);
  });

  it("collects the swatches: a colour drawn without a <code>, linked to the label of its scale", () => {
    const html = `<h2 id="r">Ramps</h2>
<span id="ramp-blue">blue</span>
<ul aria-labelledby="ramp-blue"><li><span class="docs-swatch" style="--v: var(--luz-blue-60)" aria-hidden="true"></span>60</li></ul>
<div id="box"><span class="docs-swatch u-x" style="--v: var(--luz-gray-10)"></span><span class="docs-box" style="--v: var(--luz-space-md)"></span></div>`;
    const { swatches } = readHtml(html, "f.html");
    expect(swatches).toEqual([
      { token: "--luz-blue-60", line: 3, heading: "r", own: "ramp-blue" },
      { token: "--luz-gray-10", line: 4, heading: "r", own: "box" },
    ]);
  });

  it("fails with file:line on bad nesting", () => {
    expect(() => readHtml("<div>\n<span></div></span>", "f.html")).toThrow("f.html:2: </div> closes <span>");
    expect(() => readHtml("<div>\n<p>", "f.html")).toThrow("f.html:2: <p> is never closed");
    expect(() => readHtml("<p>Text\n<div>x</div></p>", "f.html")).toThrow(/f\.html:2: <div> inside an open <p>/);
    expect(() => readHtml("<div/>", "f.html")).toThrow(/not a void element/);
    expect(() => readHtml("</div>", "f.html")).toThrow(/no open element/);
    expect(() => readHtml('<a id="x"></a>\n<b id="x"></b>', "f.html")).toThrow('f.html:2: duplicate id "x" (first at line 1)');
    expect(() => readHtml('<a href="1" href="2"></a>', "f.html")).toThrow(/twice/);
  });
});

/* ---- "On this page" ------------------------------------------------------ */

describe("On this page", () => {
  const page = (toc) => ({ file: "p.html", meta: { toc } });
  const body = '<h2 id="a">A</h2><h2 id="b">B</h2><h3 id="b1">B one</h3><h3 id="b2">B two</h3><h2 id="c">C</h2><div data-docs-specimen><h3>Demo</h3></div>';

  it("lists each h3 in a nested list under its h2, and leaves demos out", () => {
    const html = renderToc(page("h2,h3"), body);
    const items = readHtml(html, "toc").links.map((l) => l.href);
    expect(items).toEqual(["#a", "#b", "#b1", "#b2", "#c"]);
    expect(html.replace(/\s+/g, " ")).toContain('href="#b">B</a> <ul class="luz-page-rail__sub"> <li><a class="luz-sidebar__link luz-page-rail__link" href="#b1">B one</a></li> <li><a class="luz-sidebar__link luz-page-rail__link" href="#b2">B two</a></li> </ul> </li>');
    expect(html).not.toContain("Demo");
  });

  it("lists h2 only by default, and needs three of them", () => {
    expect(readHtml(renderToc(page("h2"), body), "toc").links.map((l) => l.href)).toEqual(["#a", "#b", "#c"]);
    expect(renderToc(page("h2"), '<h2 id="a">A</h2><h2 id="b">B</h2>')).toBe("");
    expect(renderToc(page("false"), body)).toBe("");
  });

  it("refuses a listed heading without an id, and an h3 before any h2", () => {
    expect(() => renderToc(page("h2"), "<h2>A</h2><h2 id='b'>B</h2><h2 id='c'>C</h2>")).toThrow(/needs an id/);
    expect(() => renderToc(page("h2,h3"), '<h3 id="x">X</h3><h2 id="a">A</h2><h2 id="b">B</h2><h2 id="c">C</h2>')).toThrow(/before any h2/);
  });
});

/* ---- Templates ---------------------------------------------------------- */

describe("includes and placeholders", () => {
  const partials = {
    header: "<header>\n  <nav>\n    <a href=\"/\">Home</a>\n    <a href=\"/docs/\">Docs</a>\n  </nav>\n</header>\n",
    outer: "<div>\n  <!-- luz:include inner -->\n</div>",
    inner: "<span>{{title}}</span>",
    loop: "<!-- luz:include loop -->",
  };
  const ctx = (extra = {}) => ({
    file: "t.html",
    partial: (name) => {
      if (!(name in partials)) throw new Error(`no partial ${name}`);
      return { text: partials[name], file: `_partials/${name}.html` };
    },
    values: { title: 'A "quoted" <title>', description: "d", root: "../", content: "<p>{{title}} <!-- luz:include header --></p>" },
    placeholders: true,
    current: new Map([["/docs/", "page"]]),
    ...extra,
  });

  it("indents an included partial to its line and marks the current link in the nav", () => {
    expect(expand("<body>\n  <!-- luz:include header -->\n</body>", ctx())).toBe(
      '<body>\n  <header>\n    <nav>\n      <a href="/">Home</a>\n      <a href="/docs/" aria-current="page">Docs</a>\n    </nav>\n  </header>\n</body>',
    );
    expect(expand("  <!-- luz:include outer -->", ctx())).toBe("  <div>\n    <span>A &quot;quoted&quot; &lt;title&gt;</span>\n  </div>");
  });

  it("escapes values for attributes and expands in a single pass (SEC-PLG-7)", () => {
    expect(expand('<meta content="{{title}}">', ctx())).toBe('<meta content="A &quot;quoted&quot; &lt;title&gt;">');
    // Raw content is inserted as it is, and what it contains is never expanded again
    expect(expand("{{content}}", ctx())).toBe("<p>{{title}} <!-- luz:include header --></p>");
    expect(escapeHtml(`"><script>'`)).toBe("&quot;&gt;&lt;script&gt;&#39;");
  });

  it("leaves placeholders alone in page bodies", () => {
    expect(expand("<p>{{title}}</p>", ctx({ placeholders: false }))).toBe("<p>{{title}}</p>");
  });

  it("fails on an unknown placeholder or include, a bad name, a cycle (SEC-PLG-3)", () => {
    expect(() => expand("{{nope}}", ctx())).toThrow(/unknown placeholder/);
    expect(() => expand("<!-- luz:include missing -->", ctx())).toThrow(/no partial missing/);
    expect(() => expand("<!-- luz:include ../../.npmrc -->", ctx())).toThrow(/not valid/);
    expect(() => expand("<!-- luz:include Header -->", ctx())).toThrow(/not valid/);
    expect(() => expand("<!-- luz:include loop -->", ctx())).toThrow(/cycle/);
  });

  it("marks only links inside a <nav>, never the brand link", () => {
    const html = '<a class="brand" href="/">LUZ</a><nav><a href="/">Home</a></nav>';
    expect(markCurrent(html, new Map([["/", "page"]]))).toBe('<a class="brand" href="/">LUZ</a><nav><a href="/" aria-current="page">Home</a></nav>');
    expect(markCurrent(html, new Map([["/", "true"]]))).toBe('<a class="brand" href="/">LUZ</a><nav><a href="/" aria-current="true">Home</a></nav>');
    expect(markCurrent(html, new Map())).toBe(html);
  });
});

/* ---- Link check --------------------------------------------------------- */

describe("link check", () => {
  const docs = [
    {
      route: "/docs/",
      ids: new Set(["top", "c-button"]),
      links: [
        { href: "#top", file: "a.html", line: 1 },
        { href: "#", file: "a.html", line: 2 },
        { href: "#missing", file: "a.html", line: 3 },
        { href: "/docs/components/button/#how", file: "a.html", line: 4 },
        { href: "/docs/components/button", file: "a.html", line: 5 },
        { href: "/docs/nope/", file: "a.html", line: 6 },
        { href: "/docs/components/button/#gone", file: "a.html", line: 7 },
        { href: "/packages/core/dist/luz.css", file: "a.html", line: 8 },
        { href: "https://example.com/docs/", file: "a.html", line: 9 },
        { href: "/site/#anything", file: "a.html", line: 10 },
        { href: "//evil.example/", file: "a.html", line: 11 },
      ],
    },
  ];
  const known = new Map([
    ["/docs/", new Set(["top", "c-button"])],
    ["/docs/components/button/", new Set(["how"])],
    ["/site/", null],
  ]);

  it("reports a missing id, a missing trailing slash, an unknown route and a missing fragment", () => {
    expect(checkLinks(docs, known)).toEqual([
      "a.html:3: #missing is not an id on /docs/",
      "a.html:5: /docs/components/button needs a trailing slash (/docs/components/button/)",
      "a.html:6: /docs/nope/ is not a page of the site",
      "a.html:7: /docs/components/button/#gone: #gone is not an id on /docs/components/button/",
    ]);
  });
});

/* ---- Scanning a site ---------------------------------------------------- */

describe("scanning and building a site", () => {
  it("finds every page, skips _ folders and renders the layout", () => {
    const { repoRoot, docsDir } = fixture({
      "pages/components/index.html": PAGE("Components"),
      "pages/components/button.html": PAGE("Button", '<p><a href="/docs/#main-content">Up</a></p>'),
      "pages/components/_draft/button.html": "<p>not a page</p>",
    });
    const site = scanSite(docsDir, repoRoot);
    expect(site.pages.map((p) => [p.file, p.route, p.depth])).toEqual([
      ["apps/docs/pages/index.html", "/docs/", 1],
      ["apps/docs/pages/components/index.html", "/docs/components/", 2],
      ["apps/docs/pages/components/button.html", "/docs/components/button/", 3],
    ]);
    const html = renderPage(site.byRoute.get("/docs/components/button/"), site);
    expect(html).toContain("<title>Button</title>");
    expect(html).toContain('<a href="/docs/" aria-current="true">Docs</a>');
    expect(html).toContain('  <main id="main-content">\n<p><a href="/docs/#main-content">Up</a></p>\n  </main>');
    expect(html).not.toContain(repoRoot); // SEC-PLG-10
    expect(buildSite(site, { unchecked: ["/"] }).problems).toEqual([]);
  });

  it("reports broken links with the source file and line", () => {
    const { repoRoot, docsDir } = fixture({ "pages/a.html": PAGE("A", "<p>\n<a href=\"/docs/b/\">B</a></p>") });
    expect(buildSite(scanSite(docsDir, repoRoot), { unchecked: ["/"] }).problems).toEqual(["apps/docs/pages/a.html:7: /docs/b/ is not a page of the site"]);
  });

  it("fails on an essential that is not a page, listed twice, or past the limit", () => {
    const site = (essentials) =>
      fixture({ "site.json": JSON.stringify({ areas: [{ id: "components", label: "Components", slug: "components", essentials }] }), "pages/components/index.html": PAGE("Components") });
    const scan = (essentials) => {
      const { repoRoot, docsDir } = site(essentials);
      return () => scanSite(docsDir, repoRoot);
    };
    expect(scan([{ href: "/docs/nope/" }])).toThrow(/essential \/docs\/nope\/ is not a page of the site/);
    expect(scan([{ href: "/docs/" }, { href: "/docs/" }])).toThrow(/listed twice/);
    expect(scan(Array.from({ length: MAX_ESSENTIALS + 1 }, () => ({ href: "/docs/" })))).toThrow(/up to 3/);
    expect(scan([{ href: "/docs/", label: "" }])).toThrow(/\{ href, label\? \}/);
    expect(scan([{ href: "/docs/" }])).not.toThrow();
  });

  it("fails when two files make the same route", () => {
    const { repoRoot, docsDir } = fixture({ "pages/a.html": PAGE("A"), "pages/a/index.html": PAGE("A again") });
    expect(() => scanSite(docsDir, repoRoot)).toThrow(/both make \/docs\/a\//);
  });

  it("fails on a symlink anywhere under pages/ or as a partial (SEC-PLG-2)", () => {
    const secret = join(tmpdir(), "luz-docs-site-secret.html");
    writeFileSync(secret, "<p>secret</p>");
    try {
      const one = fixture();
      symlinkSync(secret, join(one.docsDir, "pages/leak.html"));
      expect(() => scanSite(one.docsDir, one.repoRoot)).toThrow(/symlinks are not allowed/);

      const two = fixture();
      symlinkSync(secret, join(two.docsDir, "_partials/leak.html"));
      writeFileSync(join(two.docsDir, "pages/index.html"), PAGE("Home", "<!-- luz:include leak -->"));
      const site = scanSite(two.docsDir, two.repoRoot);
      expect(() => renderPage(site.pages[0], site)).toThrow(/symlinks are not allowed/);
    } finally {
      rmSync(secret, { force: true });
    }
  });

  it("refuses a partials or layouts folder that is a symlink out of the docs (SEC-PLG-1)", () => {
    // The folder's own real path follows the link: the root must be apps/docs
    const outside = mkdtempSync(join(tmpdir(), "luz-docs-site-outside-"));
    temps.push(outside);
    writeFileSync(join(outside, "header.html"), "<p>secret</p>");
    writeFileSync(join(outside, "page.html"), LAYOUT);
    for (const folder of ["_partials", "_layouts"]) {
      const { repoRoot, docsDir } = fixture();
      rmSync(join(docsDir, folder), { recursive: true });
      symlinkSync(outside, join(docsDir, folder));
      const site = scanSite(docsDir, repoRoot);
      expect(() => renderPage(site.pages[0], site), folder).toThrow(/outside the docs sources|symlinks are not allowed/);
    }
  });

  it("refuses a root that is itself a symlink (SEC-PLG-1)", () => {
    const { docsDir } = fixture();
    const link = join(dirname(docsDir), "docs-link");
    symlinkSync(docsDir, link);
    expect(() => readInside(join(docsDir, "site.json"), [link])).toThrow(/symlinks are not allowed/);
  });

  it("fails on a bad file name or a stray file in pages/ (SEC-PLG-4)", () => {
    const one = fixture({ "pages/Bad.html": PAGE("Bad") });
    expect(() => scanSite(one.docsDir, one.repoRoot)).toThrow(/not a valid route segment/);
    const two = fixture({ "pages/notes.txt": "x" });
    expect(() => scanSite(two.docsDir, two.repoRoot)).toThrow(/a page is an \.html file/);
  });

  it("refuses a <script>, <base> or <meta http-equiv> in a page or partial (SEC-PLG-12)", () => {
    for (const bad of ['<script src="x.js"></script>', '<base href="https://evil.example/">', '<meta http-equiv="refresh" content="0">']) {
      const { repoRoot, docsDir } = fixture({ "pages/index.html": PAGE("Home", `<div>\n${bad}\n</div>`) });
      expect(() => buildSite(scanSite(docsDir, repoRoot)), bad).toThrow(/belongs in a layout/);
    }
  });

  it("fails, instead of hanging, on partials that include each other", () => {
    const { repoRoot, docsDir } = fixture({
      "_partials/a.html": "<!-- luz:include b -->",
      "_partials/b.html": "<!-- luz:include a -->",
      "pages/index.html": PAGE("Home", "<!-- luz:include a -->"),
    });
    expect(() => buildSite(scanSite(docsDir, repoRoot), { unchecked: ["/"] })).toThrow(/include cycle a → b → a/);
  });

  it("fails on a duplicate id between the layout and the page", () => {
    const { repoRoot, docsDir } = fixture({ "pages/index.html": PAGE("Home", '<p id="main-content">x</p>') });
    expect(() => buildSite(scanSite(docsDir, repoRoot))).toThrow(/duplicate id "main-content"/);
  });
});

/* ---- The real site ------------------------------------------------------ */

describe("the LUZ docs site", () => {
  const site = scanSite(join(repo, "apps/docs"), repo);
  const landing = landingDocuments(site, "apps/landing/index.html", readFileSync(join(repo, "apps/landing/index.html"), "utf-8"));
  const homes = landing.map((d) => d.route);
  // The pages of the levels (/tokens/, /core/, /components/) are built so every link and every key is checked, and left out of what
  // the tests below walk: they are start pages like the home, not docs pages
  const levels = levelPagesOf(site);
  const levelRoutes = new Set(levels.map((d) => d.route));
  const withoutLevels = (built) => ({ ...built, rendered: new Map([...built.rendered].filter(([route]) => !levelRoutes.has(route))) });
  const { rendered, problems } = withoutLevels(buildSite(site, { extra: [...landing, ...levels] }));
  // /debug/ is a tool page of the real site (scripts/docs-site/debug.js), not a docs page: no site header, sidebar, h1 of .docs-title or pager.
  // The tests about the docs pages leave it out on purpose; its own tests (tests/debug-*.test.js) and the one below say what it has instead.
  const DEBUG = "/debug/";
  // /manifesto/ is a standalone page of the real site too (scripts/docs-site/manifesto.js): its own tests are tests/manifesto-page.test.js
  const MANIFESTO = "/manifesto/";
  const STANDALONE = new Set([DEBUG, MANIFESTO]);
  const pages = [...rendered].filter(([route]) => !homes.includes(route) && !STANDALONE.has(route));

  it("builds with every source well nested, every internal link resolving and every catalog key used", () => {
    expect(problems).toEqual([]);
    expect(homes).toEqual(["/", "/es/", "/ar/"]);
    // The pages of the docs, the not-found page, the homes and /debug/ (the one route that is no page of apps/docs/pages/)
    expect([...rendered.keys()].sort()).toEqual([...homes, "/404.html", DEBUG, MANIFESTO, ...site.pages.map((p) => p.route)].sort());
    expect(site.byRoute.has(DEBUG)).toBe(false);
  });

  it("renders /debug/ as a tool page with none of the docs chrome: no site header, no sidebar, no docs title", () => {
    const html = rendered.get(DEBUG);
    expect(html).toBeTruthy();
    expect(html).not.toMatch(/<header class="site-header"/);
    expect(html).not.toContain("docs-nav");
    expect(html).not.toContain('class="docs-title"');
    // The Previous / Next of the reading order is not asserted here: /debug/ shows the catalog's pager as a demo (docs-shell.test.js skips it for that)
  });

  // Decision D1: a language has docs when apps/docs/i18n/<code>/ exists. The delivery is Spanish; Arabic docs are planned, the home page alone is in Arabic for now (owner, 2026-10-19).
  const docsLanguages = () => {
    const folder = join(repo, "apps/docs/i18n");
    return existsSync(folder) ? readdirSync(folder, { withFileTypes: true }).filter((e) => e.isDirectory() && e.name !== "en").map((e) => e.name).sort() : [];
  };

  it("has docs in Spanish alone: a folder apps/docs/i18n/<code>/ for it (D1), while the home page is also in Arabic", () => {
    expect(docsLanguages()).toEqual(["es"]);
    // Arabic docs are planned: no folder yet, but the home page's catalog and the Arabic typography of the docs stay
    expect(existsSync(join(repo, "apps/docs/i18n/ar"))).toBe(false);
    expect(existsSync(join(repo, "apps/landing/i18n/ar.json"))).toBe(true);
    expect(existsSync(join(repo, "apps/docs/locale-scripts/ar.json"))).toBe(true);
  });

  it("renders one header for every page from the shared partial, with the current links marked, and the language switcher on the docs pages", () => {
    // The home is written without the quotes a value does not need: its header is read with them restored
    const header = (html) => quoted(html).match(/<header class="site-header"[\s\S]*?<\/header>/)[0];
    // The docs header and the home's differ in the switcher alone: the home's is in its language, the docs' lists the same page in each language
    const flat = (html) =>
      html
        .replace(/ aria-current="(page|true)"/g, "")
        .replace(/<luz-lang-switch>[\s\S]*?<\/luz-lang-switch>/, "")
        .replace(/\s+/g, " ");
    const switcherOf = (html) => header(html).match(/<luz-lang-switch>[\s\S]*?<\/luz-lang-switch>/)?.[0] ?? "";
    const docsHeader = flat(header(rendered.get("/docs/")));
    for (const [route, html] of rendered) {
      // /debug/ and /manifesto/ have no site header on purpose
      if (STANDALONE.has(route)) continue;
      const own = header(html);
      if (route === "/" || !homes.includes(route)) expect(flat(own), route).toBe(docsHeader);
      // A docs page has the switcher (the not-found page, which is no page in any language, does not: its text names the languages)
      const hasSwitcher = route !== "/404.html";
      expect(own.includes("<luz-lang-switch>"), route).toBe(hasSwitcher);
      // The site links (Documentation; there is no Home link, the brand is not a navigation item) and the switcher's current language
      const marked = [...own.matchAll(/<a[^>]* href="([^"]*)"[^>]* aria-current="(page|true)">/g)].map(([, href, value]) => [href, value]);
      const expected = [...currentOf(route, homes)].filter(([href]) => href === "/docs/");
      // The switcher marks the language the page is in: the home in its own, a docs page the English route of the page
      expect(marked, route).toEqual(hasSwitcher ? [...expected, [route, "page"]] : expected);
      if (hasSwitcher && !homes.includes(route)) {
        // One link per language of the docs, the English page marked, the others not
        const links = [...switcherOf(html).matchAll(/<a\b([^>]*)>/g)].map(([, attrs]) => ({
          href: /\shref="([^"]*)"/.exec(attrs)?.[1],
          lang: /\slang="([^"]*)"/.exec(attrs)?.[1],
          current: /\saria-current="([^"]*)"/.exec(attrs)?.[1] ?? null,
        }));
        const inRegistryOrder = site.i18n.locales.map((l) => l.code).filter((code) => code === "en" || docsLanguages().includes(code));
        expect(links.map((l) => l.lang), `${route}: languages in the switcher, in the order of the registry`).toEqual(inRegistryOrder);
        expect(links.find((l) => l.lang === "en"), route).toMatchObject({ href: route, current: "page" });
        expect(links.filter((l) => l.current), `${route}: only the page in English is marked`).toHaveLength(1);
      }
    }
  });

  it("titles every page as \"<h1> – <area> – LUZ documentation\" and gives it one h1 (NAV-2)", () => {
    const titles = new Set();
    for (const [route, html] of pages) {
      const title = html.match(/<title>([^<]*)<\/title>/)[1];
      // The heading specimens of the HTML elements pages are aria-hidden h1s: the page h1 is .docs-title
      const h1 = [...html.matchAll(/<h1 class="docs-title">([\s\S]*?)<\/h1>/g)].map((m) => m[1]);
      expect(h1, route).toHaveLength(1);
      expect(title.startsWith(h1[0].replace(/&amp;/g, "&")), `${route}: ${title}`).toBe(true);
      expect(title.endsWith("LUZ documentation"), route).toBe(true);
      expect(titles.has(title), `${route}: ${title} is not unique`).toBe(false);
      titles.add(title);
    }
  });

  it("marks the current page in the sidebar and its area with \"true\", in a flat list where every area is open (NAV-9, NAV-10)", () => {
    const everyPage = readingOrder(site).map((p) => p.route);
    for (const [route, html] of pages) {
      // The not-found page has no sidebar at all (its own test below)
      if (route === "/404.html") continue;
      const list = query(parse(html, route), "ul.docs-nav");
      const links = findAll(list, (n) => n.name === "a");
      const current = links.filter((a) => a.attrs.get("aria-current") === "page").map((a) => a.attrs.get("href"));
      const page = site.byRoute.get(route);
      const area = site.areas.find((a) => a.id === page?.meta.area);
      expect(current, route).toEqual(area ? [route] : []);
      const parents = links.filter((a) => a.attrs.get("aria-current") === "true").map((a) => a.attrs.get("href"));
      // The area link is marked "true" unless the page is the area index; a page of an area nested in another (the HTML elements,
      // in Catalog) marks the link of the area it is nested in, and the index of a nested area is a link of the group, not an area link
      const host = area?.nestIn ? site.areas.find((a) => a.id === area.nestIn) : area;
      expect(parents, route).toEqual(host ? (route !== `/docs/${host.slug}/` ? [`/docs/${host.slug}/`] : []) : []);
      expect(links.filter((a) => (a.attrs.get("class") ?? "").includes("is-active")), route).toEqual([]);
      // Flat: not only the current area's pages, every page of every area
      const hrefs = links.map((a) => a.attrs.get("href"));
      for (const target of everyPage) expect(hrefs, `${route} lists ${target}`).toContain(target);
    }
  });

  it("lists every page in the A–Z index, and every HTML element", () => {
    // The index is two pages (A–L, then M–Z and Other): tests/az-split.test.js holds the split itself
    const az = `${rendered.get("/docs/a-z/")}\n${rendered.get("/docs/a-z/m-z/")}`;
    for (const page of site.pages.filter((p) => p.meta.search !== "false")) expect(az, page.route).toContain(`href="${page.route}"`);
    const elements = JSON.parse(readFileSync(join(repo, "tests/fixtures/html-elements.json"), "utf-8")).elements;
    for (const { name } of elements) expect(az, name).toContain(`#el-${name}"`);
  });

  // The timeout is long on purpose: buildSite({ languages: true }) renders every page in every language (about 350 pages), 4 to 5 s alone and more under load.
  it("reaches every component in two links from any page, in every language, without opening anything (ia.md §14)", { timeout: 60_000 }, () => {
    // Links shown at every width: the content of main (the header's site
    // links are in the closed drawer on a phone, "On this page" is closed).
    // A page in a language (/es/, /es/docs/…) must reach the component's page
    // in that language (/es/docs/components/…): the English one is not its target.
    // F7: the navbar, the sidebar, the terminal and the timeline are pages of the Catalog area now; so are the bar list and the three charts since 2026-11-03, and the select became a control of Choice, one of the four pages of Form fields, since 2026-11-05 (the old form page became Inputs, Choice, Values and Field parts: 31 pages of components; Inputs became four pages in issue 272, to stay under the ceiling of a docs page: 34)
    const components = site.pages.filter((p) => p.meta.area === "components" && p.meta.group && p.meta.group !== "helpers");
    expect(components).toHaveLength(34);
    const withLanguages = withoutLevels(buildSite(site, { extra: [...landing, ...levels], languages: true, unchecked: homes }));
    // Every language of the home page is a start page; only Spanish has docs, so a link from the Arabic home goes to the English docs
    const homeCodes = homes.filter((h) => h !== "/").map((h) => h.replaceAll("/", ""));
    const codes = docsLanguages();
    expect(homeCodes).toEqual(["es", "ar"]);
    expect(codes).toEqual(["es"]);
    const prefixOf = (route) => codes.map((code) => `/${code}`).find((prefix) => route === `${prefix}/` || route.startsWith(`${prefix}/`)) ?? "";
    const visible = (html) => {
      const main = quoted(html).match(/<main[\s\S]*?<\/main>/)[0].replace(/<nav class="luz-page-rail__onpage"[\s\S]*?<\/nav>/, "");
      return new Set([...main.matchAll(/href="((?:\/[a-z]{2,3})?\/docs\/[^"#]*)/g)].map((m) => m[1]));
    };
    // The manifesto stands alone: its one way on is the home page
    const starts = [...withLanguages.rendered].filter(([route]) => route !== "/404.html" && route !== MANIFESTO);
    // Every language is a start page, its home and, when it has docs, its docs pages
    for (const code of homeCodes) expect(starts.some(([route]) => route === `/${code}/`), `${code} home`).toBe(true);
    for (const code of codes) {
      expect(starts.some(([route]) => route.startsWith(`/${code}/docs/`)), `${code} docs pages`).toBe(true);
    }
    const links = new Map(starts.map(([route, html]) => [route, visible(html)]));
    for (const [route] of starts) {
      const prefix = prefixOf(route);
      const one = links.get(route);
      const two = new Set([...one, ...[...one].flatMap((r) => [...(links.get(r) ?? [])])]);
      for (const c of components) {
        const target = prefix + c.route;
        expect(links.has(target), `${target} is a page`).toBe(true);
        expect(two.has(target), `${route} → ${target}`).toBe(true);
      }
    }
  });

  it("gives every component and pattern page the same structure: example, known issues, then the Code and Design tabs (PRINCIPLES RL-18, SR-5)", () => {
    // ia.md §6 and a11y.md TAB-1/3/16/17. Every section of both tabs is
    // required; tests/docs-design.test.js checks what the Design sections say.
    const viewPages = site.pages.filter(
      (p) => (p.meta.area === "components" && p.meta.group && p.meta.group !== "helpers") || (PATTERN_AREAS.includes(p.meta.area) && p.meta.group && p.meta.group !== "reference"),
    );
    expect(viewPages).toHaveLength(78);
    const CODE = ["markup", "variants", "how", "no-js", "keyboard"];
    const DESIGN = ["when", "when-not", "do-dont", "content", "contrast", "tokens"];
    // A page of controls (`parts: controls`, the four pages of Form fields) has this structure for each control, not for the page:
    // tests/docs-controls.test.js
    for (const page of viewPages.filter((p) => p.meta.parts !== "controls")) {
      const where = page.file;
      expect(page.meta.toc, where).toBe("h2,h3");
      const { headings } = readHtml(page.body, page.file);
      const h2 = headings.filter((h) => h.level === 2 && !h.specimen).map((h) => h.id);
      expect(h2, where).toEqual(["example", "known-issues", "code", "design"]);
      // The tab row: Code then Design, named after the page, linking the two panels
      const tabs = [...page.body.matchAll(/<a class="luz-tab" href="#([a-z-]+)" data-docs-view="([a-z]+)">([^<]*)<\/a>/g)].map((m) => m.slice(1).join(" "));
      expect(tabs, where).toEqual(["code-panel code Code", "design-panel design Design"]);
      expect(page.body, where).toContain(`<nav class="luz-tabs docs-view-tabs" aria-label="${page.meta.title} documentation">`);
      // Known issues before the tab row, so never inside a panel, and never empty
      const at = (text) => page.body.indexOf(text);
      expect(at('<h2 id="known-issues">'), where).toBeLessThan(at('<nav class="luz-tabs docs-view-tabs"'));
      expect(page.body, where).toMatch(/<h2 id="known-issues">Known issues<\/h2>\s*<p>[^<]{5,}/);
      // Each panel: its h2, then its sections in the template's order
      for (const [panel, heading, ids, required] of [
        ["code-panel", "code", CODE, CODE],
        ["design-panel", "design", DESIGN, DESIGN],
      ]) {
        const start = at(`<div class="luz-tabpanel docs-view" id="${panel}">`);
        expect(start, `${where} #${panel}`).toBeGreaterThan(0);
        const inner = page.body.slice(start).match(/^<div[^>]*>([\s\S]*?)\n {10}<\/div>/)[1];
        expect(inner.trim().startsWith(`<h2 class="docs-view__title" id="${heading}">`), `${where} #${heading}`).toBe(true);
        const sections = readHtml(inner, page.file).headings.filter((h) => h.level === 3).map((h) => h.id);
        const known = sections.filter((id) => ids.includes(id));
        expect(known, `${where} #${panel} order`).toEqual(ids.filter((id) => known.includes(id)));
        for (const id of required) expect(known, `${where} #${id}`).toContain(id);
        // It ends with the one line pointing at the other tab's notes
        expect(inner, `${where} #${panel}`).toMatch(/<p class="docs-view__xref"><a href="#[a-z-]+">[^<]+<\/a>[^<]+<\/p>\s*$/);
      }
      // RL-18: When to use and When not to use say something
      for (const id of ["when", "when-not"]) {
        const text = page.body.split(`<h3 id="${id}">`)[1].split("<h3")[0].replace(/<[^>]+>/g, "").replace(/\s+/g, " ");
        expect(text.length, `${where} #${id}`).toBeGreaterThan(20);
      }
    }
  });

  it("builds the search index from the same data as the A–Z index (SEC-IDX-5, SEC-PLG-9)", () => {
    const index = buildSearchIndex(site);
    expect(Object.keys(index)).toEqual(["version", "pages", "sections", "elements"]);
    expect(index.version).toBe(1);
    const items = [...index.pages, ...index.sections, ...index.elements];
    // Relative to the JSON file: no scheme, no root-absolute or backslash URL
    for (const [text, url] of items) {
      expect(typeof text, url).toBe("string");
      expect(url, text).not.toMatch(/^([a-z][a-z0-9+.-]*:|\/|\\)/i);
    }
    // Every URL is a page of the site and every fragment an id on it (a11y.md TEST-13)
    const base = `https://example.org${SEARCH_INDEX_ROUTE}`;
    for (const [text, url] of items) {
      const target = new URL(url, base);
      const html = rendered.get(target.pathname);
      expect(html, `${text}: ${url}`).toBeTruthy();
      if (target.hash) expect(html, `${text}: ${url}`).toContain(`id="${decodeURIComponent(target.hash.slice(1))}"`);
    }
    // The A–Z index and the search never disagree: every A–Z entry is a result
    const urls = new Set(items.map(([, url]) => new URL(url, base).pathname + new URL(url, base).hash));
    for (const entry of indexEntries(site)) expect(urls.has(entry.href), entry.href).toBe(true);
    // Pages, with their area
    expect(index.pages).toContainEqual(["Button", "components/button/", "Core"]);
    expect(index.pages).toContainEqual(["LUZ documentation", "./"]);
    expect(index.pages.find(([title]) => title === "A–Z index")).toBeUndefined();
    // Template headings are kept, their page and tab in the meta; the tab row is not
    expect(index.sections).toContainEqual(["When to use", "components/button/#when", "Button › Design"]);
    expect(index.sections).toContainEqual(["Keyboard and ARIA", "components/button/#keyboard", "Button › Code"]);
    expect(index.sections).toContainEqual(["Known issues", "components/button/#known-issues", "Button"]);
    expect(index.sections.filter(([, url]) => /#(example|code|design)$/.test(url))).toEqual([]);
    expect(index.elements).toContainEqual(["<table> element, Tables", "html/tables/#el-table"]);
    // Plain JSON, small enough to fetch on the first open
    expect(JSON.stringify(index).length).toBeLessThan(200_000);
  });

  it("lists each class and token once, at the part of the page that defines it, and a page's other names after its area", () => {
    const index = buildSearchIndex(site);
    // A class or a token is a section: its text, its page and tab, the id of the part that names it
    expect(index.sections).toContainEqual([".luz-btn--primary", "components/button/#variants", "Button › Code"]);
    expect(index.sections).toContainEqual([".o-container", "components/layout/#objects-reference", "Layout objects"]);
    expect(index.sections).toContainEqual(["--luz-brand-primary", "tokens/color/#luz-brand-primary", "Color"]);
    // A primitive is drawn as a swatch, with no <code>: it is listed at the label of its scale on the palette page
    const { color } = JSON.parse(readFileSync(new URL("../packages/tokens/tokens.json", import.meta.url), "utf-8"));
    for (const [family, steps] of Object.entries(color)) {
      for (const step of Object.keys(steps)) {
        expect(index.sections, `--luz-${family}-${step}`).toContainEqual([`--luz-${family}-${step}`, `tokens/palette/#ramp-${family}`, "Color palette"]);
      }
    }
    // A name a page only mentions goes to the page that documents it, never to an area index
    // (the select is a control of Choice since 2026-11-05: its class is listed at that page, not at a page of its own; on a page of
    // controls the section is the control's own, where the class first appears: its markup; the tab is not named)
    expect(index.sections).toContainEqual([".luz-select", "components/form-choice/#select-markup", "Choice"]);
    expect(index.sections.filter(([text, url]) => /^(\.|--luz-)/.test(text) && url.startsWith("tokens/#"))).toEqual([]);
    const names = indexData(site).flatMap((e) => e.names.map((n) => n.text));
    expect(new Set(names).size).toBe(names.length);
    expect(names.length).toBeGreaterThan(250);
    // Keywords: after the area, not already in the title; the page keeps its place
    // F7: the navbar is a page of the Catalog area (/docs/catalog/navbar/), not of core
    expect(index.pages).toContainEqual(["Navbar", "catalog/navbar/", "Catalog · nav bar, navigation bar"]);
    expect(index.pages.filter(([, url]) => url === "components/navbar/")).toEqual([]);
    // The page of the language switch is catalog/lang-switch/ (the tag is the block); its title is the page's own
    expect(index.pages.filter(([, url]) => url === "catalog/lang-switch/").map(([, , keywords]) => keywords)).toEqual(["Catalog · translation, locale, i18n, hreflang"]);
    expect(index.pages.filter(([, url]) => url === "catalog/lang-switcher/")).toEqual([]);
    expect(index.pages.filter(([, url]) => url === "catalog/notice/")).toEqual([]);
    expect(index.pages.filter(([, url]) => url === "catalog/announcement/")).toHaveLength(1);
    expect(index.pages.filter(([, url]) => url === "catalog/banner/"), "the page of before F8 is gone").toEqual([]);
    // A keyword is never the title of another page: that page would come second in its own search
    const titles = new Set(site.pages.map((p) => p.meta.title.toLowerCase()));
    for (const { keywords, title } of indexData(site)) for (const k of keywords) expect(titles.has(k.toLowerCase()), `${title}: ${k}`).toBe(false);
    // The A–Z index lists them too, as "Another name for"
    expect(indexEntries(site)).toContainEqual({ name: "nav bar", href: "/docs/catalog/navbar/", kind: "Another name for Navbar" });
  });

  it("answers what a developer types: class names, tokens, other names, and a part of a title (the search of @luz-ds/catalog)", () => {
    const results = readIndex(buildSearchIndex(site), `https://example.org${SEARCH_INDEX_ROUTE}`);
    const [PAGES, SECTIONS] = [0, 1];
    const first = (query, group = SECTIONS) => search(results, query)[group].map((r) => r.text);
    expect(first("btn-primary")).toEqual([".luz-btn--primary"]);
    expect(first("--luz-brand-primary")).toEqual(["--luz-brand-primary"]);
    expect(first("--luz-blue-60")).toEqual(["--luz-blue-60"]);
    expect(first("blue-60")).toEqual(["--luz-blue-60"]);
    expect(first("navbar", PAGES)).toEqual(["Navbar"]);
    expect(first("container")).toContain(".o-container");
    expect(first("input", PAGES)).toEqual(["Inputs"]);
    expect(first("input")).toContain(".luz-input");
    // "grid" means the layout objects before it means the template headings of Icon grid
    const grid = search(results, "grid")[SECTIONS].slice(0, 8);
    expect(grid.map((r) => r.text)).toContain(".o-grid");
    expect(grid.filter((r) => r.meta?.startsWith("Icon grid"))).toEqual([]);
    // What was found by a page's name still is
    expect(first("keyboard tooltip")).toEqual(["Keyboard and ARIA"]);
  });

  /**
   * The Previous / Next targets of a rendered page, with the name of each link and whether it carries an
   * aria-label (it must not: the name is the visible text, WCAG 2.5.3), and its "Keep going" links.
   */
  const endOf = (html) => {
    const nav = html.match(/<nav class="docs-end" aria-labelledby="docs-end-title">[\s\S]*?<\/nav>/)?.[0] ?? null;
    const tree = parse(html, "page");
    const rel = (kind) => {
      const link = queryAllLive(tree, "a.luz-pager__link").find((a) => a.attrs.get("rel") === kind);
      return link ? [link.attrs.get("href"), textOf(link), link.attrs.has("aria-label")] : null;
    };
    const links = nav?.match(/<ul class="docs-end__links">([\s\S]*?)<\/ul>/)?.[1].match(/href="[^"]*"/g)?.map((h) => h.slice(6, -1)) ?? [];
    return { nav, prev: rel("prev"), next: rel("next"), links };
  };

  it("reads the areas in sidebar order, each index first, every docs page once but the hub area and the not-found page", () => {
    const order = readingOrder(site).map((p) => p.route);
    const expected = site.pages.filter((p) => p.meta.area !== "hub" && p.meta.nav !== "false");
    expect([...order].sort()).toEqual(expected.map((p) => p.route).sort());
    expect(new Set(order).size).toBe(order.length);
    // The area indexes, in sidebar order (site.json order: no area is nested), each before its own pages
    const indexes = site.areas.map((a) => `/docs/${a.slug}/`);
    expect(order.filter((r) => indexes.includes(r))).toEqual(indexes);
    for (const route of order) {
      const area = site.areas.find((a) => a.id === site.byRoute.get(route).meta.area);
      expect(order.indexOf(route), route).toBeGreaterThanOrEqual(order.indexOf(`/docs/${area.slug}/`));
    }
    // F4 (D7): Install, Choose your snippet, organised, how to read, Make it yours, Use LUZ with your own design, bundler, LUZ in an app, JavaScript, layers, print,
    // Migrate a project to LUZ, then (F7 step 7, f7-open-source.md) How LUZ is built, then More questions (the FAQ the home
    // sends the rest of its questions to), then Upgrade LUZ, then the area AI (Working with AI, the commands, the agents and the four kinds of
    // site), which follows Get started
    expect(order.slice(0, 22)).toEqual([
      "/docs/get-started/",
      "/docs/get-started/snippet/",
      "/docs/get-started/structure/",
      "/docs/get-started/how-to-read/",
      "/docs/get-started/make-it-yours/",
      "/docs/get-started/your-own-design/",
      "/docs/get-started/bundler/",
      "/docs/get-started/app/",
      "/docs/get-started/javascript/",
      "/docs/get-started/layers/",
      "/docs/get-started/print/",
      "/docs/get-started/migrate/",
      "/docs/get-started/how-luz-is-built/",
      "/docs/get-started/faq/",
      "/docs/get-started/upgrade/",
      "/docs/ai/",
      "/docs/ai/commands/",
      "/docs/ai/agents/",
      "/docs/ai/landing/",
      "/docs/ai/blog/",
      "/docs/ai/app/",
      "/docs/ai/docs/",
    ]);
    expect(order.slice(22, 23)).toEqual(["/docs/tokens/"]);
    expect(order.at(-1)).toBe("/docs/accessibility/");
  });

  it("numbers the Get started pages 1 to 15 (15 pages: 6 is Use LUZ with your own design, 12 is Migrate a project to LUZ, 13 is How LUZ is built, 14 is More questions, 15 is Upgrade LUZ; Working with AI and the commands are the area AI) in the reading order, with these titles", () => {
    const pages = readingOrder(site).filter((p) => p.meta.area === "get-started" && p.route !== "/docs/get-started/");
    const all = [site.byRoute.get("/docs/get-started/"), ...pages];
    expect(all.map((p) => [p.meta.order, p.meta.title])).toEqual([
      ["1", "Install LUZ"],
      ["2", "Choose your snippet"],
      ["3", "How LUZ is organised"],
      ["4", "How to read LUZ"],
      ["5", "Make it yours"],
      ["6", "Use LUZ with your own design"],
      ["7", "With a bundler or framework"],
      ["8", "LUZ in an app"],
      ["9", "JavaScript modules"],
      ["10", "Cascade layers"],
      ["11", "Print styles"],
      ["12", "Migrate a project to LUZ"],
      ["13", "How LUZ is built"],
      ["14", "More questions"],
      ["15", "Upgrade LUZ"],
    ]);
  });

  it("generates the AI files and rules tables on its page: generate: ai, Working with AI, the index of the area AI", () => {
    const page = site.byRoute.get("/docs/ai/");
    expect(page?.meta.generate).toBe("ai");
    expect(page?.meta.area).toBe("ai");
    expect(page?.meta.title).toBe("Working with AI");
    // the generator wrote the two tables under the hand-written sections
    const html = rendered.get("/docs/ai/") ?? "";
    expect(html, "the files table").toContain('id="files"');
    expect(html, "the rules table").toContain('id="rules"');
  });

  it("generates the snippet selector on its page: generate: snippets, the page after Install", () => {
    const page = site.byRoute.get("/docs/get-started/snippet/");
    expect(page?.meta.generate).toBe("snippets");
    expect(page?.meta.area).toBe("get-started");
    // the generator wrote the ten snippets (five kinds, two ways) under the hand-written intro
    const html = rendered.get("/docs/get-started/snippet/") ?? "";
    for (const id of ["atoms-npm", "atoms-cdn", "landing-npm", "landing-cdn", "blog-npm", "blog-cdn", "app-npm", "app-cdn", "docs-npm", "docs-cdn"]) {
      expect(html, id).toContain(`id="${id}"`);
    }
  });

  it("ends every docs page but the hub and the not-found page with Previous or Next, a consistent chain (A.next = B ⇔ B.prev = A)", () => {
    const order = readingOrder(site).map((p) => p.route);
    for (const [route, html] of rendered) {
      const { nav, prev, next } = endOf(html);
      if (!order.includes(route)) {
        expect(nav, route).toBeNull();
        continue;
      }
      expect(prev || next, route).toBeTruthy();
      const i = order.indexOf(route);
      expect(prev?.[0] ?? null, route).toBe(order[i - 1] ?? null);
      expect(next?.[0] ?? null, route).toBe(order[i + 1] ?? null);
      if (next) expect(endOf(rendered.get(next[0])).prev?.[0], `${route} → ${next[0]}`).toBe(route);
      if (prev) expect(endOf(rendered.get(prev[0])).next?.[0], `${prev[0]} → ${route}`).toBe(route);
      // The name is the visible text, which way and where: "Previous Breadcrumb", with no aria-label (WCAG 2.5.3)
      for (const [kind, link] of [["Previous", prev], ["Next", next]]) {
        if (!link) continue;
        expect(link[1], route).toBe(`${kind} ${site.byRoute.get(link[0]).meta.title}`);
        expect(link[2], `${route}: ${kind} has an aria-label`).toBe(false);
      }
    }
    // Get started → AI → Tokens → Components → Catalog → HTML elements → Accessibility
    expect(endOf(rendered.get("/docs/tokens/")).prev?.[0]).toBe("/docs/ai/docs/");
    expect(endOf(rendered.get("/docs/ai/")).prev?.[0]).toBe("/docs/get-started/upgrade/");
    expect(endOf(rendered.get("/docs/tokens/")).next?.[0]).toBe("/docs/tokens/color/");
    expect(endOf(rendered.get("/docs/ai/")).next?.[0]).toBe("/docs/ai/commands/");
    expect(endOf(rendered.get("/docs/ai/commands/")).prev?.[0]).toBe("/docs/ai/");
    expect(endOf(rendered.get("/docs/ai/commands/")).next?.[0]).toBe("/docs/ai/agents/");
    expect(endOf(rendered.get("/docs/ai/agents/")).prev?.[0]).toBe("/docs/ai/commands/");
    expect(endOf(rendered.get("/docs/ai/agents/")).next?.[0]).toBe("/docs/ai/landing/");
    expect(endOf(rendered.get("/docs/get-started/print/")).next?.[0]).toBe("/docs/get-started/migrate/");
    expect(endOf(rendered.get("/docs/get-started/migrate/")).prev?.[0]).toBe("/docs/get-started/print/");
    expect(endOf(rendered.get("/docs/get-started/migrate/")).next?.[0]).toBe("/docs/get-started/how-luz-is-built/");
    expect(endOf(rendered.get("/docs/get-started/how-luz-is-built/")).prev?.[0]).toBe("/docs/get-started/migrate/");
    expect(endOf(rendered.get("/docs/get-started/how-luz-is-built/")).next?.[0]).toBe("/docs/get-started/faq/");
    expect(endOf(rendered.get("/docs/get-started/faq/")).prev?.[0]).toBe("/docs/get-started/how-luz-is-built/");
    expect(endOf(rendered.get("/docs/get-started/faq/")).next?.[0]).toBe("/docs/get-started/upgrade/");
    expect(endOf(rendered.get("/docs/get-started/upgrade/")).next?.[0]).toBe("/docs/ai/");
    expect(endOf(rendered.get("/docs/html/")).prev?.[0]).toMatch(/^\/docs\/catalog\//);
    // Themes (the opt-in theme oslo) sits between Tokens and Core: the page before Core is the last of Themes
    expect(rendered.has("/docs/themes/"), "the Themes area has its index").toBe(true);
    expect(endOf(rendered.get("/docs/themes/")).prev?.[0]).toMatch(/^\/docs\/tokens\//);
    expect(endOf(rendered.get("/docs/components/")).prev?.[0]).toBe("/docs/themes/oslo/");
    expect(endOf(rendered.get("/docs/accessibility/")).prev?.[0]).toMatch(/^\/docs\/html\//);
    expect(endOf(rendered.get("/docs/catalog/")).prev?.[0]).toMatch(/^\/docs\/components\//);
  });

  it("lists up to three essentials per area (site.json), never the page itself nor its Previous / Next, all existing pages", () => {
    for (const area of site.areas) {
      expect(area.essentials?.length, area.id).toBeGreaterThan(0);
      expect(area.essentials.length, area.id).toBeLessThanOrEqual(MAX_ESSENTIALS);
    }
    for (const [route, html] of rendered) {
      const { nav, prev, next, links } = endOf(html);
      if (!nav) continue;
      const page = site.byRoute.get(route);
      expect(links, route).toEqual(essentialsOf(site, page).map((e) => e.route));
      expect(links.length, route).toBeGreaterThan(0);
      expect(links, route).not.toContain(route);
      for (const target of links) {
        expect(site.byRoute.has(target), `${route} → ${target}`).toBe(true);
        expect([prev?.[0], next?.[0]], `${route} → ${target}`).not.toContain(target);
      }
    }
    // Data, not code: the Tokens list, on its index and on one of its own targets
    expect(endOf(rendered.get("/docs/tokens/")).links).toEqual(["/docs/tokens/modes/", "/docs/components/", "/docs/tokens/figma/"]);
    expect(endOf(rendered.get("/docs/tokens/modes/")).links).toEqual(["/docs/components/", "/docs/tokens/figma/"]);
  });

  // F3 step 12: what moved out of catalog leaves its pages behind. Each went to core (shell and
  // actions to `layout`, section to `band`, image, skip link), or to a pattern of a kind of site (hero, footer,
  // header, section, page header: files of catalog since F5b); the old URLs fall to the 404 page
  // F8 gives four of the names back to current pages (`hero`, `page-header`, `section` and `site-header` are patterns of
  // catalog again, under the names of their blocks), so a link to /docs/catalog/hero/ is not a link to a page that left
  const LEFT_SITE = ["actions", "footer", "image", "lang-switcher", "notice", "shell", "skip-link", "templates"];

  it("the Catalog area holds its nine components, the navbar, sidebar, terminal and timeline that came from core (F7), the 26 pages of the patterns of the kinds of site, named for their blocks (F8), the page transition (a stylesheet with no class) and its class reference", () => {
    const routes = site.pages.filter((p) => p.meta.area === "catalog").map((p) => p.route).sort();
    const patterns = ["site-header", "masthead", "hero", "section", "stat", "site-footer", "social", "page-header", "article-header", "toc", "post-list", "app-bar", "dashboard", "bar-list", "column-chart", "stacked-bar", "heat-map", "ring", "tool", "choice", "tabbar", "docs-layout", "doc-header", "page-rail", "example", "do-dont", "pager", "page-footer"];
    // A stylesheet with no class and no tag (one at-rule) has a page of its own, in the group site-wide
    const sheets = ["page-transition"];
    const layout = ["navbar", "sidebar", "terminal", "timeline"];
    const elements = ["announcement", "cookie-consent", "embed", "chart", "theme-time", "faq", "showcase", "marquee", "lang-switch", "search", "submenu"];
    expect(routes).toEqual(["/docs/catalog/", ...["classes", ...elements, ...layout, ...sheets, ...patterns].sort().map((slug) => `/docs/catalog/${slug}/`)]);
    const groups = site.pages.filter((p) => p.meta.area === "catalog" && p.meta.group && p.meta.group !== "reference").map((p) => p.route);
    expect(groups.sort()).toEqual([...elements, ...layout, ...sheets, ...patterns].sort().map((slug) => `/docs/catalog/${slug}/`));
  });

  it("the navbar, the sidebar, the terminal and the timeline are pages of /docs/catalog/<slug>/ and no longer of /docs/components/<slug>/, in English and in Spanish (F7, decision 34)", () => {
    for (const slug of ["navbar", "sidebar", "terminal", "timeline"]) {
      expect(site.byRoute.has(`/docs/catalog/${slug}/`), `/docs/catalog/${slug}/`).toBe(true);
      expect(site.byRoute.has(`/docs/components/${slug}/`), `/docs/components/${slug}/ is gone`).toBe(false);
      expect(existsSync(join(repo, `apps/docs/pages/catalog/${slug}.html`)), `pages/catalog/${slug}.html`).toBe(true);
      expect(existsSync(join(repo, `apps/docs/pages/components/${slug}.html`)), `pages/components/${slug}.html`).toBe(false);
      // The Spanish pages moved with them; the terminal has none
      const es = join(repo, `apps/docs/i18n/es/pages`);
      expect(existsSync(join(es, `components/${slug}.html`)), `es components/${slug}.html`).toBe(false);
      expect(existsSync(join(es, `catalog/${slug}.html`)), `es catalog/${slug}.html`).toBe(slug !== "terminal");
    }
  });

  it("each of the four keeps its page shape: a group of the area, the files of its catalog stylesheet, its fits-kinds, and its module for the two with a script", () => {
    const meta = (slug) => site.byRoute.get(`/docs/catalog/${slug}/`).meta;
    expect(meta("navbar")).toMatchObject({ area: "catalog", group: "navigation", "fits-kinds": "any", files: "components/navbar.css" });
    expect(meta("sidebar")).toMatchObject({ area: "catalog", group: "navigation", "fits-kinds": "docs, app", files: "components/sidebar.css", module: "sidebar.js" });
    expect(meta("terminal")).toMatchObject({ area: "catalog", group: "content", "fits-kinds": "docs", files: "components/terminal.css" });
    expect(meta("timeline")).toMatchObject({ area: "catalog", group: "content", "fits-kinds": "blog, landing", files: "components/timeline.css", module: "timeline.js" });
  });

  // F3 step 15 (.claude/plans/specs/f3-package-model.md, §7 and §9): the structure page says what catalog
  // is now, in its chain of packages, not only in the table of parts below it
  it("the structure page's package chain lists catalog's six components and the patterns of the four kinds of site, and no package of a kind", () => {
    const body = site.byRoute.get("/docs/get-started/structure/").body;
    const chain = body
      .match(/<pre[^>]*aria-label="Package dependency chain"[^>]*><code>([\s\S]*?)<\/code><\/pre>/)[1]
      .replace(/&gt;/g, ">")
      .replace(/&lt;/g, "<")
      .replace(/&amp;/g, "&");
    for (const tag of ["search", "cookie-consent", "theme-time", "lang-switch", "submenu", "announcement"]) expect(chain, `catalog's ${tag}`).toContain(tag);
    // F5b: the patterns of a landing page, a blog, an app and a documentation site are catalog's; there is no package for a kind
    for (const kind of ["landing", "cms", "app", "docs"]) expect(chain, `no package ${kind}`).not.toMatch(new RegExp(`@luz-ds/${kind}(?![\\w-])`));
    expect(chain).toMatch(/landing page/i);
    expect(chain).toMatch(/documentation site/i);
    expect(chain).toMatch(/blog/i);
    expect(chain).toMatch(/application|app\b/i);
    expect(chain, "catalog is no optional peer of anything now").not.toMatch(/optional peer|catalog optional/i);
  });

  describe("the area AI (the skill, its commands and agents, and the recipes of the four kinds of site)", () => {
    // The four kinds of site, each with its page of recipes and the catalog patterns that fit it
    const KINDS = FITS_KINDS.map((id) => ({ id }));
    const TITLES = { landing: "Landing page", blog: "Blog or newspaper", app: "Web application", docs: "Documentation site" };
    const routeOfKind = (kind) => `/docs/ai/${kind.id}/`;
    const bodyOf = (page) => parse(page.body, page.file);

    // Every class a package publishes, from the manifests the build writes
    const published = new Set(
      readdirSync(join(repo, "packages"))
        .map((name) => join(repo, "packages", name, "dist/classes.json"))
        .filter((file) => existsSync(file))
        .flatMap((file) => JSON.parse(readFileSync(file, "utf-8")).classes.map((c) => c.name)),
    );

    it("is an area of its own right after Get started, AI in the A–Z index", () => {
      expect(KINDS.map((kind) => kind.id)).toEqual(["landing", "blog", "app", "docs"]);
      const ids = site.areas.map((a) => a.id);
      expect(ids.slice(0, 2)).toEqual(["get-started", "ai"]);
      expect(site.areas.find((a) => a.id === "ai")).toMatchObject({ label: "AI", slug: "ai", package: "@luz-ds/ai" });
      expect(site.areas.find((a) => a.id === "kinds")).toBeUndefined();
      expect(indexEntries(site)).toContainEqual({ name: "Landing page", href: "/docs/ai/landing/", kind: "AI" });
    });

    it("has the index (Working with AI), the commands, the agents and one page for each kind, with these titles, in this order", () => {
      const pages = site.pages.filter((p) => p.meta.area === "ai").sort((a, b) => Number(a.meta.order) - Number(b.meta.order));
      expect(pages.map((p) => p.route)).toEqual(["/docs/ai/", "/docs/ai/commands/", "/docs/ai/agents/", ...KINDS.map(routeOfKind)]);
      expect(pages.slice(0, 3).map((p) => p.meta.title)).toEqual(["Working with AI", "The commands of /luz", "The agents and skills of /luz"]);
      for (const kind of KINDS) expect(site.byRoute.get(routeOfKind(kind)).meta.title, kind.id).toBe(TITLES[kind.id]);
    });

    it("has no prompt left: no opener of a prompt, no dialog, no link to /prompts/ on any page of the area", () => {
      for (const page of site.pages.filter((p) => p.meta.area === "ai")) {
        expect(page.body, page.route).not.toContain("data-prompt-open");
        expect(page.body, page.route).not.toContain("luz:include prompt-dialog");
        expect(page.body, page.route).not.toMatch(/\/prompts\/[a-z]+\.txt/);
        expect(rendered.get(page.route), page.route).not.toContain("site-prompt-dialog");
      }
    });

    it("links the four kinds from the index, in order, and the commands and the agents", () => {
      const links = queryAllLive(parse(rendered.get("/docs/ai/"), "/docs/ai/"), "a").map((a) => a.attrs.get("href"));
      const kinds = KINDS.map((kind) => links.indexOf(routeOfKind(kind)));
      for (const index of kinds) expect(index).toBeGreaterThanOrEqual(0);
      expect(kinds).toEqual([...kinds].sort((a, b) => a - b));
      expect(links).toContain("/docs/ai/commands/");
    });

    it("gives each recipe an h2, a docs-snippet of markup to copy and a link to its pattern in the area of the kind", () => {
      for (const kind of KINDS) {
        const page = site.byRoute.get(routeOfKind(kind));
        const tree = bodyOf(page);
        const h2 = queryAllLive(tree, "h2");
        expect(h2.length, `${kind.id}: at least one recipe`).toBeGreaterThanOrEqual(1);
        const ids = h2.map((h) => h.attrs.get("id"));
        expect(ids.every(Boolean), `${kind.id}: every recipe has an id`).toBe(true);
        expect(new Set(ids).size, `${kind.id}: ids are unique`).toBe(ids.length);
        // F8: a page of a kind is a catalog page that names the kind in its `fits-kinds`, whatever its name
        // A page that fits `any` site (the pager, since the minor tweaks) fits this kind too: a recipe may link it
        const fitting = new Set(site.pages.filter((p) => p.meta.area === "catalog" && (p.meta["fits-kinds"] ?? "").split(/,\s*/).some((k) => k === kind.id || k === "any")).map((p) => p.route));
        h2.forEach((heading, i) => {
          const end = h2[i + 1]?.open.index ?? Infinity;
          const within = (node) => node.open.index > heading.open.index && node.open.index < end;
          const where = `${kind.id} #${heading.attrs.get("id")}`;
          const snippets = findAll(tree, (n) => n.name === "div" && hasClass(n, "docs-snippet") && within(n));
          expect(snippets.length, `${where}: a docs-snippet`).toBeGreaterThanOrEqual(1);
          for (const snippet of snippets) {
            expect(query(snippet, "button.luz-copy-btn"), `${where}: a copy button`).toBeTruthy();
            expect(textOf(query(snippet, "pre.luz-code-block")).length, `${where}: markup in it`).toBeGreaterThan(20);
          }
          const links = findAll(tree, (n) => n.name === "a" && within(n) && isLive(n)).map((a) => a.attrs.get("href") ?? "");
          // The pattern of the recipe, a page of /docs/catalog/<prefix>-<name>/, or core's components when the recipe is
          // made of core alone (the post card is core's card, the shell of an app is core's sidebar: no CSS of their own)
          const own = links.filter((href) => fitting.has(href.split("#")[0]));
          const core = links.filter((href) => href.startsWith("/docs/components/"));
          // F7: the shell of an app is the sidebar, and the sidebar is a page of catalog now, as the navbar, the terminal and the timeline
          const layout = links.filter((href) => /^\/docs\/catalog\/(?:navbar|sidebar|terminal|timeline)\//.test(href));
          expect(own.length + core.length + layout.length, `${where}: a link to a pattern of ${kind.id} or to a component of core`).toBeGreaterThanOrEqual(1);
          for (const href of [...own, ...core, ...layout]) expect(site.byRoute.has(href.split("#")[0]), `${where}: ${href} is a page`).toBe(true);
        });
      }
    });

    it("links every pattern page of its kind from its page, so a pattern is found from the kind it is for", () => {
      for (const kind of KINDS) {
        const links = new Set(queryAllLive(bodyOf(site.byRoute.get(routeOfKind(kind))), "a").map((a) => a.attrs.get("href").split("#")[0]));
        // the pattern pages of the kind: the pages of catalog that name it in `fits-kinds`, but the four pieces of F7 (navbar, sidebar, terminal, timeline), which the recipes link where they use them
        const own = site.pages.filter((p) => p.meta.area === "catalog" && (p.meta["fits-kinds"] ?? "").split(/,\s*/).includes(kind.id) && !["navbar", "sidebar", "terminal", "timeline"].includes(p.route.split("/").filter(Boolean).at(-1))).map((p) => p.route);
        expect(own.length, `${kind.id}: pattern pages`).toBeGreaterThanOrEqual(2);
        expect(own.filter((route) => !links.has(route)), `${kind.id}: pattern pages its page does not link`).toEqual([]);
      }
    });

    it("shows most of its recipes as a live demo (a shell recipe may have none: the shell is the whole page)", () => {
      for (const kind of KINDS) {
        const page = site.byRoute.get(routeOfKind(kind));
        const demos = findAll(bodyOf(page), (n) => n.attrs.has("data-docs-specimen"));
        expect(demos.length, kind.id).toBeGreaterThanOrEqual(Math.ceil(queryAllLive(bodyOf(page), "h2").length / 2));
      }
    });

    it("says on the blog page that it works with any CMS", () => {
      const page = site.byRoute.get("/docs/ai/blog/");
      const text = decodeEntities(page.body.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ");
      expect(text).toMatch(/\bany CMS\b/);
      expect(page.meta.description).toMatch(/\bany CMS\b/);
    });

    it("invents no class: every luz-*, o-* and u-* in a page, its demos and its markup is one a package publishes", () => {
      expect(published.size, "packages/*/dist/classes.json (run pnpm build)").toBeGreaterThan(200);
      const kindsPages = site.pages.filter((p) => p.meta.area === "ai" && KINDS.some((kind) => p.route === routeOfKind(kind)));
      expect(kindsPages, "the four kinds").toHaveLength(4);
      for (const page of kindsPages) {
        // class="…" in a demo, and class=&quot;…&quot; in the escaped markup of a snippet
        const used = new Set();
        for (const [, plain, escaped] of page.body.matchAll(/\bclass=(?:"([^"]*)"|&quot;(.*?)&quot;)/g)) {
          for (const name of decodeEntities(plain ?? escaped ?? "").split(/\s+/)) if (/^(?:luz-|o-|u-)/.test(name)) used.add(name);
        }
        expect(used.size, page.route).toBeGreaterThan(5);
        expect([...used].filter((name) => !published.has(name)).sort(), page.route).toEqual([]);
      }
    });

    it("has a Spanish page for the index, the commands, the agents and each kind, pending review, and none left in kinds/", () => {
      expect(existsSync(join(repo, "apps/docs/i18n/es/pages/kinds")), "no Spanish kinds/ folder").toBe(false);
      for (const file of ["index", "commands", "agents", ...KINDS.map((kind) => kind.id)]) {
        const path = join(repo, "apps/docs/i18n/es/pages/ai", `${file}.html`);
        expect(existsSync(path), `ai/${file}.html in Spanish`).toBe(true);
        const head = readFileSync(path, "utf-8").split("-->")[0];
        expect(head, file).toMatch(/^reviewed: false$/m);
      }
    });
  });

  it("every title of a page is its own: one page per name (the headers and footers of the kinds of site say which kind in their title)", () => {
    const byTitle = new Map();
    for (const p of site.pages.filter((q) => q.meta.search !== "false")) byTitle.set(p.meta.title, [...(byTitle.get(p.meta.title) ?? []), p.meta.area]);
    const shared = [...byTitle].filter(([, areas]) => areas.length > 1);
    expect(shared.map(([title, areas]) => `${title}: ${areas.join(" and ")}`)).toEqual([]);
  });

  it("nothing links to a page that left site: pages, partials, layouts, the home page, its catalogs and site.json", () => {
    const old = new RegExp(`/docs/catalog/(?:${LEFT_SITE.join("|")})/`);
    const files = [];
    const walk = (dir) => {
      for (const entry of readdirSync(dir)) {
        if (entry === "node_modules") continue;
        const path = join(dir, entry);
        if (statSync(path).isDirectory()) walk(path);
        else if (/\.(html|json|js|css|md)$/.test(entry)) files.push(path);
      }
    };
    walk(join(repo, "apps"));
    for (const dir of ["packages/catalog", "packages/core"]) {
      for (const entry of ["README.md"]) if (existsSync(join(repo, dir, entry))) files.push(join(repo, dir, entry));
    }
    files.push(join(repo, "README.md"));
    const offenders = files.flatMap((file) =>
      readFileSync(file, "utf-8").split("\n").flatMap((line, i) => (old.test(line) ? [`${file.slice(repo.length + 1)}:${i + 1}`] : [])),
    );
    expect(offenders).toEqual([]);
  });

  it("no page, partial, layout, home page or stylesheet of the apps uses a class or property of catalog's old blocks", () => {
    // `luz-site-mode` is the key of the stored colour mode. A sentence that says what a class was called before
    // F3 is fine; a `class` attribute (in a demo or in a snippet) or a selector is not
    // F8: `luz-site-header` and `luz-site-footer` are current names (the two unions of decision 67), not blocks of the old @luz-ds/site
    const inMarkup = /\bclass=(?:"|&quot;)[^"&]*\bluz-site-(?!mode|header|footer)/;
    const inCode = /\.luz-site-(?!mode|header|footer)[a-z]|--luz-site-(?!mode|header|footer)[a-z]/;
    const offenders = [];
    const walk = (dir) => {
      for (const entry of readdirSync(dir)) {
        if (entry === "node_modules") continue;
        const path = join(dir, entry);
        if (statSync(path).isDirectory()) walk(path);
        else if (/\.(html|css|js|json)$/.test(entry)) {
          const code = /\.(css|js)$/.test(entry);
          readFileSync(path, "utf-8").split("\n").forEach((line, i) => {
            if ((code ? inCode : inMarkup).test(line)) offenders.push(`${path.slice(repo.length + 1)}:${i + 1}`);
          });
        }
      }
    };
    walk(join(repo, "apps"));
    expect(offenders).toEqual([]);
  });

  it("renders the not-found page with no <base>, one external module script and no other script (SEC-MISC-3/5)", () => {
    const html = rendered.get("/404.html");
    expect(html).not.toMatch(/<base\b/);
    const scripts = findAll(parse(html, "/404.html"), (n) => n.name === "script");
    expect(scripts, "one script element").toHaveLength(1);
    expect(scripts[0].attrs.get("type")).toBe("module");
    expect(scripts[0].attrs.get("src") ?? "", "the app's not-found.js").toMatch(/(^|\/)not-found\.js$/);
    // No inline body, no inline event handler
    expect(html.slice(scripts[0].open.end, scripts[0].close?.index ?? scripts[0].open.end).trim()).toBe("");
    expect(html).not.toMatch(/\son[a-z]+\s*=/i);
    // It stays dark whatever the hour: none of the boot scripts of the other pages
    expect(html).not.toContain("theme-boot");
    expect(html).not.toContain("theme-time-boot");
    expect(html).toContain("<h1 class=\"docs-title\">Page not found</h1>");
  });

  it("the not-found page has no sidebar: no list of pages, no area links, no docs nav, no rail", () => {
    const dom = parse(rendered.get("/404.html"), "/404.html");
    expect(query(dom, "ul.docs-nav")).toBeNull();
    expect(query(dom, "a.docs-nav__area")).toBeNull();
    expect(query(dom, "nav.luz-docs-nav")).toBeNull();
    expect(query(dom, "aside")).toBeNull();
    expect(rendered.get("/404.html")).not.toContain("theme-light.css");
  });

  it("the not-found page keeps the drawer the header's menu button opens, with the site links only: the four sections, Documentation and GitHub", () => {
    const dom = parse(rendered.get("/404.html"), "/404.html");
    const drawer = query(dom, "nav.luz-sidebar.page-nav.page-nav--drawer");
    expect(drawer, "nav.page-nav--drawer").not.toBeNull();
    expect(drawer.attrs.get("id")).toBe("page-nav");
    expect(drawer.attrs.has("popover")).toBe(true);
    expect(query(dom, "button.luz-nav-toggle").attrs.get("popovertarget")).toBe("page-nav");
    const hrefs = findAll(drawer, (n) => n.name === "a").map((a) => a.attrs.get("href"));
    expect(hrefs).toEqual(["/ai/", "/tokens/", "/core/", "/catalog/", "/docs/", "https://github.com/nandomunoz/luz"]);
  });

  it("the not-found page has a decorative \"SYSTEM FAILURE\" first in the main, and its one h1 in a visually hidden wrapper", () => {
    const dom = parse(rendered.get("/404.html"), "/404.html");
    const main = query(dom, "main");
    const code = main.children[0];
    expect(classesOf(code)).toContain("docs-not-found__code");
    expect(code.name).toBe("p");
    expect(code.attrs.get("aria-hidden")).toBe("true");
    expect(textOf(code)).toBe("SYSTEM FAILURE");
    const h1s = findAll(dom, (n) => n.name === "h1");
    expect(h1s).toHaveLength(1);
    expect(h1s[0].attrs.get("class")).toBe("docs-title");
    expect(textOf(h1s[0])).toBe("Page not found");
    const wrappers = findAll(main, (n) => classesOf(n).includes("u-sr-only") && isInside(h1s[0], n));
    expect(wrappers, "the h1 sits in a .u-sr-only wrapper").toHaveLength(1);
    expect(isInside(h1s[0], main)).toBe(true);
    expect(code.open.index).toBeLessThan(h1s[0].open.index);
  });

  it("the not-found page is dark whatever the reader's mode: no hour, no sky, no light stylesheet", () => {
    const html = rendered.get("/404.html");
    const dom = parse(html, "/404.html");
    const root = query(dom, "html");
    expect(root.attrs.get("data-theme")).toBe("dark");
    expect(root.attrs.has("data-light")).toBe(false);
    expect(html).not.toContain("sky.css");
    expect(html).not.toContain("theme-light.css");
    expect(html).not.toContain("site-sky");
    expect(html).not.toContain("docs-not-found__skyline");
    expect(html).toMatch(/<meta name="robots" content="noindex">/);
  });

  it("the not-found page has the lead as one link to the video, and no checkbox or input", () => {
    const dom = parse(rendered.get("/404.html"), "/404.html");
    const lead = query(query(dom, "main"), "p.docs-lead");
    const links = findAll(lead, (n) => n.name === "a");
    expect(links).toHaveLength(1);
    expect(classesOf(links[0])).toContain("docs-not-found__lead-link");
    expect(links[0].attrs.get("href")).toBe("https://youtu.be/D4eJx-0g3Do");
    expect(links[0].attrs.get("target")).toBe("_blank");
    expect(links[0].attrs.get("rel").split(/\s+/)).toEqual(expect.arrayContaining(["noopener", "noreferrer"]));
    expect(textOf(lead)).toBe("SYSTEM FAILURE. What you are looking for is not here. Do not try to bend the page... that is impossible. Instead, only try to realize the truth: There is no page. (opens in a new tab)");
    expect(findAll(query(dom, "main"), (n) => n.name === "input")).toEqual([]);
    expect(rendered.get("/404.html")).not.toContain("docs-not-found-pause");
  });

  it("the not-found page has no picture in its main: the image is a background, not an img or a figure", () => {
    const html = rendered.get("/404.html");
    const main = query(parse(html, "/404.html"), "main");
    expect(findAll(main, (n) => n.name === "img")).toEqual([]);
    expect(findAll(main, (n) => n.name === "figure")).toEqual([]);
    expect(html).not.toContain("docs-not-found__image");
    expect(html).not.toContain("docs-not-found__figure");
    expect(html).not.toContain("404-matrix");
  });

  it("the not-found page shows English by default and carries one hidden block per docs language, for the script to reveal", () => {
    const html = rendered.get("/404.html");
    const dom = parse(html, "/404.html");
    const main = query(dom, "main");
    // The English lead is the default: the only thing shown without JavaScript
    const defaults = findAll(main, (n) => n.attrs.has("data-not-found-default"));
    expect(defaults).toHaveLength(1);
    expect(defaults[0].name).toBe("p");
    expect(classesOf(defaults[0])).toContain("docs-lead");
    expect(defaults[0].attrs.has("hidden")).toBe(false);
    // Spanish: hidden, named for the script, holding the lead and the link to its docs home and nothing else
    const blocks = findAll(main, (n) => n.name === "section" && classesOf(n).includes("docs-not-found__lang"));
    expect(blocks).toHaveLength(1);
    const es = blocks[0];
    expect(es.attrs.get("lang")).toBe("es");
    expect(es.attrs.get("data-not-found-lang")).toBe("es");
    expect(es.attrs.has("hidden")).toBe(true);
    const leads = findAll(es, (n) => n.name === "p" && classesOf(n).includes("docs-lead"));
    expect(leads).toHaveLength(1);
    const spans = findAll(leads[0], (n) => n.name === "span");
    expect(spans).toHaveLength(1);
    expect(spans[0].attrs.get("lang"), "SYSTEM FAILURE. stays English").toBe("en");
    expect(textOf(spans[0])).toBe("SYSTEM FAILURE.");
    const strings = JSON.parse(readFileSync(join(repo, "apps/docs/i18n/es/strings.json"), "utf-8"));
    expect(textOf(leads[0]).replace(/\s+/g, " ").trim()).toBe(`SYSTEM FAILURE. ${strings["notfound.lead"]}`);
    const links = findAll(es, (n) => n.name === "a");
    expect(links).toHaveLength(1);
    expect(links[0].attrs.get("href")).toBe("/es/docs/");
    expect(textOf(links[0])).toBe("Ir al inicio de la documentación");
    expect(textOf(es).replace(/\s+/g, " ").trim()).toBe(`SYSTEM FAILURE. ${strings["notfound.lead"]} Ir al inicio de la documentación`);
    expect(html).not.toContain("No hemos encontrado");
    expect(html).not.toContain("We could not find that page");
  });

  it("the docs catalogs have notfound.lead and notfound.home, no longer notfound.text, and Spanish says the Matrix line in Spanish", () => {
    for (const code of ["en", "es"]) {
      const strings = JSON.parse(readFileSync(join(repo, `apps/docs/i18n/${code}/strings.json`), "utf-8"));
      expect(Object.hasOwn(strings, "notfound.text"), `${code}: notfound.text`).toBe(false);
      expect(typeof strings["notfound.home"], `${code}: notfound.home`).toBe("string");
      expect(typeof strings["notfound.lead"], `${code}: notfound.lead`).toBe("string");
      expect(strings["notfound.lead"].length, `${code}: notfound.lead`).toBeGreaterThan(20);
    }
    const es = JSON.parse(readFileSync(join(repo, "apps/docs/i18n/es/strings.json"), "utf-8"));
    expect(es["notfound.lead"]).toBe("Lo que buscas no está aquí. No intentes doblar la página… eso es imposible. En cambio, solo trata de darte cuenta de la verdad: no hay página.");
    expect(es["notfound.home"]).toBe("Ir al inicio de la documentación");
  });

  it("the not-found page has 28 columns of rain behind it and ends with an empty scanlines div, both decorative", () => {
    const html = rendered.get("/404.html");
    const dom = parse(html, "/404.html");
    const body = query(dom, "body");
    const rain = findAll(body, (n) => n.name === "div" && classesOf(n).includes("docs-not-found__rain"));
    expect(rain).toHaveLength(1);
    expect(rain[0].attrs.get("aria-hidden")).toBe("true");
    expect(rain[0].children.filter((n) => n.name === "span")).toHaveLength(28);
    const crt = findAll(body, (n) => n.name === "div" && classesOf(n).includes("docs-not-found__crt"));
    expect(crt).toHaveLength(1);
    expect(crt[0].attrs.get("aria-hidden")).toBe("true");
    expect(crt[0].children).toEqual([]);
    expect(textOf(crt[0])).toBe("");
    expect(body.children.filter((n) => n.name !== "script").at(-1), "the last child of body").toBe(crt[0]);
  });
});

/* ---- The shared partials: apps/site/_partials (F2) ------------------------ */

describe("partials shared with the home page: apps/site/_partials", () => {
  /** A repository whose docs have no header of their own: it is in apps/site. */
  function shared(extra = {}) {
    const one = fixture({ "_partials/header.html": null, ...extra });
    mkdirSync(join(one.repoRoot, "apps/site/_partials"), { recursive: true });
    writeFileSync(join(one.repoRoot, "apps/site/_partials/header.html"), HEADER.replace("LUZ", "Shared header"));
    return one;
  }

  it("a layout includes a partial that lives in apps/site/_partials", () => {
    const { repoRoot, docsDir } = shared();
    const site = scanSite(docsDir, repoRoot);
    const html = renderPage(site.byRoute.get("/docs/"), site);
    expect(html).toContain("Shared header");
  });

  it("a partial of apps/docs/_partials is still found", () => {
    const { repoRoot, docsDir } = shared({ "_partials/note.html": "<p>Docs only.</p>", "pages/index.html": PAGE("Home", "<!-- luz:include note -->") });
    const site = scanSite(docsDir, repoRoot);
    expect(renderPage(site.byRoute.get("/docs/"), site)).toContain("Docs only.");
  });

  it("the file named in an error is the one that is wrong, with its folder", () => {
    const { repoRoot, docsDir } = shared({ "_partials/note.html": "<p>Docs only.</p><script>x</script>", "pages/index.html": PAGE("Home", "<!-- luz:include note -->") });
    const site = scanSite(docsDir, repoRoot);
    expect(() => renderPage(site.byRoute.get("/docs/"), site)).toThrow(/apps\/docs\/_partials\/note\.html/);
  });

  /** What the build says about the site, whether it throws or reports: the message, or "" when it is clean. */
  const outcome = (repoRoot, docsDir) => {
    try {
      const site = scanSite(docsDir, repoRoot);
      const { problems } = buildSite(site, { unchecked: ["/"] });
      for (const page of site.pages) renderPage(page, site);
      return problems.join("\n");
    } catch (error) {
      return String(error.message);
    }
  };

  it("a name that is in both folders is a build error, found at scan or at render", () => {
    const { repoRoot, docsDir } = shared({ "_partials/header.html": HEADER });
    expect(outcome(repoRoot, docsDir)).toMatch(/header[\s\S]*(both|twice)|(both|twice)[\s\S]*header/i);
  });

  it("a name that is in both folders is an error even when no page includes it", () => {
    const { repoRoot, docsDir } = shared({ "_partials/note.html": "<p>Docs.</p>" });
    writeFileSync(join(repoRoot, "apps/site/_partials/note.html"), "<p>Site.</p>");
    expect(outcome(repoRoot, docsDir)).toMatch(/note[\s\S]*(both|twice)|(both|twice)[\s\S]*note/i);
  });

  it("a partial of apps/site that is a symlink out of the repository is refused", () => {
    const secret = join(tmpdir(), "luz-docs-site-shared-secret.html");
    writeFileSync(secret, "<p>secret</p>");
    try {
      const { repoRoot, docsDir } = shared();
      symlinkSync(secret, join(repoRoot, "apps/site/_partials/leak.html"));
      writeFileSync(join(docsDir, "pages/index.html"), PAGE("Home", "<!-- luz:include leak -->"));
      const message = outcome(repoRoot, docsDir);
      expect(message).toMatch(/symlinks are not allowed|outside/);
      expect(message).not.toContain("secret</p>");
    } finally {
      rmSync(secret, { force: true });
    }
  });

  it("apps/site/_partials itself being a symlink out of the repository is refused, and nothing in it is read", () => {
    const outside = mkdtempSync(join(tmpdir(), "luz-docs-site-outside-"));
    temps.push(outside);
    writeFileSync(join(outside, "header.html"), "<header>secret header</header>\n");
    const { repoRoot, docsDir } = fixture({ "_partials/header.html": null });
    mkdirSync(join(repoRoot, "apps/site"), { recursive: true });
    symlinkSync(outside, join(repoRoot, "apps/site/_partials"));
    const message = outcome(repoRoot, docsDir);
    expect(message).toMatch(/symlinks are not allowed|outside/);
    expect(message).not.toContain("secret header");
  });

  it("the links of a shared partial are checked, with its file and line", () => {
    const { repoRoot, docsDir } = shared();
    writeFileSync(join(repoRoot, "apps/site/_partials/header.html"), `${HEADER}<a href="/docs/nowhere/">x</a>\n`);
    const problems = buildSite(scanSite(docsDir, repoRoot), { unchecked: ["/"] }).problems;
    expect(problems.some((p) => p.startsWith("apps/site/_partials/header.html:") && p.includes("/docs/nowhere/"))).toBe(true);
  });
});
