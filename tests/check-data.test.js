/**
 * F5 step 9, the data @luz-ds/check reads (.claude/plans/specs/f5-ai-ready.md
 * 5.1 layout, 5.4 "Where the facts come from", 5.6 attr/unknown-hook; the
 * review answers of security-auditor Q5 and the notes from step 8 on the
 * budget).
 *
 * Two things that the rules of tests/check-rules-names.test.js stand on:
 *
 * 1. `hooks` in classes.json. attr/unknown-hook has to know the data-luz-*
 *    names that LUZ reads but no element declares (data-luz-flip,
 *    data-luz-sort, data-luz-spy, data-luz-themes). The class manifest of
 *    step 2 holds none, so the generator (scripts/ai-manifests.js) adds
 *      "hooks": ["data-luz-flip", ...]
 *    as the LAST key, only when the package reads at least one, so a package
 *    with none keeps the manifest of step 2 byte for byte. The names are the
 *    attribute selectors of the unminified CSS of dist/ ([data-luz-x],
 *    [data-luz-x="y"]) and, in the unminified .js of dist/, `dataset.luzFooBar`
 *    (data-luz-foo-bar) and the literals "data-luz-x"; never a data-luz-label-*
 *    (that family is accepted by prefix), never from a .min file; sorted, once.
 *
 * 2. The snapshot: scripts/build-check.js writes, beside luz-check.js, the
 *    facts of the three packages of this release, for a project that has no
 *    node_modules/@luz-ds (it uses a CDN). It is DATA, read at run time, never
 *    inlined in the bundle, so the bundle stays under the `check CLI` row of
 *    budgets.json (40,960 B gzip) however many classes LUZ has:
 *
 *      dist/data/index.json
 *          { "schema": 1, "packages": [{ "package": "@luz-ds/tokens", "version": "0.0.0" }, ...] }
 *          the three, in dependency order, the version of each package.json
 *      dist/data/<pkg>/classes.json          for each of tokens, core, catalog
 *          { schema, package, version, classes, properties, hooks? }
 *          the package's dist/classes.json with only what a rule reads:
 *          classes [{ name, kind?, defined?, block?, modifier?, part?, hosts?, files? }]; `defined`
 *          is written only where it is false: absent means true (F7, to keep the folder
 *          under its cap with the four components that came from core); `kind` is
 *          absent where the prefix tells it (is- state, luz- component, o- object,
 *          u- utility) and `block`, `part` and `modifier` where a luz- or o- name
 *          splits into them (BLOCK__PART--MODIFIER); where the split disagrees with the
 *          manifest the key is written, `null` for none (the data is lossless),
 *          properties [name] for the root ones and componentProperties [name] for the
 *          rest, hooks as in the manifest. No layer, no text.
 *      dist/data/<pkg>/custom-elements.json           only the packages that have one (catalog, and core since <luz-theme-mode>, 2026-10-29)
 *          the Custom Elements Manifest reduced to { schemaVersion, modules:
 *          [{ kind, path, declarations: [{ kind, name, customElement, tagName,
 *          attributes: [{ name }] }] }] }: names, no description, type,
 *          default, demos, exports or readme.
 *      dist/data/tokens/tokens.css                       (step 11)
 *          LUZ's tokens as the theme rules read them: what the contrast
 *          engine of packages/tokens/lib reads (the --luz-* declarations,
 *          the colour ones at least), in the shape its parser reads; the
 *          tests/check-theme.test.js proves the verdicts are the engine's on
 *          the full dist/tokens.css. No comments and nothing it does not
 *          read: with the full file the folder would be far over its cap.
 *
 *    The same parser reads it and the package's own dist/ files. Two builds
 *    write the same bytes; the folder is under 40 KiB; packages/check/
 *    pack-files.txt lists every file of it.
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { buildClassManifest, formatClassManifest, writeManifests } from "../scripts/ai-manifests.js";
import { LAYERS } from "../scripts/luz-layers.js";
import { buildCheckTo, builtOnce, removeBuilds, root } from "./helpers/check-build.js";
import { checkModule } from "./helpers/check-modules.js";
import { builtData, checkJson, removeWorkspaces, workspace } from "./helpers/check-fixtures.js";

afterAll(removeBuilds);
afterAll(removeWorkspaces);

/** The file a class is in when the snapshot leaves `files` out: the one its block names (F5b: the shape that keeps the data under its cap). */
const ownFile = (entry) => `components/${(entry.block ?? entry.name).replace(/^luz-/, "")}.css`;

