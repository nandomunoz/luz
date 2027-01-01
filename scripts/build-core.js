/**
 * LUZ Design System — Core dist builder
 * Regenerates packages/core/dist assets from packages/core/src.
 *
 * Usage: node scripts/build-core.js (from the repo root)
 *
 * Strategy:
 * - CSS: inline the @import graph of src/index.css (single source of truth)
 *   into dist/luz.css, plus one dist/components/<name>.css per component
 *   (each works after the tokens alone: scripts/css-pieces.js),
 *   dist/base.css (settings + reset + elements, with no component),
 *   and dist/luz.conditional.css: luz.css with the reset and the bare
 *   elements only inside [data-luz] (scripts/css-scope.js)
 * - JS: bundle with Rollup — utils.js inlined, midi.js, table-sort.js and theme-mode.js as lazy chunks;
 *   individual modules copied verbatim (browser-native ESM)
 * - Languages: src/i18n/<code>.json is validated (scripts/i18n-languages.js) and written as
 *   dist/i18n-<code>.js, `export default` of its strings: the lazy chunk i18n.js loads by a literal
 * - Themes: copy src/themes/*.css → dist/themes/
 * - classes.json: the class manifest, read back from the CSS (scripts/ai-manifests.js)
 * - *.d.ts: the TypeScript declarations, from the JSDoc and custom-elements.json (scripts/build-types.js)
 */

import {
  mkdirSync,
  rmSync,
  readFileSync,
  writeFileSync,
  readdirSync,
  copyFileSync,
  existsSync,
} from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { rollup } from "rollup";
import * as esbuild from "esbuild";
import { writeManifests } from "./ai-manifests.js";
import { LAYER_ORDER, inLuzLayer } from "./luz-layers.js";
import { scopeCss } from "./css-scope.js";
import { BOX, pieceCss } from "./css-pieces.js";
import { tightenCss } from "./css-tighten.js";
import { moduleOf, readLanguages } from "./i18n-languages.js";
import { writeTypes } from "./build-types.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "..");
const coreRoot = resolve(repoRoot, "packages/core");
const srcRoot = resolve(coreRoot, "src");
const distRoot = resolve(coreRoot, "dist");

// A language that breaks the schema fails the build before anything is written
const { languages, failures } = readLanguages(srcRoot);
if (failures.length) {
  for (const failure of failures) console.error(`❌ ${failure}`);
  process.exit(1);
}

// Start from a clean dist so removed sources never linger in the tarball
rmSync(distRoot, { recursive: true, force: true });
mkdirSync(distRoot, { recursive: true });

// The layers luz.conditional.css puts inside [data-luz] (scripts/css-scope.js)
const ZONED_LAYERS = new Set(["luz.generic", "luz.elements"]);

/**
 * Recursively inline the local @import graph of a CSS file.
 * src/index.css is the single source of truth for layer order.
 */
function inlineCssImports(filePath, seen = new Set(), scoped = false, zone = false) {
  if (seen.has(filePath)) return "";
  seen.add(filePath);
  const dir = dirname(filePath);
  const source = readFileSync(filePath, "utf-8");
  // luz.conditional.css: the reset and the elements, inside the zone
  return (scoped ? scopeCss(source) : source).replace(
    /@import\s+url\(\s*["']?(\.[^"')]+)["']?\s*\)(?:\s+layer\(\s*([\w.-]+)\s*\))?\s*;/g,
    (_, relPath, layer) => {
      const css = inlineCssImports(resolve(dir, relPath), seen, scoped || (zone && ZONED_LAYERS.has(layer)), zone);
      // A component works outside the zone too, so it takes its box with it
      const box = zone && layer === "luz.generic" ? `\n${BOX}` : "";
      return layer ? `@layer ${layer} {\n${css}${box}\n}\n` : css;
    },
  );
}

// The public layers live in scripts/luz-layers.js (container layer `luz`).
// src/index.css is the single source of layer order for the full bundle.

