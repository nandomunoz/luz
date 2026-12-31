/**
 * LUZ — the TypeScript declarations of a package, written from what is there: nobody writes a .d.ts by hand.
 *
 *   dist/css.d.ts       the `types` of every stylesheet in `exports`: a module that exports nothing, so
 *                       `import "@luz-ds/core/css"` compiles with noUncheckedSideEffectImports
 *   dist/<module>.d.ts  beside each script, where TypeScript looks with no `types` condition: its exports, as
 *                       TypeScript reads them from the JSDoc of src/<module>.js
 *   and, in the module that defines a <luz-*> element:
 *     - an interface with the public members of the class: its accessors and methods (never the fields it writes
 *       on `this`, which are its own), and each `@property {type} name - text` of the comment on the class, for
 *       one a page may set. An interface and not a class: the module exports no value of that name
 *     - the element under its tag in HTMLElementTagNameMap, and its events, from the `@fires` of the header
 *       (dist/custom-elements.json), in the maps of addEventListener()
 *   The entry imports the declarations of the elements it loads on its own, and names the CSS-only tags.
 *
 * The build fails on an `any`: the JSDoc of the source lacks a type.
 *
 * TypeScript is a development tool: nothing of it ships. It stays on version 6 because version 7 has another API.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const LIFECYCLE = /^(?:constructor|(?:connected|disconnected|adopted|connectedMove|attributeChanged)Callback|observedAttributes)$/;

/** Write packages/<name>/dist/css.d.ts. */
export function writeCssTypes(name) {
  writeFileSync(join(repoRoot, "packages", name, "dist/css.d.ts"), "// A stylesheet: importing it exports nothing.\nexport {};\n", "utf-8");
}

/**
 * Write the declarations of a package, after its manifests.
 * @param {string} name the package folder
 * @param {object} options
 * @param {string[]} options.modules   the scripts of src/ it publishes, the entry first
 * @param {string[]} [options.languages] codes of the i18n-<code>.js files, whose default export is a dictionary
 */