// landing, cms, app and docs are files of catalog since F5b (their classes are in catalog's classes.json)
const LIBRARIES = ["tokens", "core", "catalog"];
const readJson = (path) => JSON.parse(readFileSync(path, "utf-8"));

/** What a reader derives from a class name when the snapshot leaves a field out (the rule of the header above, written again here on purpose). */
const KIND_BY_PREFIX = [["is-", "state"], ["luz-", "component"], ["o-", "object"], ["u-", "utility"]];
const prefixKind = (name) => KIND_BY_PREFIX.find(([prefix]) => name.startsWith(prefix))?.[1];
const splitName = (name) => {
  if (!name.startsWith("luz-") && !name.startsWith("o-")) return {};
  const [, block, part, modifier] = /^(.+?)(?:__(.+?))?(?:--(.+))?$/.exec(name);
  return { block, part, modifier };
};
/** A field of a snapshot entry once derived: written (null = none) or what the name says; `undefined` for none. */
const resolved = (entry, key) => (key in entry ? (entry[key] ?? undefined) : (key === "kind" ? prefixKind(entry.name) : splitName(entry.name)[key]));

/* ---- hooks in classes.json ------------------------------------------------------------------- */

describe("classes.json: the hooks a package reads", () => {
  const roots = [];
  afterEach(() => {
    for (const dir of roots.splice(0)) rmSync(dir, { recursive: true, force: true });
  });

  function fixtureRoot(files) {
    const dir = mkdtempSync(join(tmpdir(), "luz-hooks-"));
    roots.push(dir);
    const put = (path, text) => {
      mkdirSync(dirname(join(dir, path)), { recursive: true });
      writeFileSync(join(dir, path), text);
    };
    put("packages/core/package.json", JSON.stringify({ name: "@luz-ds/core", version: "1.2.3", exports: { "./css": "./dist/luz.css" } }));
    for (const [path, text] of Object.entries(files)) put(`packages/core/dist/${path}`, text);
    return dir;
  }

  const ORDER = `@layer ${LAYERS.map((l) => `luz.${l}`).join(", ")};\n`;
  const CSS = `${ORDER}@layer luz.components {\n  .luz-btn { color: red; }\n  th[data-luz-sort] { cursor: pointer; }\n  [data-luz-themes] .luz-btn { margin: 0; }\n  [data-luz-state="open"] .luz-btn { margin: 0; }\n}\n`;
  const JS = [
    "export function go(root) {",
    '  root.dataset.luzFooBar = "1";',
    '  root.querySelector("[data-luz-spy]");',
    '  root.setAttribute("data-luz-ready", "");',
    '  return root.getAttribute("data-luz-label-next");',
    "}",
    "",
  ].join("\n");

  it("lists the data-luz-* names of the attribute selectors and of the script, sorted and once", () => {
    const dir = fixtureRoot({ "luz.css": CSS, "luz.js": JS, "components/button.css": `${ORDER}@layer luz.components {\n  [data-luz-sort] .luz-btn { margin: 0; }\n}\n` });
    const manifest = buildClassManifest("core", { root: dir });
    expect(manifest.hooks).toEqual(["data-luz-foo-bar", "data-luz-ready", "data-luz-sort", "data-luz-spy", "data-luz-state", "data-luz-themes"]);
  });

  it("leaves out the label overrides and every minified file", () => {
    const dir = fixtureRoot({
      "luz.css": CSS,
      "luz.js": JS,
      "luz.min.css": "[data-luz-minonly]{margin:0}",
      "luz.min.js": 'a.dataset.luzMinOnly="1";',
    });
    const hooks = buildClassManifest("core", { root: dir }).hooks;
    expect(hooks, "hooks in the manifest").toBeDefined();
    expect(hooks.filter((name) => name.startsWith("data-luz-label-"))).toEqual([]);
    expect(hooks.filter((name) => /minonly/i.test(name))).toEqual([]);
  });

  it("is last in the manifest, written and parsed back the same", () => {
    const dir = fixtureRoot({ "luz.css": CSS, "luz.js": JS });
    const manifest = buildClassManifest("core", { root: dir });
    expect(Object.keys(manifest)).toEqual(["schema", "package", "version", "classes", "properties", "hooks"]);
    const text = formatClassManifest(manifest);
    expect(JSON.parse(text)).toStrictEqual(manifest);
    expect(text.endsWith("}\n")).toBe(true);
    const written = writeManifests("core", { root: dir });
    expect(readJson(join(dir, "packages/core/dist/classes.json"))).toStrictEqual(written);
  });

  it("has no `hooks` key when the package reads none: the manifest of step 2 is unchanged", () => {
    const dir = fixtureRoot({ "luz.css": `${ORDER}@layer luz.components {\n  .luz-btn { color: red; }\n}\n`, "luz.js": "export {};\n" });
    const manifest = buildClassManifest("core", { root: dir });
    expect("hooks" in manifest).toBe(false);
    expect(Object.keys(manifest)).toEqual(["schema", "package", "version", "classes", "properties"]);
  });

  it("is in the three real manifests: core reads sort and themes (and no longer classless: the attribute is gone), catalog reads spy (the sidebar's scroll spy moved there in F7); tokens reads none", () => {
    const core = buildClassManifest("core");
    expect(core.hooks, "hooks in the manifest of core").toBeDefined();
    for (const name of ["data-luz-sort", "data-luz-themes"]) expect(core.hooks, name).toContain(name);
    expect(core.hooks, "[data-luz-classless] is gone: the bare elements need no attribute").not.toContain("data-luz-classless");
    expect(core.hooks, "core's scripts no longer read data-luz-spy").not.toContain("data-luz-spy");
    expect(buildClassManifest("catalog").hooks, "hooks in the manifest of catalog").toContain("data-luz-spy");
    expect("hooks" in buildClassManifest("tokens")).toBe(false);
    for (const name of LIBRARIES) {
      const { hooks = [] } = buildClassManifest(name);
      expect(hooks, name).toEqual([...new Set(hooks)].sort());
      for (const hook of hooks) {
        expect(hook, `${name}: ${hook}`).toMatch(/^data-luz-[a-z0-9]+(?:-[a-z0-9]+)*$/);
        expect(hook.startsWith("data-luz-label-"), `${name}: ${hook}`).toBe(false);
      }
    }
  });

  it("is what the built dist/classes.json of each package says (the build has run since the generator changed)", () => {
    for (const name of LIBRARIES) {
      const path = `${root}packages/${name}/dist/classes.json`;
      expect(existsSync(path), `${name} is built (pnpm build)`).toBe(true);
      expect(readJson(path), name).toStrictEqual(buildClassManifest(name));
    }
  });
});

