/**
 * "With a bundler or framework" (F4 step 9, spec f4-customisation.md 3.2):
 * apps/docs/pages/get-started/bundler.html says how to import LUZ in Astro
 * and in any tool that resolves package names. The facts it states are held
 * against the source, so the page cannot drift:
 *
 *   - every `@luz-ds/<pkg>/<subpath>` it writes is an entry of that
 *     package's `exports` (a `./components/*` pattern resolves to a file the
 *     package ships), and the exports table lists exactly the keys;
 *   - the peer range it quotes is the one core declares;
 *   - it says which starters are built (examples/: Astro, Vue and React),
 *     and claims nothing for Next, Nuxt or SvelteKit;
 *   - `vite.ssr.noExternal` is offered as a fix, never as a requirement.
 *
 * Its code blocks are the files of examples/ (tests/app-page.test.js), which
 * scripts/check-examples.js builds and opens with the packages of the commit.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PACKAGES, PUBLISHED } from "../scripts/luz-packages.js";
import { columnOf, declaredTokens, h2Ids, linksOf, packFiles, preOf, readPage, repo, sectionsOf, sentencesOf, tablesOf, textOf } from "./helpers/page-facts.js";

const IDS = ["imports", "order", "astro", "vue", "react", "others", "typescript", "fonts", "cdn", "problems"];

const page = readPage("get-started/bundler.html");
const sections = sectionsOf(page.body);
const section = (id) => {
  const s = sections.get(id);
  if (!s) throw new Error(`bundler.html has no <h2 id="${id}">`);
  return s.html;
};
/** What a reader reads in a section: its text and its code blocks. */
const readable = (id) => `${textOf(section(id))}\n${preOf(section(id)).join("\n")}`;

const pkgJson = (name) => JSON.parse(readFileSync(join(repo, "packages", name, "package.json"), "utf-8"));
/** The entries of `exports`, each as the file it names (a stylesheet's is an object: its types, then its file). */
const exportsOf = (name) => Object.fromEntries(Object.entries(pkgJson(name).exports).map(([key, entry]) => [key, entry.default ?? entry]));

/** `@luz-ds/<pkg>/<subpath>` names written anywhere on the page, code blocks included. */
function specifiers() {
  const all = `${textOf(page.body)}\n${preOf(page.body).join("\n")}`;
  const found = new Set();
  for (const m of all.matchAll(/@luz-ds\/([a-z]+)((?:\/[A-Za-z0-9_.*<>-]+)*)/g)) {
    found.add(`@luz-ds/${m[1]}${m[2]}`.replace(/[.,;:)]+$/, ""));
  }
  return [...found];
}

/** The entry of `exports` a specifier resolves to: { key, rest } (rest: what a `*` stands for), or null. */
function resolveSpecifier(spec) {
  const [, name, sub = ""] = /^@luz-ds\/([a-z]+)(\/.*)?$/.exec(spec);
  const map = exportsOf(name);
  const want = sub ? `.${sub}` : ".";
  if (want in map) return { name, key: want, rest: null };
  for (const key of Object.keys(map)) {
    if (!key.includes("*")) continue;
    const [head, tail] = key.split("*");
    if (want.startsWith(head) && want.endsWith(tail) && want.length > head.length + tail.length) {
      return { name, key, rest: want.slice(head.length, want.length - tail.length) };
    }
  }
  return null;
}

describe("the page is its ten sections", () => {
  it("has an h2 for imports, order, astro, vue, react, others, typescript, fonts, cdn and problems, in that order", () => {
    expect(h2Ids(page)).toEqual(IDS);
  });
});

