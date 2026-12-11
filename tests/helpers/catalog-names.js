/**
 * The names of @luz-ds/catalog after F8 of .claude/plans/ai-and-catalog-only.md (decisions 65 to 69, the table
 * of decision 66, and the tables of .changeset/catalog-names.md). Typed once, by hand, because they are the
 * spec: the tests compare the packages, the docs, `luz-check` and the changeset with this list, never the
 * other way round.
 *
 *   PATTERNS      the 30 stylesheets of the patterns of a kind of site, `components/<block>.css`
 *   ANY_SITE      the patterns whose page says `fits-kinds: any`: no kind owns their file
 *   ELEMENTS      the eleven elements, with their stylesheet and, if they have one, their chunk
 *   LAYOUT        the four that came from core in F7 (unchanged by F8)
 *   CLASSES       old class -> new class, row by row of table 1 of the changeset
 *   TAGS          old element -> new element
 *   FILES         old component file -> new file, as the changeset's table 3 names them
 *   CHUNKS        old chunk -> new chunk (and the export that follows it)
 *   PROPERTIES    old custom property -> new
 *   OLD_PAGES     the slugs of /docs/catalog/<slug>/ that are not pages any more
 *   KEPT          what does not change, and a test must not take for old
 */

/** The 27 patterns, in the order of the cascade (CASCADE of scripts/docs-site/kinds.js, without the four of F7); the four charts after the dashboard came from core on 2026-11-03 (`fits-kinds: app`). */
export const PATTERNS = ["site-header", "masthead", "hero", "main", "section", "stat", "site-footer", "glow", "social", "page-header", "article-header", "article", "post-list", "app-bar", "dashboard", "bar-list", "column-chart", "stacked-bar", "heat-map", "ring", "tool", "choice", "tabbar", "docs-layout", "doc-header", "page-rail", "example", "do-dont", "pager", "page-footer"];

/** The patterns that fit any kind of site (`fits-kinds: any`): every kind links their file, and the home weighs them. The pager joined the social links with the minor tweaks. */
export const ANY_SITE = ["social", "pager"];

/** The four of F7 (core to catalog), whose names F8 keeps. */
export const LAYOUT = ["navbar", "sidebar", "terminal", "timeline"];

/**
 * Stylesheets of catalog with no class, no tag and no script: a rule of the browser's own and nothing more (page-transition.css is one
 * at-rule). They fit any site, have a page of their own and are in no list of classes or elements.
 */
export const SHEETS_ONLY = ["page-transition"];

/** The eleven elements: tag (or class) of each, its stylesheet and its chunk. */
export const ELEMENTS = [
  { name: "search", tag: "luz-search", css: "search", chunk: "search" },
  { name: "cookie-consent", tag: "luz-cookie-consent", css: "cookie-consent", chunk: "cookie-consent" },
  // F8 named it color-mode; the theme-mode plan (2026-10-29) replaced it with the time of day, over core's <luz-theme-mode>
  { name: "theme-time", tag: "luz-theme-time", css: "theme-time", chunk: "theme-time" },
  { name: "lang-switch", tag: "luz-lang-switch", css: "lang-switch", chunk: null },
  { name: "submenu", tag: "luz-submenu", css: "submenu", chunk: null },
  { name: "announcement", tag: "luz-announcement", css: "announcement", chunk: null },
  { name: "faq", tag: "luz-faq", css: "faq", chunk: null },
  // A row of links, each a logo and a name, still (CSS-only, 2026-11)
  { name: "showcase", tag: "luz-showcase", css: "showcase", chunk: null },
  // Content that loops along one line, in two copies: a ticker of phrases, a row of links, a showcase (CSS-only, 2026-11)
  { name: "marquee", tag: "luz-marquee", css: "marquee", chunk: null },
  // The facade of a player of another origin, 2026-11 (the component-gaps plan)
  { name: "embed", tag: "luz-embed", css: "embed", chunk: "embed" },
  // A line chart drawn from the author's own table, 2026-11
  { name: "chart", tag: "luz-chart", css: "chart", chunk: "chart" },
];

/** Table 1 of the changeset: [old class, new class, the old class is `--publication` of the new one]. A part and a modifier keep their name. */
export const CLASSES = [
  ["luz-landing-hero", "luz-hero"],
  ["luz-landing-section", "luz-section"],
  ["luz-landing-stat", "luz-stat"],
  ["luz-landing-glow", "luz-glow"],
  ["luz-landing-main", "luz-main"],
  ["luz-landing-header", "luz-site-header"],
  ["luz-cms-header", "luz-site-header", "publication"],
  ["luz-cms-header--masthead", "luz-masthead"],
  ["luz-landing-footer", "luz-site-footer"],
  ["luz-cms-footer", "luz-site-footer"],
  ["luz-app-header", "luz-app-bar"],
  ["luz-app-dashboard", "luz-dashboard"],
  ["luz-cms-page-header", "luz-page-header"],
  ["luz-cms-article-header", "luz-article-header"],
  ["luz-cms-article", "luz-article"],
  ["luz-cms-toc", "luz-toc"],
  ["luz-docs-shell", "luz-docs-layout"],
  ["luz-docs-page-head", "luz-doc-header"],
  ["luz-docs-rail", "luz-page-rail"],
  ["luz-docs-pager", "luz-pager"],
  ["luz-docs-page-foot", "luz-page-footer"],
  ["luz-docs-example", "luz-example"],
  ["luz-docs-dodont", "luz-do-dont"],
  ["luz-consent", "luz-cookie-consent"],
];

