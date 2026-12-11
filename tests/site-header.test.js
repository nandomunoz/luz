/**
 * The shared site header, as the generator writes it (apps/site/_partials/header.html and
 * site-links.html, rendered on the home page in its three languages, on a docs page and on the
 * not-found page): what the markup says before any browser lays it out. The look and the behaviour
 * are in tests/site-header.spec.js.
 *
 * - Brand: the logo is one link to the home: the prism, the drawn word LUZ (hidden from a screen
 *   reader) and a "beta v<version>" badge, named "LUZ beta v<version>"; the version is not a link
 *   to the changelog (that is a link of the footer).
 * - No Home link in the row. Two groups (owner, 2026-11-24): where to go, words only, after the logo
 *   (the four sections of the site, AI, Tokens, Core and Catalog, the pages /ai/, /tokens/, /core/
 *   and /catalog/ of the page's language, the one of the page marked current, then
 *   Documentation); and what to use, at the end: GitHub (its mark, its name for a reader), Search,
 *   Language, then the menu button.
 * - The colour mode is not in the header.
 * - The search dialog has no "Popular" block.
 * - The drawer: the home lists its sections, then the four sections of the site, Documentation and
 *   GitHub, then the languages; the docs have their sidebar.
 */
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { buildSite, landingDocuments, scanSite } from "../scripts/docs-site/site.js";
import { find, findAll, hasClass, isInside, parse, query, textOf } from "./helpers/html-dom.js";
import { levelPagesOf } from "./helpers/level-pages.js";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(join(repo, file), "utf-8");
const GITHUB = "https://github.com/nandomunoz/luz";

