/**
 * F6 step 6, the text (.claude/plans/specs/f6-languages.md sections 5.3 and 6,
 * and its "Review answers (2026-10-15)", which are binding). The files are read
 * as text; no browser, no build. After F6 English is the only language in the
 * entry: every text that said "English and Spanish ship built in" says what is
 * true now, and the new rules are written where a contributor looks.
 *
 *   - packages/core/README.md: the "Keys:" list is the keys of `en`; Spanish
 *     is not "built in"; loadLocales(), and the rule of the standalone modules
 *   - dev/LANGUAGES.md: "Adding a language to core's scripts", beside "Adding a
 *     language to the home page", with the JSON checklist and the value rules
 *   - VERSIONING.md: loadLocales() and @luz-ds/core/i18n/<code> are public
 *   - get-started/javascript.html: an h3 #js-languages (an h3 is not a row of
 *     the A-Z index of a `toc: h2` page) and no "English and Spanish"
 *   - catalog/timeline.html (it was components/timeline.html until F7), PRINCIPLES.md, EXCEPTIONS.md (EX-010)
 *   - accessibility.html: the known issues the accessibility review asked for
 *   - SECURITY.md: a CSP without 'strict-dynamic' blocks the language chunk
 *   - the A-Z page stays under the page ceiling of budgets.json, from the
 *     generator, not typed
 *   - .changeset/core-languages.md: core minor with a Breaking: paragraph
 */
import { readFileSync } from "node:fs";
import { Buffer } from "node:buffer";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { buildSite, relativizeLinks, scanSite } from "../scripts/docs-site/site.js";
import { decodeEntities, readHtml } from "../scripts/docs-site/html.js";
import { readPage } from "./helpers/page-facts.js";
import { enDictionary, readCore } from "./helpers/i18n-source.js";
import { warnIfOver } from "./helpers/warn-if-over.js";
import { releaseNotes } from "./helpers/release-notes.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (path) => readFileSync(`${root}${path}`, "utf-8");
const en = enDictionary(readCore("i18n.js"));

/** The text of a markdown file between a heading line and the next line that starts with one of `until`. */
const section = (text, heading, until = /\n#{1,3} /) => {
  const start = text.indexOf(heading);
  expect(start, `"${heading}" is in the file`).toBeGreaterThanOrEqual(0);
  const rest = text.slice(start + heading.length);
  const end = rest.search(until);
  return end === -1 ? rest : rest.slice(0, end);
};

/** The English-and-Spanish-built-in wording of before F6, in any of its forms. */
const BUILT_IN = /English (?:and|or) Spanish|`en` and `es`|\(`en`\) and Spanish|Spanish[^.]{0,40}built in|built in[^.]{0,40}Spanish/i;

/** The text of markup: inline tags vanish (so "(<code>x</code>)" reads "(x)"), block tags are a space. */
const INLINE = "a|abbr|b|cite|code|em|i|kbd|mark|q|small|span|strong|sub|sup";
const flat = (html) =>
  decodeEntities(
    html
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(new RegExp(`</?(?:${INLINE})\\b[^>]*>`, "gi"), "")
      .replace(/<[^>]*>/g, " "),
  )
    .replace(/\s+/g, " ")
    .trim();

/* ---- packages/core/README.md ------------------------------------------------ */