/** Table 2 of the changeset, the elements. */
export const TAGS = [
  ["luz-mode", "luz-theme-time"],
  ["luz-consent", "luz-cookie-consent"],
  ["luz-banner", "luz-announcement"],
];

/** Table 3 of the changeset, the stylesheets: [old name without `.css`, new name]. The F5b names of the 21 files. */
export const FILES = [
  ["landing-hero", "hero"],
  ["landing-section", "section"],
  ["landing-stat", "stat"],
  ["landing-glow", "glow"],
  ["landing-main", "main"],
  ["landing-header", "site-header"],
  ["cms-header", "site-header"],
  ["landing-footer", "site-footer"],
  ["cms-footer", "site-footer"],
  ["app-header", "app-bar"],
  ["app-dashboard", "dashboard"],
  ["cms-page-header", "page-header"],
  ["cms-article-header", "article-header"],
  ["cms-article", "article"],
  ["docs-shell", "docs-layout"],
  ["docs-page-head", "doc-header"],
  ["docs-rail", "page-rail"],
  ["docs-pager", "pager"],
  ["docs-page-foot", "page-footer"],
  ["docs-example", "example"],
  ["docs-dodont", "do-dont"],
  ["consent", "cookie-consent"],
  ["mode", "theme-time"],
  ["banner", "announcement"],
];

/** The chunks of catalog and the subpath of each: [old name, new name]. */
export const CHUNKS = [
  ["mode", "theme-time"],
  ["consent", "cookie-consent"],
];

/** The chunks of catalog that exist now: F8's `color-mode` became `theme-time` in the theme-mode plan. */
export const CHUNK_NOW = { mode: "theme-time", consent: "cookie-consent" };

/** Table 4 of the changeset, the custom properties. */
export const PROPERTIES = [
  ["--luz-landing-glow-x", "--luz-glow-x"],
  ["--luz-landing-glow-start", "--luz-glow-start"],
  ["--luz-landing-title-accent", "--luz-title-accent"],
  ["--luz-cms-toc-top", "--luz-toc-top"],
  ["--luz-docs-rail-top", "--luz-page-rail-top"],
  ["--luz-docs-rail-w", "--luz-page-rail-w"],
  ["--luz-docs-example-w", "--luz-example-w"],
];

/** The slugs of /docs/catalog/<slug>/ that were pages and are not: the 21 patterns of F5b that have a page, and the three elements. */
export const OLD_PAGES = [
  "landing-header", "landing-hero", "landing-section", "landing-stat", "landing-footer",
  "cms-header", "cms-page-header", "cms-article-header", "cms-toc", "cms-footer",
  "app-header", "app-dashboard",
  "docs-shell", "docs-page-head", "docs-rail", "docs-example", "docs-dodont", "docs-pager", "docs-page-foot",
  "mode", "consent", "banner",
];

/** The class blocks of catalog that keep a `docs-` name, as parts of the docs layout (`.luz-docs-main` and `.luz-docs-nav`) or its block. */
export const DOCS_KEPT = ["luz-docs-layout", "luz-docs-main", "luz-docs-nav"];

/**
 * What F8 does not change and a scan for old names must leave alone: `getConsent()`, the `data-luz-consent*` attributes,
 * the `--luz-consent-h` property, the `luz-consent` key of localStorage and the `luz:consent` event. (Core's `luz-mode-*` classes
 * were kept here until the theme-mode plan renamed them, with no alias, to `luz-theme-mode__*`.)
 */
export const KEPT = ["getConsent", "data-luz-consent", "--luz-consent-h", "luz:consent"];

/**
 * The names the theme-mode plan (2026-10-29) took out, with no alias: what replaced each. Old tag, class, chunk and event of the color
 * mode, and of core's switcher, against the elements of core and catalog.
 */
export const THEME_MODE = {
  tags: [["luz-color-mode", "luz-theme-time"]],
  classes: [
    ["luz-mode-switcher", "luz-theme-mode__group"],
    ["luz-mode-btn", "luz-theme-mode__option"],
    ["luz-mode-cycle", "luz-theme-mode__button"],
  ],
  chunks: [["color-mode", "theme-time"]],
  events: [["luz-color-mode:change", "luz-theme-time:change"]],
};

/** A regular expression for an old class name as a whole word (`luz-cms-toc` but not `luz-cms-toc-top`'s property). */
export const oldClassPattern = () => new RegExp(`(?<![\\w-])(?:${CLASSES.map(([old]) => old).filter((o) => o !== "luz-consent").join("|")})(?![a-z0-9-])`);