const site = scanSite(join(repo, "apps/docs"), repo);
const landing = landingDocuments(site, "apps/landing/index.html", read("apps/landing/index.html"));
const homes = landing.map((d) => d.route);
const levelPages = levelPagesOf(site);
const { rendered } = buildSite(site, { extra: [...landing, ...levelPages] });
const levelRoutes = levelPages.map((d) => d.route);
/** The four sections of the site, by the path under a home and the catalog key of their link: AI first (owner, 2026-11-27), as the home's sections are. */
const SECTIONS = [
  ["ai", "site.ai"],
  ["tokens", "site.tokens"],
  ["core", "site.core"],
  ["catalog", "site.catalog"],
];
/** The home of a route: the home page itself, the home a level page is under, "/" for the docs. */
const homeOf = (route) => [...homes].sort((a, b) => b.length - a.length).find((h) => route.startsWith(h) && !route.startsWith("/docs/")) ?? "/";
const codeOf = (home) => home.replace(/\//g, "") || "en";
const treeOf = (route) => parse(rendered.get(route), route);
const headerOf = (route) => query(treeOf(route), "header.site-header");
const links = (node) => findAll(node, (n) => n.name === "a");
const href = (a) => a.attrs.get("href");

const DOCS_PAGES = ["/docs/", "/docs/components/button/"];
/** Where the Documentation link of a page goes: Spanish docs from the Spanish home, English docs from the others (Arabic docs are planned; owner, 2026-10-19). */
const DOCS_OF = { "/": "/docs/", "/es/": "/es/docs/", "/ar/": "/docs/" };
const docsHref = (route) => DOCS_OF[route] ?? "/docs/";
const catalog = (code) => JSON.parse(read(`apps/landing/i18n/${code}.json`));
const coreVersion = JSON.parse(read("packages/core/package.json")).version;

/** The text a sighted reader sees in a node: its text without the visually hidden parts. */
/** What a screen reader says for a node: its text without the parts under aria-hidden="true" and the hidden attribute. */
const spokenText = (node) => {
  const html = node.html;
  const cuts = findAll(node, (n) => n.close && n.attrs.get("aria-hidden") === "true").map((n) => [n.open.index, n.close.end]);
  let out = "";
  let at = node.open.end;
  for (const [from, to] of cuts.sort((x, y) => x[0] - y[0])) {
    if (from < at) continue;
    out += html.slice(at, from) + " ";
    at = to;
  }
  out += html.slice(at, node.close.index);
  return out.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
};

const visibleText = (node) => {
  const hidden = findAll(node, (n) => hasClass(n, "u-sr-only")).map((n) => textOf(n));
  let text = textOf(node);
  for (const part of hidden) text = text.replace(part, "");
  return text.replace(/\s+/g, " ").trim();
};

describe("the header's brand", () => {
  for (const route of [...homes, ...DOCS_PAGES]) {
    const home = homes.includes(route) ? route : "/";

    it(`${route}: the logo links to the home (${home}) and is named LUZ beta v<version>: the prism, the drawn word and the badge in one link`, () => {
      const brand = links(headerOf(route))[0];
      expect(href(brand)).toBe(home);
      expect(find(brand, (n) => n.name === "svg"), "the logo is drawn").toBeTruthy();
      const word = query(brand, "span.site-word");
      expect(word, "the drawn word LUZ is in the link").toBeTruthy();
      expect(word.attrs.get("aria-hidden"), "the drawn word is hidden from a screen reader").toBe("true");
      expect(word.attrs.get("lang"), "the word is English").toBe("en");
      expect(word.attrs.get("dir"), "the word reads left to right").toBe("ltr");
      expect(findAll(word, (n) => hasClass(n, "ch")).map(textOf), "three letters").toEqual(["L", "U", "Z"]);
      const badge = query(brand, "span.site-badge");
      expect(badge, "the badge is in the same link").toBeTruthy();
      const number = query(badge, "span.site-badge__version");
      expect(textOf(number), "the version of core").toBe(`v${coreVersion}`);
      expect(number.attrs.get("dir"), "the number reads left to right").toBe("ltr");
      const beta = catalog(homes.includes(route) ? route.replace(/\//g, "") || "en" : "en")["footer.beta"];
      expect(textOf(badge)).toBe(`${beta} v${coreVersion}`);
      expect(brand.attrs.get("aria-label") ?? spokenText(brand)).toBe(`LUZ ${beta} v${coreVersion}`);
    });

    it(`${route}: the version in the header is not a link to the changelog, and it is not a tag of the pattern`, () => {
      const header = headerOf(route);
      expect(links(header).find((a) => /\/CHANGELOG\.md$/.test(href(a) ?? "")), "no link to CHANGELOG.md in the header").toBeUndefined();
      expect(findAll(header, (n) => hasClass(n, "luz-tag")), "no tag in the header").toEqual([]);
      expect(findAll(header, (n) => hasClass(n, "site-header__version")), "no version link").toEqual([]);
    });
  }

  it("the footer of the home pages links to the changelog", () => {
    for (const route of homes) {
      const tree = treeOf(route);
      const footerChangelog = links(query(tree, "footer")).find((a) => /\/CHANGELOG\.md$/.test(href(a) ?? ""));
      expect(footerChangelog, `${route}: the footer has a changelog link`).toBeTruthy();
    }
  });
});

describe("the header's row", () => {
  it("has no Home link: the logo is the only link to the home page, apart from the language switch", () => {
    for (const route of [...homes, ...DOCS_PAGES, "/404.html"]) {
      const header = headerOf(route);
      const lang = query(header, "luz-lang-switch");
      const toHome = links(header).filter((a) => /^\/(?:es\/|ar\/)?$/.test(href(a) ?? "") && !(lang && isInside(a, lang)));
      expect(toHome.map(href), `${route}: only the logo`).toHaveLength(1);
      expect(toHome[0], route).toBe(links(header)[0]);
      expect(visibleText(header).split(/\s+/), route).not.toContain("Home");
    }
  });

  it("links to the four sections of the site, AI, Tokens, Core and Catalog, under the page's home and in its language; Documentation is the icon beside GitHub", () => {
    for (const route of [...homes, ...levelRoutes, ...DOCS_PAGES]) {
      const nav = query(headerOf(route), "nav.site-header__nav");
      expect(nav, route).toBeTruthy();
      const home = homeOf(route);
      const words = catalog(codeOf(home));
      const navLinks = links(nav);
      expect(navLinks.map(href).slice(0, 4), route).toEqual(SECTIONS.map(([path]) => `${home}${path}/`));
      expect(navLinks.slice(0, 4).map(visibleText), route).toEqual(SECTIONS.map(([, key]) => words[key]));
      expect(navLinks, route).toHaveLength(4);
      const docs = query(headerOf(route), "a.site-header__docs");
      expect(docs, `${route}: the Documentation icon`).toBeTruthy();
      expect(href(docs), route).toBe(docsHref(home));
      expect(docs.open.index, `${route}: after the sections`).toBeGreaterThan(nav.open.index);
    }
  });

  it("marks the section of a level page as the current page, and no other", () => {
    for (const route of levelRoutes) {
      const current = links(query(headerOf(route), "nav.site-header__nav")).filter((a) => a.attrs.get("aria-current") === "page");
      expect(current.map(href), route).toEqual([route]);
    }
    for (const route of homes) {
      const current = links(query(headerOf(route), "nav.site-header__nav")).filter((a) => a.attrs.has("aria-current"));
      expect(current.map(href), route).toEqual([]);
    }
  });

  it("names the sections in every language, Catalog and AI translated", () => {
    expect(SECTIONS.map(([, key]) => catalog("en")[key])).toEqual(["AI", "Tokens", "Core", "Catalog"]);
    expect(SECTIONS.map(([, key]) => catalog("es")[key])).toEqual(["IA", "Tokens", "Core", "Catálogo"]);
    for (const [, key] of SECTIONS) expect(catalog("ar")[key], key).toBeTruthy();
    expect(catalog("ar")["site.catalog"]).toMatch(/[\u0600-\u06FF]/);
    expect(catalog("ar")["site.ai"]).toMatch(/[\u0600-\u06FF]/);
  });

  it("ends with Documentation, GitHub, Search, Language, then the menu button, in that order", () => {
    for (const route of [...homes, ...DOCS_PAGES]) {
      const header = headerOf(route);
      const at = (node) => node.open.index;
      const docs = links(header).find((a) => href(a) === docsHref(route));
      const github = links(header).find((a) => href(a) === GITHUB);
      const search = query(header, "luz-search");
      const lang = query(header, "luz-lang-switch");
      const menu = find(header, (n) => n.name === "button" && n.attrs.get("popovertarget") === "page-nav");
      for (const [name, node] of Object.entries({ docs, github, search, menu })) expect(node, `${route}: ${name}`).toBeTruthy();
      expect(lang, `${route}: the language switch (the home pages and the docs pages have one, the not-found page none)`).toBeTruthy();
      const order = [docs, github, search, lang, menu].filter(Boolean);
      expect(order.map(at), route).toEqual([...order.map(at)].sort((a, b) => a - b));
    }
  });

  it("gives Documentation, GitHub and Search an icon, their words kept for a reader only, and the links of the nav words alone", () => {
    for (const route of [...homes, ...DOCS_PAGES]) {
      const header = headerOf(route);
      const github = links(header).find((a) => href(a) === GITHUB);
      const docs = query(header, "a.site-header__docs");
      const trigger = find(header, (n) => n.name === "button" && n.attrs.has("data-luz-search-open"));
      for (const [name, node] of Object.entries({ docs, github, trigger })) {
        expect(find(node, (n) => n.name === "svg"), `${route}: ${name} has an icon`).toBeTruthy();
        expect(textOf(node), `${route}: ${name} has a name`).not.toBe("");
      }
      expect(spokenText(github), route).toBe("GitHub");
      expect(github.attrs.get("title"), `${route}: its name on hover too`).toBe("GitHub");
      for (const a of links(query(header, "nav.site-header__nav"))) expect(find(a, (n) => n.name === "svg"), `${route}: ${href(a)} is a word`).toBeFalsy();
    }
  });


  it("writes the words in the page's language: Documentation / Documentación / التوثيق, and Search / Buscar / بحث", () => {
    const expected = {
      "/": { docs: "Documentation", search: "Search" },
      "/es/": { docs: "Documentación", search: "Buscar" },
      "/ar/": { docs: "التوثيق", search: "بحث" },
      "/docs/": { docs: "Documentation", search: "Search" },
    };
    for (const [route, words] of Object.entries(expected)) {
      const header = headerOf(route);
      const docs = links(header).find((a) => href(a) === docsHref(route));
      // An icon: its word is its name for a reader, and on hover
      expect(spokenText(docs), `${route}: the docs link`).toBe(words.docs);
      expect(docs.attrs.get("title"), `${route}: the docs link on hover`).toBe(words.docs);
      // A link into docs the page's language does not have is marked as English
      if (route === "/ar/") expect(docs.attrs.get("hreflang"), `${route}: the English docs`).toBe("en");
      const label = query(header, "span.luz-search__trigger-label");
      expect(textOf(label), `${route}: the search button`).toBe(words.search);
    }
  });

  it("keeps the catalogs to those words: no site.home, no search.popular, a short search label", () => {
    expect(catalog("en")["site.docs"]).toBe("Documentation");
    expect(catalog("es")["site.docs"]).toBe("Documentación");
    expect(catalog("ar")["site.docs"]).toBe("التوثيق");
    expect(catalog("en")["header.search"]).toBe("Search");
    expect(catalog("es")["header.search"]).toBe("Buscar");
    expect(catalog("ar")["header.search"]).toBe("بحث");
    for (const code of ["en", "es", "ar"]) {
      expect(Object.keys(catalog(code)), code).not.toContain("site.home");
      expect(Object.keys(catalog(code)), code).not.toContain("search.popular");
    }
  });

  it("holds no colour mode: the switcher is in the footer, not in the header", () => {
    for (const route of [...homes, ...DOCS_PAGES, "/404.html"]) {
      const header = headerOf(route);
      expect(query(header, "luz-theme-mode"), `${route}: luz-theme-mode`).toBeNull();
      expect(query(header, "luz-theme-time"), `${route}: luz-theme-time`).toBeNull();
      expect(findAll(header, (n) => n.name === "input" && n.attrs.get("name") === "luz-theme-mode"), `${route}: radios`).toEqual([]);
      expect(findAll(header, (n) => hasClass(n, "luz-theme-mode__button")), `${route}: round button`).toEqual([]);
    }
    for (const route of [...homes, ...DOCS_PAGES]) {
      const footer = query(treeOf(route), "footer");
      expect(query(footer, "luz-theme-time"), `${route}: the footer holds <luz-theme-time>`).toBeTruthy();
      expect(query(footer, "luz-theme-mode"), `${route}: the footer holds <luz-theme-mode>`).toBeTruthy();
      expect(findAll(footer, (n) => n.name === "input" && n.attrs.get("name") === "luz-theme-mode"), `${route}: radios for no-JS (Auto, Light, Dark, High contrast)`).toHaveLength(4);
    }
  });
});

describe("the search dialog", () => {
  it("has no Popular block: nothing shown while idle, no word Popular", () => {
    for (const route of [...homes, ...DOCS_PAGES]) {
      const dialog = query(headerOf(route), "dialog.luz-search");
      expect(dialog, route).toBeTruthy();
      expect(findAll(dialog, (n) => n.attrs.has("data-luz-search-show")), `${route}: [data-luz-search-show]`).toEqual([]);
      expect(textOf(dialog).toLowerCase(), route).not.toMatch(/popular|populares|شائع/);
      expect(dialog.attrs.has("data-luz-label-popular"), route).toBe(false);
    }
  });
});

describe("the drawer the menu button opens", () => {
  const drawerOf = (route) => query(treeOf(route), "nav.luz-sidebar.page-nav");

  it("on the home page lists its sections, then the four sections of the site, Documentation and GitHub, then the languages", () => {
    for (const route of homes) {
      const drawer = drawerOf(route);
      expect(drawer.attrs.has("popover"), route).toBe(true);
      const hrefs = links(drawer).map(href);
      const sections = hrefs.filter((h) => h.startsWith("#"));
      expect(sections.length, `${route}: the sections`).toBeGreaterThan(0);
      expect(hrefs, route).toEqual([...sections, ...SECTIONS.map(([path]) => `${route}${path}/`), docsHref(route), GITHUB, ...homes]);
      const docs = links(drawer).find((a) => href(a) === docsHref(route));
      expect(visibleText(docs), route).toBe(visibleText(links(headerOf(route)).find((a) => href(a) === docsHref(route))));
    }
  });

  it("on the home page labels the languages group, and marks the current language", () => {
    for (const route of homes) {
      const drawer = drawerOf(route);
      const current = links(drawer).filter((a) => a.attrs.get("aria-current") === "page" && homes.includes(href(a)));
      expect(current.map(href), route).toEqual([route]);
    }
  });

  it("on the docs is the docs sidebar, with no link to the home page", () => {
    for (const route of DOCS_PAGES) {
      const drawer = drawerOf(route);
      expect(query(drawer, "ul.docs-nav"), `${route}: the sidebar`).toBeTruthy();
      expect(links(drawer).map(href), route).not.toContain("/");
    }
  });

  it("on the not-found page keeps the site links, the four sections, Documentation and GitHub, and no Home", () => {
    expect(links(drawerOf("/404.html")).map(href)).toEqual([...SECTIONS.map(([path]) => `/${path}/`), "/docs/", GITHUB]);
  });
});

describe("the language list's stylesheet (packages/catalog/src/components/lang-switch.css)", () => {
  const css = read("packages/catalog/src/components/lang-switch.css").replace(/\/\*[\s\S]*?\*\//g, "");
  /** The declarations of every rule whose selector list contains `selector` exactly, joined. */
  const rule = (selector) =>
    [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter(([, sel]) => sel.split(",").map((s) => s.trim()).includes(selector))
      .map(([, , body]) => body)
      .join(";");

  it("hangs the list under its button, on the button's end edge, where anchor positioning exists", () => {
    const supports = css.slice(css.indexOf("@supports (position-anchor"));
    expect(css).toContain("@supports (position-anchor:");
    expect(supports).toMatch(/anchor-name:\s*--luz-lang-switch/);
    expect(supports).toMatch(/position-anchor:\s*--luz-lang-switch/);
    expect(supports).toMatch(/inset-inline-end:\s*anchor\(end\)/);
    // never above --luz-lang-switch-top, so a header that wraps keeps the list under it
    expect(supports).toMatch(/inset-block-start:\s*max\(var\(--luz-lang-switch-top\),\s*calc\(anchor\(bottom\)\s*\+\s*var\(--luz-space-2xs\)\)\)/);
  });

  it("underlines no row, the current one or one under the pointer", () => {
    for (const selector of [".luz-lang-switch__link", ".luz-lang-switch__link:hover", ".luz-lang-switch__link[aria-current]"]) {
      expect(rule(selector), selector).not.toMatch(/text-decoration(?:-[a-z]+)?:\s*(?:underline|[^;]*\s2px)/);
    }
    expect(rule(".luz-lang-switch__link:hover")).toMatch(/text-decoration:\s*none/);
  });

  it("marks the current row with a tick drawn with a border in the brand colour, Highlight in forced colors, a fill and weight 600", () => {
    expect(rule(".luz-lang-switch__link[aria-current]")).toMatch(/font-weight:\s*600/);
    expect(rule(".luz-lang-switch__link[aria-current]")).toMatch(/background:/);
    const tick = rule(".luz-lang-switch__link[aria-current]::before");
    expect(tick).toMatch(/border:\s*solid var\(--luz-brand-primary\)/);
    expect(tick).toMatch(/border-width:/);
    expect(css).toMatch(/@media \(forced-colors: active\)\s*\{\s*\.luz-lang-switch__link\[aria-current\]::before\s*\{[^}]*Highlight/);
  });

  it("gives every row the tick's column, so the names line up", () => {
    const column = rule(".luz-lang-switch__link::before");
    expect(column).toMatch(/content:\s*""/);
    expect(column).toMatch(/inline-size:/);
    expect(column).toMatch(/flex:\s*none/);
  });
});