describe("packages/core/README.md, the Language section", () => {
  const readme = read("packages/core/README.md");
  const language = section(readme, "## Language\n", /\n## /);

  it("lists as its keys exactly the keys of en (no key missing, none that en does not have)", () => {
    const line = section(language, "Keys:", /A key in camelCase/);
    const listed = [...line.matchAll(/`([a-z][A-Za-z]*)`/g)].map((m) => m[1]);
    expect([...new Set(listed)].sort()).toEqual(Object.keys(en).sort());
  });

  it("does not say that English and Spanish ship built in: Spanish is a file fetched for the pages in Spanish", () => {
    expect(language).not.toMatch(BUILT_IN);
    expect(language).toMatch(/Spanish/);
    expect(language).toMatch(/lazy|fetch|loads?\b|file/i);
  });

  it("names loadLocales(), and the rule of the standalone modules: await it before the init functions that write text", () => {
    expect(language).toMatch(/loadLocales\(\)/);
    expect(language).toMatch(/await loadLocales\(\)/);
    for (const call of ["initHighlight()", "initPlayers()"]) expect(language, call).toContain(call);
    expect(language, "the colour mode button writes no string of its own: it needs no wait").not.toContain("initThemeCycle()");
  });

  it("names the author route: data-luz-label-* and registerLocale() for a language LUZ does not ship", () => {
    expect(language).toContain("data-luz-label-");
    expect(language).toMatch(/registerLocale\(/);
  });
});

/* ---- dev/LANGUAGES.md, which AGENTS.md sends to ------------------------------- */

describe("dev/LANGUAGES.md", () => {
  const agents = read("AGENTS.md");
  const guide = read("dev/LANGUAGES.md");
  const HOME = "## Adding a language to the home page";
  const CORE = "## Adding a language to core's scripts";

  it("has \"Adding a language to core's scripts\" beside \"Adding a language to the home page\", and Common workflows of AGENTS.md sends to both", () => {
    expect(guide).toContain(HOME);
    expect(guide).toContain(CORE);
    const workflows = section(agents, "## Common workflows", /\n## /);
    expect(workflows).toContain("./dev/LANGUAGES.md#adding-a-language-to-the-home-page");
    expect(workflows).toContain("./dev/LANGUAGES.md#adding-a-language-to-cores-scripts");
  });

  describe("its checklist", () => {
    const list = () => section(guide, CORE, /\n#{1,3} |\n---\n/);

    it("starts from a JSON file: packages/core/src/i18n/<code>.json, never a JavaScript file", () => {
      expect(list()).toContain("packages/core/src/i18n/<code>.json");
    });

    it("names the literal `files` map of i18n.js, the budget row, the snippets line and check-pack --update", () => {
      const text = list();
      expect(text).toMatch(/`files`/);
      expect(text).toContain("i18n.js");
      expect(text).toContain("budgets.json");
      expect(text).toContain("core JS lazy chunk: i18n-<code>");
      expect(text).toContain("scripts/docs-site/snippets.js");
      expect(text).toContain("node scripts/check-pack.js --update");
    });

    it("runs the build and the gates: pnpm core:build, check:size, test:unit and check:strings", () => {
      const text = list();
      for (const command of ["pnpm core:build", "pnpm check:size", "pnpm test:unit", "pnpm check:strings"]) expect(text, command).toContain(command);
    });

    it("states the rules of a value: the keys and {placeholders} of English, at most 3 x + 40, no `://`, `www.` or `@`, isolates in a right-to-left language", () => {
      const text = list();
      expect(text).toMatch(/placeholder/i);
      expect(text).toMatch(/\b3\s*(?:x|×)/i);
      for (const banned of ["`://`", "`www.`", "`@`"]) expect(text, banned).toContain(banned);
      expect(text).toMatch(/isolate/i);
      expect(text).toMatch(/\$header/);
    });

    it("says that a language for core does not translate <luz-search> or <luz-cookie-consent>", () => {
      const text = list();
      expect(text).toContain("luz-search");
      expect(text).toContain("luz-cookie-consent");
    });
  });

  it("no longer says that i18n.js ships en and es; it names loadLocales and the /i18n/<code> export", () => {
    const coreJs = read("dev/CORE-JS.md");
    const row = coreJs.split("\n").find((line) => line.startsWith("| `i18n.js`"));
    expect(row, "the i18n.js row of the module table in dev/CORE-JS.md").toBeTruthy();
    expect(row).not.toMatch(BUILT_IN);
    expect(row).toContain("loadLocales");
    expect(coreJs).toContain("`/i18n/<code>`");
    expect(agents).toContain("dev/CORE-JS.md");
  });
});

/* ---- AGENTS.md, the docs in three languages ------------------------------------ */

// docs-i18n-decisions.md: the docs are in English and Spanish (/es/docs/; Arabic /ar/docs/ is planned), a language is opt-in by
// folder (D1), a translation is published with a notice until a named reader reviews it (D5, D16, D17). Allowed to
// stay red until the docs phase of the work (phase 10 of the design).
describe("AGENTS.md, the docs in three languages", () => {
  const agents = read("AGENTS.md");
  const guide = read("dev/LANGUAGES.md");
  const workflows = () => section(agents, "## Common workflows", /\n## /);
  const ADD = "## Adding a language to the docs";
  const TRANSLATE = "## Translating a docs page";

  it("no longer says that the docs and the 404 are English, or that the docs render the shared partials with the English catalog", () => {
    expect(agents).not.toContain("the docs and the 404 are English");
    expect(agents).not.toContain("the docs pages render them with the English catalog");
    // A link from another language into the docs no longer always says hreflang="en": it goes to the docs of its language
    expect(agents).not.toMatch(/Links from another language into the docs get `hreflang="en"` automatically;/);
  });

  it("has \"Adding a language to the docs\" and \"Translating a docs page\" beside the other two language recipes, and Common workflows of AGENTS.md sends to them", () => {
    for (const heading of ["## Adding a language to the home page", "## Adding a language to core's scripts", ADD, TRANSLATE]) expect(guide, heading).toContain(heading);
    expect(workflows()).toContain("./dev/LANGUAGES.md#translating-a-docs-page");
    expect(workflows()).toMatch(/core's scripts or to the docs/);
  });

  // The bullet moved out of AGENTS.md into dev/DOCS-SITE.md (owner, 2026-10-19); Arabic docs are planned, the home page alone is in Arabic for now
  it("the Languages bullet of the docs generator (dev/DOCS-SITE.md) names the route /es/docs/ and the 404, and says Arabic is on the home page only for now", () => {
    const bullet = read("dev/DOCS-SITE.md").split("\n").find((line) => line.startsWith("- Languages:"));
    expect(bullet, "the Languages bullet").toBeTruthy();
    expect(bullet).toContain("/es/docs/");
    expect(bullet).not.toContain("/ar/docs/");
    expect(bullet).toMatch(/404/);
    expect(bullet).toMatch(/Arabic is on the home page only/);
    expect(agents.split("\n").some((line) => line.startsWith("- Languages:")), "AGENTS.md no longer holds it").toBe(false);
  });

  describe("Adding a language to the docs", () => {
    const text = () => section(guide, ADD, /\n#{1,3} |\n---\n/);

    it("starts from the folder, which is the opt-in: apps/docs/i18n/<code>/ with strings.json, and the language in the home's registry", () => {
      expect(text()).toContain("apps/docs/i18n/<code>/");
      expect(text()).toContain("strings.json");
      expect(text()).toContain("apps/landing/i18n/locales.json");
    });

    it("says the keys are those of the English catalog plus the ones derived from site.json, and that the build fails with file:line", () => {
      expect(text()).toContain("apps/docs/i18n/en/strings.json");
      expect(text()).toContain("site.json");
      expect(text()).toMatch(/file:line/);
    });

    it("says how a right-to-left language gets the strings core's scripts write (registerLocale from a JSON the app owns) and to check 320 px", () => {
      expect(text()).toMatch(/registerLocale\(/);
      expect(text()).toMatch(/320 px/);
    });

    it("runs the gates: pnpm test:unit, pnpm check:strings, pnpm check:i18n and pnpm pages:build", () => {
      for (const command of ["pnpm test:unit", "pnpm check:strings", "pnpm check:i18n", "pnpm pages:build"]) expect(text(), command).toContain(command);
    });
  });

  describe("Translating a docs page", () => {
    const text = () => section(guide, TRANSLATE, /\n#{1,3} |\n---\n/);

    it("puts the translation in apps/docs/i18n/<code>/pages/ under the same path as the English page, with title, description, source, reviewed and reviewer", () => {
      expect(text()).toContain("apps/docs/i18n/<code>/pages/");
      for (const key of ["title", "description", "keywords", "source", "reviewed", "reviewer"]) expect(text(), key).toContain(`\`${key}\``);
    });

    it("says what stays English: the code in <pre> and <code> byte for byte, and what the parity test holds (ids, headings, link targets, figures)", () => {
      expect(text()).toMatch(/<pre>/);
      expect(text()).toMatch(/byte/i);
      expect(text()).toMatch(/parity/i);
    });

    it("states the machine-translation rule for the docs: an agent's translation is published with reviewed: false and its notice, and the flag changes only with a named reviewer", () => {
      const rule = text();
      expect(rule).toContain("reviewed: false");
      expect(rule).toContain("reviewed: true");
      expect(rule).toMatch(/notice/i);
      expect(rule).toMatch(/reviewer/);
    });

    it("says an English edit makes `source` stale, that pnpm check:i18n lists it and that --strict blocks a release", () => {
      const rule = text();
      expect(rule).toContain("pnpm check:i18n");
      expect(rule).toContain("--strict");
      expect(rule).toMatch(/stale/i);
    });

    it("points to the glossary and the rules of the translators: dev/TRANSLATING.md", () => {
      expect(text()).toContain("dev/TRANSLATING.md");
    });
  });

  it("keeps the rule for core's own language files: not accepted without a reader of the language who says so", () => {
    expect(guide).toContain("A machine translation is not accepted without a reader of the language who says so.");
  });
});

/* ---- VERSIONING.md ---------------------------------------------------------- */

describe("VERSIONING.md names the language surface as public", () => {
  const versioning = read("VERSIONING.md");
  const row = (name) => versioning.split("\n").find((line) => line.startsWith(`| **${name}**`)) ?? "";

  it("loadLocales() is in the JS row or the Text row", () => {
    expect(row("JS") + row("Text")).toMatch(/loadLocales/);
  });

  it("the @luz-ds/core/i18n/<code> default export (a dictionary) is in the JS row or the Text row", () => {
    expect(row("JS") + row("Text")).toMatch(/@luz-ds\/core\/i18n\/<code>|\.\/i18n\/\*/);
  });
});

/* ---- get-started/javascript.html -------------------------------------------- */

describe("get-started/javascript.html", () => {
  const page = readPage("get-started/javascript.html");
  const { headings } = readHtml(page.body, page.rel);
  const text = flat(page.body);

  it("has an h3 #js-languages \"Languages and the strings scripts write\" under the h2 #js-modules, before #js-without", () => {
    const at = headings.findIndex((h) => h.id === "js-languages");
    expect(at, "an element with id js-languages").toBeGreaterThanOrEqual(0);
    expect(headings[at].level, "an h3: an h2 is a new row of the A-Z index").toBe(3);
    expect(headings[at].text).toBe("Languages and the strings scripts write");
    const h2s = headings.filter((h) => h.level === 2).map((h) => h.id);
    const before = headings.slice(0, at).filter((h) => h.level === 2).at(-1);
    expect(before?.id).toBe("js-modules");
    expect(h2s).toContain("js-without");
  });

  describe("the section", () => {
    const sectionText = () => {
      const start = page.body.search(/<h3\b[^>]*\bid="js-languages"/);
      expect(start, "#js-languages is an h3").toBeGreaterThanOrEqual(0);
      const rest = page.body.slice(start + 1);
      const end = rest.search(/<h[23]\b/);
      return flat(end === -1 ? rest : rest.slice(0, end));
    };

    it("says how a language is loaded: English in the entry, the others fetched for the pages that declare them, loadLocales()", () => {
      const s = sectionText();
      expect(s).toMatch(/loadLocales\(\)/);
      expect(s).toMatch(/English/);
      expect(s).toMatch(/lang/);
      expect(s).toMatch(/await loadLocales\(\)/);
    });

    it("gives the author route: data-luz-label-* on <html> or <body>, and registerLocale() before boot", () => {
      const s = sectionText();
      expect(s).toContain("data-luz-label-");
      expect(s).toMatch(/<html>|<body>/);
      expect(s).toMatch(/registerLocale\(/);
      expect(s).toMatch(/before/i);
    });

    it("says how to check the file: an import map with integrity (modulepreload is only a hint), on a page in that language only", () => {
      const s = sectionText();
      expect(s).toMatch(/import map/i);
      expect(s).toMatch(/integrity/);
      expect(s).toMatch(/modulepreload/);
      expect(s).toMatch(/hint/i);
    });

    it("lists the steps of a language: the JSON file, the files map, the budget row", () => {
      const s = sectionText();
      expect(s).toMatch(/i18n\/<code>\.json/);
      expect(s).toMatch(/budget/i);
    });
  });

  it("no longer says English and Spanish ship built in", () => {
    expect(text).not.toMatch(BUILT_IN);
  });
});

/* ---- components/timeline.html ----------------------------------------------- */

describe("catalog/timeline.html", () => {
  const text = flat(readPage("catalog/timeline.html").body);

  it("no longer says English and Spanish are what the buttons come in", () => {
    expect(text).not.toMatch(/English (and|or) Spanish/);
  });

  it("says the language of the page when LUZ ships it, or yours through data-luz-label-*; a language added with registerLocale() reaches it only through initTimeline(document, t) (EX-010, F7)", () => {
    expect(text).toContain("the language of the page when LUZ ships it (English, Spanish)");
    expect(text).toMatch(/data-luz-label-\*/);
    expect(text).toContain("@luz-ds/catalog/timeline");
    expect(text).toMatch(/registerLocale\(\)[^.]*does not reach/);
    expect(text).toContain("initTimeline(document, t)");
  });
});

/* ---- PRINCIPLES.md ---------------------------------------------------------- */

describe("PRINCIPLES.md", () => {
  const principles = read("PRINCIPLES.md");

  it("SR-7 says English is in the entry and every other language is a lazy file; nothing says both ship built in", () => {
    const bullet = principles.split("\n").find((line) => line.startsWith("- **Generated text comes from the dictionary"));
    expect(bullet, "the SR-7 bullet").toBeTruthy();
    expect(bullet).toMatch(/English is in the entry/);
    expect(bullet).toMatch(/lazy/);
    expect(bullet).toContain("loadLocales()");
    expect(bullet).not.toMatch(BUILT_IN);
  });

  it("the checklist says the strings come from the dictionary in the page's language, not in English and Spanish", () => {
    const line = principles.split("\n").find((l) => l.includes("Generated strings come from the i18n dictionary"));
    expect(line, "the checklist line").toBeTruthy();
    expect(line).not.toMatch(BUILT_IN);
  });
});

/* ---- EXCEPTIONS.md ---------------------------------------------------------- */

describe("EXCEPTIONS.md EX-010", () => {
  const row = read("EXCEPTIONS.md").split("\n").find((line) => line.startsWith("| EX-010 "));

  it("exists, and says when to remove it", () => {
    expect(row, "the EX-010 row").toBeTruthy();
    expect(row).toMatch(/Remove when/);
  });

  it("does not propose an i18n chunk that the entry and the chunks both import (SEC-CHUNK-2 forbids a chunk that imports)", () => {
    expect(row).not.toMatch(/an `i18n` chunk/);
    expect(row).not.toMatch(/both import/);
  });

  it("says it can go when a chunk may read core's dictionary without importing it", () => {
    expect(row).toContain("without importing it");
  });
});

/* ---- accessibility.html ----------------------------------------------------- */

describe("the accessibility statement names what the languages leave open", () => {
  const page = readPage("accessibility.html");
  const from = page.body.indexOf('id="h-a11y-known"');
  const known = page.body.slice(from, page.body.indexOf("<h2", from + 10) === -1 ? undefined : page.body.indexOf("<h2", from + 10));
  const items = [...known.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => flat(m[1]));
  const normal = (s) => s.replace(/`/g, "").replace(/\s+/g, " ");

  it("pins the statement of the legacy luz-theme-apply-btn buttons, word for word", () => {
    const statement = normal(
      "On a page in another language, the Apply theme / Applied buttons of the legacy custom-theme markup (`luz-theme-apply-btn`) are in English until the first theme change, unless the page sets `data-luz-label-apply-theme` and `data-luz-label-theme-applied`. Not tested with a screen reader.",
    );
    expect(items.some((item) => item.includes(statement)), "a known issue with that text").toBe(true);
  });

  it("says that a language LUZ does not ship falls back to English (WCAG 3.1.2) and gives the author route", () => {
    const item = items.find((i) => /3\.1\.2/.test(i) && /English/.test(i) && /data-luz-label-/.test(i));
    expect(item, "a known issue that names 3.1.2, English and data-luz-label-*").toBeTruthy();
    expect(item).toMatch(/registerLocale\(/);
    expect(item).toMatch(/<html>|<body>/);
  });

  it("says that a language file that cannot load leaves the labels in English inside a page in another language", () => {
    const item = items.find((i) => /language file/i.test(i) && /English/.test(i));
    expect(item, "a known issue about a language file that does not load").toBeTruthy();
    expect(item).toMatch(/screen reader/i);
  });

  it("keeps saying that NVDA, JAWS, VoiceOver and TalkBack have not been tried, and never claims the labels are never in English", () => {
    const text = flat(page.body);
    expect(text).toMatch(/NVDA, JAWS, VoiceOver, TalkBack/);
    expect(text).not.toMatch(/none in English/i);
  });
});

/* ---- SECURITY.md ------------------------------------------------------------ */

describe("SECURITY.md, the CSP", () => {
  it("has a paragraph saying a hash or nonce CSP without 'strict-dynamic' blocks the language chunk and the page falls back to English", () => {
    const paragraphs = read("SECURITY.md").split(/\n\s*\n/);
    const found = paragraphs.find((p) => /strict-dynamic/.test(p) && /nonce|hash/i.test(p) && /language/i.test(p) && /English/.test(p));
    expect(found, "a paragraph with strict-dynamic, nonce or hash, language and English").toBeTruthy();
  });
});

/* ---- the A-Z page ----------------------------------------------------------- */

describe("the A-Z pages should stay under the page ceiling (a warning, to optimise, when over: owner, 2026-11-02)", () => {
  // The site is built once for both routes: the build renders every page in every language, so it is slow.
  let built;
  const buildOnce = () => (built ??= buildSite(scanSite(`${root}apps/docs`, root)));
  // The timeout is long on purpose: the first test to run pays for the whole build, and a loaded machine makes it slower.
  it.each(["/docs/a-z/", "/docs/a-z/m-z/"])("%s renders, with relative links as the Pages build writes it, and warns when over the 'docs page HTML' ceiling of budgets.json (less a margin for the asset tags Vite adds)", { timeout: 60_000 }, (route) => {
    const { budgets } = JSON.parse(read("budgets.json"));
    const row = budgets.find((b) => b.glob === "docs/**/*.html");
    expect(row, "the docs page HTML row of budgets.json").toBeTruthy();
    const { rendered } = buildOnce();
    expect(rendered.has(route), `${route} is rendered`).toBe(true);
    const html = relativizeLinks(rendered.get(route), route, new Set(rendered.keys()));
    // The built file is a little larger than the generator's: Vite writes the script and link tags (96 bytes in 2026-10)
    const ASSET_TAGS = 256;
    warnIfOver(`docs page ${route}`, Buffer.byteLength(html) + ASSET_TAGS, row.max);
    expect(row.max, "the docs page target is not raised").toBe(80 * 1024);
  });
});

/* ---- the changeset ---------------------------------------------------------- */

describe("the changeset of core's languages", () => {
  // .changeset/core-languages.md, or its entry in the CHANGELOG of core once the Version Packages PR consumed it
  const breaking = (note) => note.body.split(/\n\s*\n/).find((p) => p.startsWith("Breaking:") && p.includes("loadLocales()"));
  const note = releaseNotes(root).find((n) => n.bumps.some((b) => b.name === "@luz-ds/core") && breaking(n));
  const [, front, body] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(note?.text ?? "") ?? [];

  it("releases @luz-ds/core as a minor", () => {
    expect(front, "front matter").toBeTruthy();
    expect(front).toMatch(/^"@luz-ds\/core": minor$/m);
  });

  it("has a Breaking: paragraph that tells a standalone consumer to await loadLocales()", () => {
    const paragraph = body.split(/\n\s*\n/).find((p) => p.startsWith("Breaking:"));
    expect(paragraph, "a paragraph that starts with Breaking:").toBeTruthy();
    expect(paragraph).toContain("loadLocales()");
    expect(paragraph).toContain("@luz-ds/core/i18n");
  });
});