describe("every import the page writes exists", () => {
  it("names the imports the spec shows", () => {
    const names = specifiers();
    for (const spec of ["@luz-ds/tokens/css", "@luz-ds/core/css", "@luz-ds/core", "@luz-ds/catalog/components/search.css", "@luz-ds/tokens/tokens.css"]) {
      expect(resolveSpecifier(spec), `${spec} is not an export: the spec's list is stale`).not.toBeNull();
      expect(names, `the page never writes ${spec}`).toContain(spec);
    }
  });

  it("never writes a catalog bundle: `@luz-ds/catalog/css` and `/css/min` do not exist (F5a)", () => {
    const names = specifiers();
    for (const spec of ["@luz-ds/catalog/css", "@luz-ds/catalog/css/min", "@luz-ds/catalog/print.css"]) {
      expect(resolveSpecifier(spec), `${spec} is still an export`).toBeNull();
      expect(names, `the page still writes ${spec}`).not.toContain(spec);
    }
  });

  it("resolves every specifier with a subpath to an entry of the matching package.json exports", () => {
    const names = specifiers();
    expect(names.length).toBeGreaterThan(0);
    for (const spec of names) {
      const name = /^@luz-ds\/([a-z]+)/.exec(spec)[1];
      expect(PUBLISHED, `${spec}: @luz-ds/${name} is not a published package`).toContain(name);
      // a bare name is a package named in prose or the "." import: only the subpaths are looked up
      if (spec === `@luz-ds/${name}`) continue;
      expect(resolveSpecifier(spec), `${spec} is not in the exports of @luz-ds/${name}`).not.toBeNull();
    }
  });

  it("points every ./components/* import at a stylesheet the package ships", () => {
    const withFile = specifiers().filter((s) => /\/components\/[^<*]+$/.test(s));
    expect(withFile.length, "write at least one component import by name, e.g. @luz-ds/core/components/button.css").toBeGreaterThan(0);
    for (const spec of withFile) {
      const hit = resolveSpecifier(spec);
      expect(hit?.rest, spec).toBeTruthy();
      const target = exportsOf(hit.name)[hit.key].replace("*", hit.rest).replace(/^\.\//, "");
      expect(packFiles(hit.name), `${spec} -> ${target} is not in pack-files.txt`).toContain(target);
      const base = hit.rest.replace(/\.min\.css$|\.css$/, "");
      expect(existsSync(join(repo, "packages", hit.name, "src/components", `${base}.css`)), `${spec}: no src/components/${base}.css`).toBe(true);
    }
  });

  it("writes only custom properties that exist", () => {
    const known = declaredTokens();
    const text = `${textOf(page.body)}\n${preOf(page.body).join("\n")}`;
    const used = [...new Set([...text.matchAll(/--luz-[a-z0-9-]+/g)].map((m) => m[0].replace(/-+$/, "")))];
    expect(used.length).toBeGreaterThan(0);
    for (const token of used) expect(known.has(token), `${token} is not declared by tokens or core settings`).toBe(true);
  });
});

describe("the exports table equals the exports of each package", () => {
  // One table in #imports: a row per export. Columns "Package" (the
  // <code>@luz-ds/<name></code>) and "Export" (the <code>./css</code> key).
  const table = () => {
    const found = tablesOf(section("imports")).find((t) => columnOf(t, /^package/i) >= 0 && columnOf(t, /^export/i) >= 0);
    if (!found) throw new Error('#imports has no table with a "Package" and an "Export" column');
    return found;
  };

  it("has a table with a Package column and an Export column in #imports", () => {
    expect(() => table()).not.toThrow();
  });

  it.each(PACKAGES)("lists every key of @luz-ds/%s, and no other", (name) => {
    const t = table();
    const pkgCol = columnOf(t, /^package/i);
    const keyCol = columnOf(t, /^export/i);
    const listed = t.rows
      .filter((r) => r.cells[pkgCol].text.replace(/\s/g, "") === `@luz-ds/${name}`)
      .map((r) => r.cells[keyCol].codes[0] ?? r.cells[keyCol].text);
    // "./package.json" is an export, not an import anyone writes: the page may leave it out
    const expected = Object.keys(exportsOf(name)).filter((k) => k !== "./package.json").sort();
    expect(listed.filter((k) => k !== "./package.json").sort()).toEqual(expected);
  });
});

describe("the languages of core (F6): ./i18n/* is an export, and the page lists it", () => {
  it("core exports ./i18n/* as ./dist/i18n-*.js, a pattern like ./components/*", () => {
    expect(exportsOf("core")["./i18n/*"]).toBe("./dist/i18n-*.js");
    expect(exportsOf("core")["./i18n"], "the module with loadLocales() is still ./i18n").toBe("./dist/i18n.js");
  });

  it("the exports table has a row for @luz-ds/core with the export ./i18n/*", () => {
    const t = tablesOf(section("imports")).find((x) => columnOf(x, /^package/i) >= 0 && columnOf(x, /^export/i) >= 0);
    const pkgCol = columnOf(t, /^package/i);
    const keyCol = columnOf(t, /^export/i);
    const keys = t.rows
      .filter((r) => r.cells[pkgCol].text.replace(/\s/g, "") === "@luz-ds/core")
      .map((r) => r.cells[keyCol].codes[0] ?? r.cells[keyCol].text);
    expect(keys).toContain("./i18n/*");
  });

  it("@luz-ds/core/i18n/es resolves to a file the package ships, built from src/i18n/es.json", () => {
    const hit = resolveSpecifier("@luz-ds/core/i18n/es");
    expect(hit?.rest, "@luz-ds/core/i18n/es is not covered by an export").toBe("es");
    const target = exportsOf("core")[hit.key].replace("*", hit.rest).replace(/^\.\//, "");
    expect(target).toBe("dist/i18n-es.js");
    expect(packFiles("core"), `${target} is not in pack-files.txt`).toContain(target);
    expect(existsSync(join(repo, "packages/core/src/i18n/es.json"))).toBe(true);
  });
});

describe("the themes of tokens: ./themes/*.css is an export, and the page lists it", () => {
  it("tokens exports ./themes/*.css as ./dist/themes/*.css, a pattern like ./components/*", () => {
    expect(exportsOf("tokens")["./themes/*.css"]).toBe("./dist/themes/*.css");
  });

  it("the exports table has a row for @luz-ds/tokens with the export ./themes/*.css", () => {
    const t = tablesOf(section("imports")).find((x) => columnOf(x, /^package/i) >= 0 && columnOf(x, /^export/i) >= 0);
    const pkgCol = columnOf(t, /^package/i);
    const keyCol = columnOf(t, /^export/i);
    const keys = t.rows.filter((r) => r.cells[pkgCol].text.replace(/\s/g, "") === "@luz-ds/tokens").map((r) => r.cells[keyCol].codes[0] ?? r.cells[keyCol].text);
    expect(keys).toContain("./themes/*.css");
  });

  it("@luz-ds/tokens/themes/oslo.css resolves to a file the package ships, built from src/themes/oslo.css", () => {
    const hit = resolveSpecifier("@luz-ds/tokens/themes/oslo.css");
    expect(hit?.rest, "@luz-ds/tokens/themes/oslo.css is not covered by an export").toBe("oslo");
    const target = exportsOf("tokens")[hit.key].replace("*", hit.rest).replace(/^\.\//, "");
    expect(target).toBe("dist/themes/oslo.css");
    expect(packFiles("tokens"), `${target} is not in pack-files.txt`).toContain(target);
    expect(existsSync(join(repo, "packages/tokens/src/themes/oslo.css"))).toBe(true);
  });
});

describe("what the page claims about its own build", () => {
  it("says what is tested and links the three starters, which exist", () => {
    expect(textOf(section("astro"))).toMatch(/built, type-checked and opened in a browser/);
    for (const name of ["astro", "vue", "react"]) {
      expect(linksOf(section("astro")).map((l) => l.href)).toContain(`https://github.com/nandomunoz/luz/tree/main/examples/${name}`);
    }
    for (const { href } of linksOf(page.body)) {
      const path = /\/luz\/tree\/main\/(.*)$/.exec(href)?.[1];
      if (path) expect(existsSync(join(repo, path)), href).toBe(true);
    }
  });

  it("links the own documentation of Next, Nuxt and SvelteKit", () => {
    const links = linksOf(section("others")).filter((l) => /^https:\/\//.test(l.href));
    for (const re of [/next/i, /nuxt/i, /svelte/i]) {
      expect(links.some((l) => re.test(l.text) || re.test(l.href)), `no external link for ${re}`).toBe(true);
    }
  });

  it("claims no test of Next, Nuxt, SvelteKit or webpack", () => {
    const named = /\b(Next(?:\.js)?|Nuxt|SvelteKit|webpack)\b/;
    const claim = /\b(tested|verified|built|checked|confirmed)\b/i;
    const denial = /\b(not|no|never|only|without|untested|unverified)\b|n't/i;
    for (const s of sentencesOf(textOf(page.body))) {
      if (named.test(s) && claim.test(s)) expect(s, "a claim about a tool that was not built").toMatch(denial);
    }
  });
});

describe("vite.ssr.noExternal is a fix, not a requirement", () => {
  it("mentions it, only in a sentence that starts from a condition", () => {
    const text = textOf(page.body);
    const hits = sentencesOf(text).filter((s) => s.includes("vite.ssr.noExternal"));
    expect(hits.length, "the page names vite.ssr.noExternal").toBeGreaterThan(0);
    for (const s of hits) {
      expect(s, "a condition: if your tool reports an unresolved import").toMatch(/\bif\b/i);
      expect(s, "never always, must or required").not.toMatch(/\b(always|must|required|mandatory)\b|\bneeds? to\b/i);
    }
  });
});

describe("the Astro example", () => {
  it("shows the project, the three imports, the knob and the commands", () => {
    const text = readable("astro");
    for (const piece of [
      "astro.config.mjs",
      "Base.astro",
      'import "@luz-ds/tokens/css"',
      'import "@luz-ds/core/css"',
      'import "@luz-ds/core"',
      "--luz-type-base",
      "npm create astro@latest",
      "npm install @luz-ds/tokens @luz-ds/core",
      "npm run dev",
    ]) {
      expect(text, `the Astro section never writes ${piece}`).toContain(piece);
    }
  });

  it("puts the consumer's own CSS outside any layer, and says it wins", () => {
    expect(`${textOf(section("order"))} ${textOf(section("astro"))}`).toMatch(/unlayered|outside any layer|without a layer/i);
  });
});

describe("the checker, from the first day", () => {
  it("is installed with the packages and has a script that reads the files of each framework", () => {
    for (const id of ["astro", "vue"]) expect(readable(id), id).toContain("npm i -D @luz-ds/check");
    expect(readable("astro")).toContain('"check:luz": "luz-check src --ext .astro"');
    expect(readable("vue")).toContain("--ext .vue");
    expect(readable("react")).toContain("--ext .tsx");
  });
});

describe("the other sections state what they were asked to", () => {
  it("links Choose your snippet from the imports and from the CDN section", () => {
    for (const id of ["imports", "cdn"]) {
      expect(linksOf(section(id)).map((l) => l.href), id).toContain("/docs/get-started/snippet/");
    }
  });

  it("names tokens.css (no font) in the fonts section", () => {
    const text = readable("fonts");
    expect(text).toContain("@luz-ds/tokens/tokens.css");
    expect(text).toContain("luz-tokens.css");
  });

  it("quotes the peer range core declares for tokens, and links the layers page, under problems", () => {
    const range = pkgJson("core").peerDependencies["@luz-ds/tokens"];
    expect(range).toBeTruthy();
    expect(readable("problems")).toContain(range);
    expect(linksOf(section("problems")).map((l) => l.href)).toContain("/docs/get-started/layers/");
  });

  it("says in the others section that a module imports on the server with no side effect", () => {
    expect(textOf(section("others"))).toMatch(/server/i);
    expect(textOf(section("others"))).toMatch(/side effect/i);
  });
});