/* ---- dist/data ------------------------------------------------------------------------------------- */

describe("dist/data: the snapshot of this release, beside the bundle", () => {
  let built;
  beforeAll(async () => {
    built = await builtOnce();
  });

  const dataDir = () => {
    expect(built.error, "buildCheck({ outdir }) builds").toBeNull();
    expect(existsSync(join(built.outdir, "data")), "buildCheck writes data/ beside luz-check.js").toBe(true);
    return join(built.outdir, "data");
  };
  const snapshot = (...parts) => readJson(join(dataDir(), ...parts));
  const manifestOf = (name) => readJson(`${root}packages/${name}/dist/classes.json`);
  const filesUnder = (dir, prefix = "") =>
    readdirSync(join(dir, prefix))
      .sort()
      .flatMap((entry) => {
        const rel = prefix ? `${prefix}/${entry}` : entry;
        return statSync(join(dir, rel)).isDirectory() ? filesUnder(dir, rel) : [rel];
      });

  it("is written by buildCheck({ outdir }) next to luz-check.js", () => {
    expect(existsSync(join(dataDir(), "index.json")), "data/index.json").toBe(true);
  });

  it("holds exactly index.json, the three classes.json, the custom-elements.json of core (<luz-theme-mode>) and of catalog, and LUZ's tokens for the theme rules", () => {
    expect(built.error).toBeNull();
    expect(filesUnder(dataDir())).toEqual([
      "catalog/classes.json",
      "catalog/custom-elements.json",
      "core/classes.json",
      "core/custom-elements.json",
      "index.json",
      "tokens/classes.json",
      "tokens/tokens.css",
    ]);
  });

  it("says which release it is: the three packages in dependency order, with their versions", () => {
    expect(built.error).toBeNull();
    const index = snapshot("index.json");
    expect(Object.keys(index)).toEqual(["schema", "packages"]);
    expect(index.schema).toBe(1);
    expect(index.packages).toEqual(LIBRARIES.map((name) => ({ package: `@luz-ds/${name}`, version: readJson(`${root}packages/${name}/package.json`).version })));
  });

  it.each(LIBRARIES)("%s/classes.json has the names, kinds, definitions and BEM split of the package's manifest once derived, and nothing else", (name) => {
    expect(built.error).toBeNull();
    const source = manifestOf(name);
    const copy = snapshot(name, "classes.json");
    expect(copy.schema).toBe(1);
    expect(copy.package).toBe(source.package);
    expect(copy.version).toBe(source.version);
    expect(Object.keys(copy).every((k) => ["schema", "package", "version", "classes", "properties", "componentProperties", "hooks"].includes(k)), Object.keys(copy).join()).toBe(true);
    expect(copy.classes.map((c) => c.name)).toEqual(source.classes.map((c) => c.name));
    copy.classes.forEach((entry, i) => {
      const from = source.classes[i];
      expect(Object.keys(entry).every((k) => ["name", "kind", "defined", "block", "modifier", "part", "hosts", "files"].includes(k)), entry.name).toBe(true);
      // `kind`, `block`, `modifier` and `part` may be absent: what a reader derives from the name is compared, `null` meaning none
      for (const field of ["kind", "block", "modifier", "part"]) expect(resolved(entry, field), `${entry.name}.${field}`).toEqual(from[field]);
      expect(entry.hosts, `${entry.name}.hosts`).toEqual(from.hosts);
      // `defined` is written only where it is false: absent means true
      expect(entry.defined ?? true, `${entry.name}.defined`).toBe(from.defined);
      if (from.defined) expect(entry, `${entry.name} is defined: no \`defined\` key`).not.toHaveProperty("defined");
      // F5a: only catalog has no bundle, so only its classes say the component file that defines them.
      // F5b: the snapshot writes `files` only where it is not the file the class's block names (components/<block>.css),
      // or where it is more than one, or none; an absent `files` on a defined class of catalog means that default
      if (name === "catalog" && from.defined) {
        const isDefault = from.files.length === 1 && from.files[0] === ownFile(from);
        if (isDefault) expect(entry, `${entry.name} is in its own file: no files`).not.toHaveProperty("files");
        else expect(entry.files, `${entry.name}.files`).toEqual(from.files);
        expect(entry.files ?? [ownFile(from)], `${entry.name}: the file a reader derives`).toEqual(from.files);
      } else expect(entry, `${entry.name} (${name} keeps its bundle)`).not.toHaveProperty("files");
    });
    // The scope is the key, not a field of every entry: names only
    const names = (scope) => source.properties.filter((p) => (scope === "root" ? p.scope === "root" : p.scope !== "root")).map((p) => p.name);
    expect(copy.properties).toEqual(names("root"));
    expect(copy.componentProperties ?? []).toEqual(names("component"));
    for (const list of [copy.properties, copy.componentProperties ?? []]) expect(list.every((p) => typeof p === "string"), `${name}: properties are names`).toBe(true);
    expect(copy.hooks).toEqual(source.hooks);
  });

  it.each(LIBRARIES)("%s/classes.json writes no field a reader derives from the name: kind only off the prefix, block, part and modifier only off the split", (name) => {
    expect(built.error).toBeNull();
    const source = manifestOf(name).classes;
    const copy = snapshot(name, "classes.json").classes;
    let derivedKinds = 0;
    copy.forEach((entry, i) => {
      if ("kind" in entry) expect(entry.kind, `${entry.name}: kind written, so the prefix must not say it`).not.toBe(prefixKind(entry.name));
      else derivedKinds += 1;
      const split = splitName(entry.name);
      for (const key of ["block", "part", "modifier"]) {
        if (key in entry) expect(entry[key] ?? undefined, `${entry.name}.${key} is written, so the name's split must disagree`).not.toBe(split[key]);
        else expect(source[i][key], `${entry.name}.${key} is left out, so the split must say it`).toBe(split[key]);
      }
    });
    if (copy.length > 0) expect(derivedKinds, `${name}: the kind is left out of the entries it can be derived for`).toBeGreaterThan(0);
  });

  it("keeps the file of every catalog class where the data is read: the default is the file of the block, the rest is written (luz-toc is in article.css)", async () => {
    expect(built.error).toBeNull();
    const source = manifestOf("catalog").classes;
    // One class in its own file, and one that is not: the snapshot says so in its own way
    const own = source.find((c) => c.name === "luz-hero");
    const other = source.find((c) => c.name === "luz-toc");
    expect(own.files, "the default case").toEqual([ownFile(own)]);
    expect(other.files, "the case that is not the default").toEqual(["components/article.css"]);
    expect(ownFile(other), "luz-toc has no file named for its block: components/toc.css does not exist").toBe("components/toc.css");
    const copy = snapshot("catalog", "classes.json").classes;
    expect(copy.find((c) => c.name === own.name)).not.toHaveProperty("files");
    expect(copy.find((c) => c.name === other.name).files).toEqual(["components/article.css"]);
    // What luz-check reads from it, the load rule and its message: the right file for each, from the snapshot alone
    const data = (await builtData()).data;
    for (const [name, file] of [["luz-hero", "components/hero.css"], ["luz-toc", "components/article.css"], ["luz-page-rail", "components/page-rail.css"]]) {
      const dir = workspace({
        "index.html": `<!doctype html>\n<html lang="en">\n<head>\n  <meta charset="utf-8">\n  <title>P</title>\n  <link rel="stylesheet" href="node_modules/@luz-ds/tokens/dist/luz-tokens.min.css">\n  <link rel="stylesheet" href="node_modules/@luz-ds/core/dist/luz.min.css">\n</head>\n<body>\n  <p class="${name}">x</p>\n</body>\n</html>\n`,
      });
      const result = checkJson(["."], dir, { data });
      const found = result.data.findings.filter((f) => f.rule === "load/package-missing");
      expect(found.map((f) => f.message), name).toEqual([(await checkModule("messages")).message("load/package-missing:file", { name, package: "catalog", file })]);
    }
  });

  it("carries `hosts` where the manifest has them: luz-btn's list in core, so the misuse rules work for a project that has no node_modules", () => {
    expect(built.error).toBeNull();
    const buttons = snapshot("core", "classes.json").classes.find((c) => c.name === "luz-btn");
    expect(buttons.hosts).toStrictEqual(["a", "button", "input[type=button]", "input[type=submit]", "input[type=reset]"]);
    expect(Object.keys(buttons).at(-1), "hosts is the last key, as in the manifest").toBe("hosts");
    for (const name of LIBRARIES) {
      const from = new Map(manifestOf(name).classes.map((c) => [c.name, c]));
      for (const c of snapshot(name, "classes.json").classes) {
        expect("hosts" in c, `${name} ${c.name}`).toBe("hosts" in from.get(c.name));
      }
    }
  });

  it.each(["catalog"])("%s/custom-elements.json keeps the tags and the attribute names of the manifest, with no text", (name) => {
    expect(built.error).toBeNull();
    const source = readJson(`${root}packages/${name}/dist/custom-elements.json`);
    const copy = snapshot(name, "custom-elements.json");
    expect(Object.keys(copy)).toEqual(["schemaVersion", "modules"]);
    expect(copy.schemaVersion).toBe(source.schemaVersion);
    const declarations = (manifest) => manifest.modules.flatMap((m) => m.declarations ?? []);
    expect(declarations(copy).map((d) => d.tagName)).toEqual(declarations(source).map((d) => d.tagName));
    declarations(copy).forEach((declaration, i) => {
      expect(Object.keys(declaration).every((k) => ["kind", "name", "customElement", "tagName", "stylesheet", "attributes"].includes(k)), declaration.tagName).toBe(true);
      // F5a: catalog has no bundle, so each of its tags says the file a page links for it
      expect(declaration.stylesheet, declaration.tagName).toBe(declarations(source)[i].stylesheet);
      expect(declaration.attributes).toEqual((declarations(source)[i].attributes ?? []).map(({ name: attribute }) => ({ name: attribute })));
    });
    // A key, not a value: an attribute may be named `type` ({"name":"type"}), but no member of the copy has a `type` of its own
    expect(JSON.stringify(copy)).not.toMatch(/"(?:description|demos|type|default|exports|readme|superclass)":/);
  });

  it("core's custom-elements.json in the snapshot holds luz-theme-mode and its four attributes, and catalog's holds luz-timeline with its stylesheet", () => {
    expect(built.error).toBeNull();
    const mode = snapshot("core", "custom-elements.json").modules.flatMap((m) => m.declarations ?? []);
    expect(mode.map((d) => d.tagName)).toEqual(["luz-theme-mode"]);
    expect(mode[0].attributes.map((a) => a.name).sort()).toEqual(["default-mode", "inline", "no-remember", "storage-key"]);
    const timeline = snapshot("catalog", "custom-elements.json").modules.flatMap((m) => m.declarations ?? []).find((d) => d.tagName === "luz-timeline");
    expect(timeline?.stylesheet).toBe("components/timeline.css");
  });

  it("is small: each classes.json is smaller than its manifest, and the whole folder is under 40 KiB", () => {
    expect(built.error).toBeNull();
    for (const name of LIBRARIES) {
      expect(statSync(join(dataDir(), name, "classes.json")).size, name).toBeLessThan(statSync(`${root}packages/${name}/dist/classes.json`).size);
    }
    const total = filesUnder(dataDir()).reduce((sum, file) => sum + statSync(join(dataDir(), file)).size, 0);
    expect(total).toBeLessThanOrEqual(40 * 1024);
  });

  it("is the same bytes in two builds", async () => {
    const first = dataDir();
    const second = await buildCheckTo("data-b");
    expect(second.error).toBeNull();
    const again = join(second.outdir, "data");
    expect(existsSync(again), "the second build writes data/").toBe(true);
    expect(filesUnder(again)).toEqual(filesUnder(first));
    for (const file of filesUnder(first)) expect(readFileSync(join(again, file), "utf-8"), file).toBe(readFileSync(join(first, file), "utf-8"));
  });

  it("has no date and no path of this machine", () => {
    expect(built.error).toBeNull();
    for (const file of filesUnder(dataDir())) {
      const text = readFileSync(join(dataDir(), file), "utf-8");
      expect(text, file).not.toContain(root);
      expect(text, file).not.toContain(built.outdir);
      expect(text, file).not.toMatch(/\b20\d\d-\d\d-\d\dT\d\d:\d\d/);
    }
  });

  it("is not inlined in the bundle: a class of the manifests that no source of the tool names is not in luz-check.js", () => {
    expect(built.error).toBeNull();
    const sources = [`${root}packages/check/src`, `${root}packages/tokens/lib`]
      .flatMap((dir) => filesUnder(dir).map((file) => readFileSync(join(dir, file), "utf-8")))
      .join("\n");
    const names = LIBRARIES.flatMap((name) => manifestOf(name).classes.map((c) => c.name)).filter((n) => n.length >= 12 && !sources.includes(n));
    expect(names.length).toBeGreaterThan(50);
    expect(names.filter((n) => built.code.includes(n))).toEqual([]);
  });

  it("is listed in packages/check/pack-files.txt, file by file", () => {
    const listed = readFileSync(`${root}packages/check/pack-files.txt`, "utf-8").split("\n");
    for (const file of filesUnder(dataDir())) expect(listed, `dist/data/${file}`).toContain(`dist/data/${file}`);
  });
});
