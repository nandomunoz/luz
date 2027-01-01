/**
 * The guide for the tools people build with: "With a bundler or framework" and "LUZ in an app" (dev/FRICTION.md,
 * 2026-12-31: no tried guide for Vite, Vue, React or TypeScript, so an agent left out all of LUZ's JavaScript).
 *
 *   - the code of the bundler page is the files of examples/, which scripts/check-examples.js builds and opens;
 *   - the table of the app page has a row for each module of core and catalog (tests/app-modules.spec.js tries each row),
 *     and what it says of a server is true in Node;
 *   - there is one advice about where the CSS of a project goes: outside any layer, in the docs and in the skill;
 *   - the FAQ and the migration page tell an app with a component library from one without.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { ALONE, NEVER, START, appTable, blocksOf, modules } from "./helpers/app-modules.js";
import { linksOf, readPage, repo, sectionsOf, textOf } from "./helpers/page-facts.js";

const read = (path) => readFileSync(join(repo, path), "utf-8");
const APP = "/docs/get-started/app/";

describe("the bundler page shows the files of the starters", () => {
  const FILES = {
    "code-astro-layout": "examples/astro/src/layouts/Base.astro",
    "code-astro-css": "examples/astro/src/styles/site.css",
    "code-astro-page": "examples/astro/src/pages/index.astro",
    "code-vue-config": "examples/vue/vite.config.ts",
    "code-vue-main": "examples/vue/src/main.ts",
    "code-vue-app": "examples/vue/src/App.vue",
    "code-ts-jsx": "examples/react/src/luz.d.ts",
  };
  for (const [language, page] of [["English", "apps/docs/pages/get-started/bundler.html"], ["Spanish", "apps/docs/i18n/es/pages/get-started/bundler.html"]]) {
    it.each(Object.entries(FILES))(`${language}: #%s is %s`, (id, file) => {
      expect(blocksOf(read(page))[id]).toBe(read(file).trim());
    });
  }

  it("names no version that was never released and no flag to get round one", () => {
    expect(read("apps/docs/pages/get-started/bundler.html")).not.toMatch(/0\.0\.0|legacy-peer-deps/);
  });
});

describe("LUZ in an app", () => {
  it("has a row for each module of core and catalog, each with one of the three answers", () => {
    const table = appTable();
    expect(Object.keys(table).sort()).toEqual(modules().sort());
    for (const [name, what] of Object.entries(table)) expect([ALONE, START, NEVER], name).toContain(what);
  });

  it.skipIf(!existsSync(join(repo, "packages/catalog/dist")))("names the modules a server cannot import, and no other", () => {
    const said = sectionsOf(readPage("get-started/app.html").body).get("server").html;
    // The scripts for the head are not imported by an app
    const files = Object.fromEntries(modules().filter((name) => !name.endsWith("-boot")).map((name) => [name, pathToFileURL(fileOf(name)).href]));
    const code = `const bad = []; for (const [name, url] of Object.entries(${JSON.stringify(files)})) await import(url).catch(() => bad.push(name)); console.log(JSON.stringify(bad));`;
    const run = spawnSync(process.execPath, ["--input-type=module", "-e", code], { encoding: "utf-8" });
    expect(run.stderr).toBe("");
    const bad = JSON.parse(run.stdout);
    const named = ["theme-mode", "timeline", "embed", "chart"];
    expect(bad.map((name) => name.split("/")[2]).sort()).toEqual([...named].sort());
    for (const name of named) expect(said).toMatch(new RegExp(`<code>(?:@luz-ds/core/)?${name}</code>`));
  });

  const fileOf = (name) => {
    const [, pkg, sub] = name.split("/");
    const entry = JSON.parse(read(`packages/${pkg}/package.json`)).exports[sub ? `./${sub}` : "."];
    return join(repo, "packages", pkg, entry.default ?? entry);
  };
});

describe("one advice about the CSS of a project: outside any layer", () => {
  const files = (dir) => readdirSync(join(repo, dir)).flatMap((name) => (statSync(join(repo, dir, name)).isDirectory() ? files(`${dir}/${name}`) : [`${dir}/${name}`]));

  it("the luz skill never puts it in a layer", () => {
    const layered = [...files("packages/ai/skills/luz"), ...files("packages/ai/src"), "scripts/build-ai-facts.js"].filter((file) => /@layer luz, site|@layer site|layer `site`/.test(read(file)));
    expect(layered).toEqual([]);
    expect(read("packages/ai/skills/luz/references/reviewers.md")).toMatch(/CSS[^\n]*outside any layer/);
  });

  it("the layers page starts with it, and says what a display of your own does to hidden", () => {
    const { body } = readPage("get-started/layers.html");
    const sections = sectionsOf(body);
    expect(textOf(sections.get("order-title").html)).toMatch(/outside any layer/);
    expect(sections.get("unlayered-title").html).toMatch(/<code>display<\/code>[\s\S]*:not\(\[hidden\]\)/);
  });
});

describe("an app with a component library, and one without", () => {
  it("the FAQ says no to the first and yes to the second, with the page to read", () => {
    const answer = /id="faq-worth">([\s\S]*?)<\/div>/.exec(readPage("get-started/faq.html").body)[1];
    expect(textOf(answer)).toMatch(/with a component library, no/i);
    expect(textOf(answer)).toMatch(/without one, yes/i);
    expect(linksOf(answer).map((link) => link.href)).toContain(APP);
  });

  it("the migration page too", () => {
    const { body } = readPage("get-started/migrate.html");
    expect(linksOf(body).map((link) => link.href)).toContain(APP);
    expect(textOf(body)).toMatch(/without a component library/i);
  });

  it("the skill sends React and Vue to the same page", () => {
    const { stacks } = JSON.parse(read("packages/ai/src/stacks.json"));
    for (const id of ["react", "vue"]) expect(stacks.find((stack) => stack.id === id).load, id).toContain("https://luzds.com/docs/get-started/app/");
    expect(stacks.find((stack) => stack.id === "astro").load).toContain("https://luzds.com/docs/get-started/bundler/");
  });
});