export async function writeTypes(name, { modules, languages = [] }) {
  const { default: ts } = await import("typescript");
  const src = join(repoRoot, "packages", name, "src");
  const dist = join(repoRoot, "packages", name, "dist");
  writeCssTypes(name);

  /* What each module exports, from its JSDoc */
  const options = {
    allowJs: true,
    declaration: true,
    emitDeclarationOnly: true,
    strict: true,
    target: ts.ScriptTarget.ES2023,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    moduleDetection: ts.ModuleDetectionKind.Force,
    lib: ["lib.es2023.d.ts", "lib.dom.d.ts", "lib.dom.iterable.d.ts"],
    types: [],
    newLine: ts.NewLineKind.LineFeed,
    rootDir: src,
    outDir: dist,
  };
  const program = ts.createProgram(modules.map((file) => join(src, file)), options);
  const checker = program.getTypeChecker();
  // A member that starts with an underscore is the class's own
  const publicOnly = (context) => (file) => {
    const visit = (node) =>
      ts.isClassElement(node) && node.name && ts.isIdentifier(node.name) && node.name.text.startsWith("_") ? undefined : ts.visitEachChild(node, visit, context);
    return ts.visitNode(file, visit);
  };
  const emitted = new Map();
  program.emit(undefined, (path, text) => emitted.set(basename(path, ".d.ts"), text), undefined, true, { afterDeclarations: [publicOnly] });

  /* The elements: the class of each customElements.define(), and what the manifest says of its tag */
  const declarations = new Map();
  const styled = [];
  const manifest = JSON.parse(readFileSync(join(dist, "custom-elements.json"), "utf-8"));
  for (const { path, declarations: [element] } of manifest.modules) {
    if (path.endsWith(".js")) declarations.set(path, element);
    else styled.push(element);
  }

  const classOf = (file) => {
    let found;
    const visit = (node) => {
      if (ts.isCallExpression(node) && node.expression.getText(file) === "customElements.define") {
        const given = node.arguments[1];
        found = ts.isClassExpression(given) ? given : checker.getSymbolAtLocation(given)?.valueDeclaration;
      }
      ts.forEachChild(node, visit);
    };
    visit(file);
    return found;
  };
  const FORMAT = ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope;
  const comment = (text, indent = "") => (text ? `${indent}/** ${text.replace(/\s+/g, " ").trim()} */\n` : "");
  const docOf = (symbol) => comment(ts.displayPartsToString(symbol.getDocumentationComment(checker)), "  ");

  function membersOf(node) {
    const out = [];
    // TypeScript reads no @property out of a @typedef: the line is read here
    const text = node.getSourceFile().text;
    for (const { pos, end } of ts.getLeadingCommentRanges(text, node.getFullStart()) ?? []) {
      for (const [, type, key, about] of text.slice(pos, end).matchAll(/@property \{(.+)\} (\w+) - (.+?)(?: \*\/)?$/gm)) out.push(`${comment(about, "  ")}  ${key}?: ${type};`);
    }
    const seen = new Set();
    for (const member of node.members) {
      if (!ts.isAccessor(member) && !ts.isMethodDeclaration(member)) continue;
      const key = member.name.getText();
      if (seen.has(key) || LIFECYCLE.test(key)) continue;
      seen.add(key);
      const symbol = checker.getSymbolAtLocation(member.name);
      if (ts.isMethodDeclaration(member)) {
        const signature = checker.getSignatureFromDeclaration(member);
        out.push(`${docOf(symbol)}  ${key}${checker.signatureToString(signature, member, FORMAT)};`);
      } else {
        const readonly = symbol.declarations.some(ts.isSetAccessor) ? "" : "readonly ";
        out.push(`${docOf(symbol)}  ${readonly}${key}: ${checker.typeToString(checker.getTypeOfSymbolAtLocation(symbol, member), member, FORMAT)};`);
      }
    }
    return out;
  }

  const lazyOf = (file) => modules.filter((other) => declarations.has(other) && new RegExp(`\\bimport\\("\\./${other.replace(".", "\\.")}"\\)`).test(file.text));

  for (const [index, module] of modules.entries()) {
    const file = program.getSourceFile(join(src, module));
    let text = emitted.get(basename(module, ".js")).replace(/^export \{\};\n/m, "").replace(/^(\s*\* )- /gm, "$1");
    const tags = [];
    const globals = [];
    const element = declarations.get(module);
    if (element) {
      const members = membersOf(classOf(file));
      text += `\n${comment(element.description)}export interface ${element.name} extends HTMLElement {${members.length ? `\n${members.join("\n")}\n` : ""}}\n`;
      tags.push(`    "${element.tagName}": ${element.name};`);
      // One dispatched on document stays there; any other bubbles, so every target may hear it
      for (const [map, there] of [["DocumentEventMap", true], ["GlobalEventHandlersEventMap", false]]) {
        const events = (element.events ?? []).filter((e) => e.description.startsWith("On document") === there);
        if (events.length) globals.push(`  interface ${map} {\n${events.map((e) => `    "${e.name}": ${e.type.text};`).join("\n")}\n  }`);
      }
    }
    if (index === 0) {
      tags.push(...styled.map((e) => `    "${e.tagName}": HTMLElement;`));
      text = `${lazyOf(file).map((other) => `import "./${other}";\n`).join("")}${text}`;
    }
    if (tags.length) globals.unshift(`  interface HTMLElementTagNameMap {\n${tags.join("\n")}\n  }`);
    if (globals.length) text += `\ndeclare global {\n${globals.join("\n")}\n}\n`;
    if (!/^(?:export|import) /m.test(text) || !/^export /m.test(text)) text += "export {};\n";

    const loose = text.replace(/\/\*[\s\S]*?\*\//g, "").split("\n").filter((line) => /\bany\b/.test(line));
    if (loose.length) throw new Error(`packages/${name}/src/${module}: no type in the JSDoc (it comes out as \`any\`):\n  ${loose.map((l) => l.trim()).join("\n  ")}`);
    writeFileSync(join(dist, module.replace(/\.js$/, ".d.ts")), text, "utf-8");
  }
  for (const code of languages) {
    writeFileSync(join(dist, `i18n-${code}.d.ts`), "/** The strings of the language, by key: what registerLocale() takes. */\ndeclare const strings: Record<string, string>;\nexport default strings;\n", "utf-8");
  }
  console.log(`✓ TypeScript declarations → ${modules.length + languages.length + 1} files (*.d.ts)`);
}