async function writeCssWithMin(outPath, css) {
  writeFileSync(outPath, css, "utf-8");
  const { code } = await esbuild.transform(css, { loader: "css", minify: true });
  // The white space esbuild leaves and CSS does not need (scripts/css-tighten.js)
  writeFileSync(outPath.replace(/\.css$/, ".min.css"), tightenCss(code), "utf-8");
}

// --- CSS: full bundle from the src/index.css import graph ---
const css = inlineCssImports(resolve(srcRoot, "index.css"));
await writeCssWithMin(resolve(distRoot, "luz.css"), css);
console.log(`✓ Core CSS built → ${resolve(distRoot, "luz.css")} (+ min)`);

// --- CSS: the settings, the reset and the bare elements, with no component ---
const baseCss =
  LAYER_ORDER +
  [
    ["settings/_settings.css", "luz.settings"],
    ["generic/_reset.css", "luz.generic"],
    ["elements/index.css", "luz.elements"],
  ]
    .map(([f, layer]) => `@layer ${layer} {\n${inlineCssImports(resolve(srcRoot, f))}\n}\n`)
    .join("\n");
await writeCssWithMin(resolve(distRoot, "base.css"), baseCss);
console.log(`✓ Base CSS built → ${resolve(distRoot, "base.css")} (+ min)`);

// --- CSS: per-component files for standalone consumption ---
const componentsSrcDir = resolve(srcRoot, "components");
const componentsDistDir = resolve(distRoot, "components");
mkdirSync(componentsDistDir, { recursive: true });
// Each carries what it needs of the settings, the reset and the elements, so it
// works after the tokens alone (scripts/css-pieces.js)
const pieceSources = {
  settings: readFileSync(resolve(srcRoot, "settings/_settings.css"), "utf-8"),
  elements: inlineCssImports(resolve(srcRoot, "elements/index.css")),
};
const componentFiles = readdirSync(componentsSrcDir).filter(
  (f) => f.endsWith(".css") && f !== "index.css",
);
for (const f of componentFiles) {
  await writeCssWithMin(
    resolve(componentsDistDir, f),
    pieceCss(f.replace(/\.css$/, ""), readFileSync(resolve(componentsSrcDir, f), "utf-8"), pieceSources),
  );
}
console.log(`✓ ${componentFiles.length} component CSS files → ${componentsDistDir} (+ min)`);

// --- CSS: print styles on their own, for pages that load components one by one ---
await writeCssWithMin(
  resolve(distRoot, "print.css"),
  inLuzLayer("print", readFileSync(resolve(srcRoot, "print/_print.css"), "utf-8")),
);
console.log("✓ Print CSS built → dist/print.css (+ min)");

// --- CSS: the same, with the reset and the bare elements only inside [data-luz] ---
await writeCssWithMin(
  resolve(distRoot, "luz.conditional.css"),
  inlineCssImports(resolve(srcRoot, "index.css"), new Set(), false, true),
);
console.log("✓ Conditional CSS built → dist/luz.conditional.css (+ min)");

// --- JS: bundle with Rollup ---
async function buildJS() {
  try {
    const bundle = await rollup({
      input: resolve(srcRoot, "luz.js"),
      // Nothing is external but the language files: i18n.js names them by a literal
      // (SEC-CHUNK-1) and the build writes them below, from the JSON
      external: (id) => /^\.\/i18n-[a-z]{2,3}\.js$/.test(id),
    });

    await bundle.write({
      dir: distRoot,
      format: "es",
      entryFileNames: "luz.js",
      chunkFileNames: "[name].js",
      inlineDynamicImports: false,
    });

    await bundle.close();
    console.log(`✓ Core JS bundled → ${resolve(distRoot, "luz.js")}`);

    // Each language: exactly `export default {…}` of its JSON, written here and
    // not by Rollup, so the module a page runs is never a contributor's own bytes
    for (const { code, strings } of languages) {
      writeFileSync(resolve(distRoot, `i18n-${code}.js`), moduleOf(strings), "utf-8");
    }
    console.log(`✓ ${languages.length} language chunk(s) → dist/i18n-<code>.js`);

    // Individual modules: the source IS the artifact (browser-native ESM
    // with relative imports only) — copy verbatim next to the bundle.
    // midi.js, table-sort.js and theme-mode.js are NOT copied: rollup already emits them
    // as the lazy chunks. None imports the entry: luz.js hands table-sort its
    // t (initTableSort), so each also loads alone.
    const jsModules = [
      "utils.js",
      "i18n.js",
      "theme.js",
      "clipboard.js",
      "modal.js",
      "highlight.js",
      "player.js",
      "tabs.js",
      "toast.js",
      "theme-boot.js",
    ];
    for (const f of jsModules) {
      copyFileSync(resolve(srcRoot, f), resolve(distRoot, f));
    }
    console.log(`✓ ${jsModules.length} JS modules copied → dist/`);

    // Minify JS outputs with esbuild. A minified file imports the minified
    // siblings, so luz.min.js lazy-loads midi.min.js and table-sort.min.js, not the unminified chunks (red line 17: the chunk a page loads is the one budgeted).
    const minified = ["luz.js", "midi.js", "table-sort.js", "theme-mode.js", ...languages.map((l) => `i18n-${l.code}.js`), ...jsModules];
    for (const jsFile of minified) {
      const jsPath = resolve(distRoot, jsFile);
      if (!existsSync(jsPath)) continue;
      const src = readFileSync(jsPath, "utf-8");
      const { code } = await esbuild.transform(src, { loader: "js", minify: true });
      const minJs = code.replace(/(["'])\.\/([\w-]+)\.js\1/g, (match, quote, name) =>
        minified.includes(`${name}.js`) ? `${quote}./${name}.min.js${quote}` : match,
      );
      writeFileSync(resolve(distRoot, jsFile.replace(".js", ".min.js")), minJs, "utf-8");
    }
    console.log("✓ JS outputs minified (*.min.js)");
  } catch (error) {
    console.error("❌ JS bundling failed:", error.message);
    process.exit(1);
  }
}

await buildJS();

// --- Themes: copy src/themes/*.css → dist/themes/ ---
const themesSrcDir = resolve(srcRoot, "themes");
const themesDistDir = resolve(distRoot, "themes");
if (existsSync(themesSrcDir)) {
  mkdirSync(themesDistDir, { recursive: true });
  for (const f of readdirSync(themesSrcDir).filter((f) => f.endsWith(".css"))) {
    // The source stays plain (check:contrast reads it); the published file
    // is in the luz.themes layer, so a consumer's `app` layer wins over it
    const src = inLuzLayer("themes", readFileSync(resolve(themesSrcDir, f), "utf-8"));
    writeFileSync(resolve(themesDistDir, f), src, "utf-8");
    console.log(`✓ Theme synced → ${resolve(themesDistDir, f)}`);
    const { code: minCss } = await esbuild.transform(src, { loader: "css", minify: true });
    writeFileSync(resolve(themesDistDir, f.replace(".css", ".min.css")), minCss, "utf-8");
    console.log(`✓ Theme minified → ${f.replace(".css", ".min.css")}`);
  }
}

// --- Manifest: the classes and properties of the CSS just written ---
const manifest = writeManifests("core");
console.log(`✓ classes.json → ${manifest.classes.length} classes, ${manifest.properties.length} properties`);

// --- TypeScript: the declarations, from the JSDoc of the modules and the manifest of the elements ---
await writeTypes("core", {
  modules: readdirSync(srcRoot).filter((f) => f.endsWith(".js")).sort((a, b) => (b === "luz.js") - (a === "luz.js")),
  languages: languages.map((l) => l.code),
});
