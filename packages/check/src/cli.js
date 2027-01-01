/**
 * LUZ check — the command line as a function: run(argv, env) -> { code,
 * stdout, stderr }, the shape of tokens/lib/cli.js, so tests run it without a
 * shell and src/main.js only connects it to the process.
 *
 *   env = { version, cwd, data }   the version of the package, the working
 *                            directory and (optional) the folder of the
 *                            bundled snapshot come in through env; this file
 *                            reads no environment variable. `data` defaults
 *                            to dist/data of this package, which is the
 *                            folder next to the bundle when it is installed.
 *
 * Exit codes: 0 nothing blocks; 1 at least one blocking finding (with
 * --strict, any warning), a file that could not be read as HTML or CSS
 * included; 2 the command was used wrongly, a configuration cannot be read,
 * or there is no file to read. run never throws: whatever fails inside it is
 * exit 2 and one sanitised line on stderr, never a stack trace.
 *
 * The rules are steps 9-11 of f5-ai-ready.md: those of names (classes,
 * elements, attributes), loading, misuse, the warnings about a stylesheet and
 * the theme rules are rules/, the facts they read are manifests.js, and
 * parseFile() reports what the readers of html.js and css.js report
 * (parse/error). Paths, limits and symlinks are walk.js; the words are
 * messages.js; the escaping of anything that came from a file is sanitize.js.
 */
import { lstatSync, readFileSync } from "node:fs";
import { dirname, posix, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { ConfigError, parseConfig } from "./config.js";
import { readCss } from "./css.js";
import { scan, styleBlocks } from "./html.js";
import { PACKAGES as PACKAGE_ORDER, createFacts } from "./manifests.js";
import { importsOfScript, survey, unusedSheets } from "./project.js";
import { buildReport, finding, formatJson, formatText } from "./report.js";
import { classify, documentOf, importsOf, orderOf, reachesLuz, runPath, STYLESHEET } from "./rules/load.js";
import { cssRules, markupTokens } from "./rules/css.js";
import { checkParsed, namesLuz } from "./rules/index.js";
import { createBudget } from "./rules/shared.js";
import { themeFindings, unreadTheme } from "./rules/theme.js";
import { projectVersions } from "./rules/versions.js";
import { cleanText, displayPath } from "./sanitize.js";
import { collect, readLimited } from "./walk.js";

// dist/data of this package: from src/ and from the bundle in dist/ alike
const BUNDLED_DATA = fileURLToPath(new URL("../dist/data/", import.meta.url));
// dist/agents/ of this package: the reviewer `luz-check agent` prints, read when asked
const BUNDLED_AGENT = fileURLToPath(new URL("../dist/agents/luz-agent-accessibility.md", import.meta.url));
// The text of --help (usage.js), beside the bundle too
const BUNDLED_HELP = fileURLToPath(new URL("../dist/help.txt", import.meta.url));
const NO_MANIFEST = "No LUZ manifest to read in node_modules/@luz-ds or in luz-check itself; reinstall @luz-ds/check.";

const VALUE_OPTIONS = new Set(["--config", "--theme", "--ext"]);
const EXTENSION = /^\.?[A-Za-z0-9]{1,16}$/;
const OPTION_HINT = "luz-check --help lists the options.";

/** The one text a person may see for something that came from outside: cut, then escaped. */
const shown = (value, max = 80) => displayPath([...String(value)].slice(0, max).join(""));

const listed = (inputs) => inputs.map((input) => shown(input)).join(", ");

const usageError = (text) => ({ code: 2, stdout: "", stderr: `${text}\n` });

/** A file beside the bundle, written by the build and never inlined, as it is. */
function printed(path, name) {
  try {
    return { code: 0, stdout: readFileSync(path, "utf-8"), stderr: "" };
  } catch {
    return usageError(`luz-check could not read its ${name} file; reinstall @luz-ds/check.`);
  }
}

/**
 * @param {string[]} args
 * @returns {{ error: string } | { json: boolean, strict: boolean, config: string | null, themes: string[], ext: string[], paths: string[] }}
 */
function parseArgs(args) {
  const options = { json: false, strict: false, config: null, themes: [], ext: [], paths: [] };
  let onlyPaths = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (onlyPaths || !arg.startsWith("-") || arg === "-") {
      options.paths.push(arg);
      continue;
    }
    if (arg === "--") onlyPaths = true;
    else if (arg === "--json") options.json = true;
    else if (arg === "--strict") options.strict = true;
    else {
      const equals = arg.indexOf("=");
      const name = equals === -1 ? arg : arg.slice(0, equals);
      if (!VALUE_OPTIONS.has(name)) return { error: `Unknown option ${shown(arg, 40)}; ${OPTION_HINT}` };
      const value = equals === -1 ? args[++i] : arg.slice(equals + 1);
      if (value === undefined || value === "" || (equals === -1 && value.startsWith("-"))) return { error: `${name} needs a value; ${OPTION_HINT}` };
      if (name === "--config") options.config = value;
      else if (name === "--theme") options.themes.push(value);
      else {
        for (const part of value.split(",")) {
          const extension = part.trim();
          if (!EXTENSION.test(extension)) return { error: `--ext takes extensions such as .astro,.vue, not ${shown(extension, 20)}` };
          options.ext.push(extension.startsWith(".") ? extension : `.${extension}`);
        }
      }
    }
  }
  return options;
}

/** What the readers say about one file, and its elements or classes for the rules. */
function parseFile(file) {
  const css = file.kind === "css" ? readCss(file.text, file.path) : null;
  const errors = css ? css.findings.map(({ line, column }) => ({ line, column, kind: "CSS" })) : [];
  const records = [];
  for (const record of css ? [] : scan(file.text, file.path)) {
    if (record.type === "error") {
      errors.push({ line: record.line, column: record.column, kind: "HTML" });
      break;
    }
    records.push(record);
  }
  return { ...file, css, records, errors };
}

/** The classes some stylesheet of the run defines: a .css file or a <style> of a page. Read once, on the first need. */
function definedClasses(files) {
  let names = null;
  const build = () => {
    names = new Set();
    for (const { kind, text } of files) {
      for (const [start, end] of kind === "css" ? [[0]] : styleBlocks(text)) for (const entry of readCss(text.slice(start, end)).classes) if (entry.defined) names.add(entry.name);
    }
  };
  return {
    has(name) {
      if (names === null) build();
      return names.has(name);
    },
  };
}

/** The `@import` URLs of each stylesheet of the run, by path: where a <link> to the project's own CSS leads. */
function importsOfRun(files) {
  const imports = new Map();
  for (const file of files) if (file.kind === "css" && file.text.includes("@import")) imports.set(file.path, importsOf(file.text));
  return imports;
}

/** luz-check.json of the working directory, or the file --config names. -> { config, file } */
function loadConfig(cwd, option) {
  const wanted = option === null ? resolve(cwd, "luz-check.json") : resolve(cwd, option);
  const name = displayPath(option === null ? "luz-check.json" : relative(resolve(cwd), wanted).split(sep).join("/") || ".");
  let stat;
  try {
    stat = lstatSync(wanted);
  } catch {
    if (option === null) return { config: parseConfig("{}"), file: null };
    throw new ConfigError(name, "was not found");
  }
  if (stat.isSymbolicLink()) throw new ConfigError(name, "is a link, which luz-check does not follow; name the file itself");
  if (!stat.isFile()) throw new ConfigError(name, "is not a file");
  const read = readLimited(wanted, 1 << 20);
  if (read.reason) throw new ConfigError(name, read.reason === "too-large" ? "is larger than 64 kB" : "could not be read");
  return { config: parseConfig(read.text, name), file: name };
}

function execute(argv, env) {
  if (!Array.isArray(argv) || argv.some((arg) => typeof arg !== "string")) return usageError(`luz-check takes text arguments; ${OPTION_HINT}`);
  // --help and --version answer first, whatever else is wrong with the line
  if (argv.includes("--help") || argv.includes("-h")) return printed(BUNDLED_HELP, "help");
  const version = env && typeof env.version === "string" ? env.version : null;
  if (argv.includes("--version") || argv.includes("-v")) {
    if (version === null) return usageError("luz-check has no version here.");
    return { code: 0, stdout: `@luz-ds/check ${cleanText(version, 40)}\n`, stderr: "" };
  }
  const options = parseArgs(argv);
  if ("error" in options) return usageError(options.error);
  if (!env || typeof env.cwd !== "string" || version === null) return usageError("luz-check needs a working directory and a version.");
  const { cwd } = env;

  if (options.paths.length === 1 && options.paths[0] === "agent") {
    // A folder named agent is ./agent
    return printed(BUNDLED_AGENT, "agent");
  }

  const { config, file: configFile } = loadConfig(cwd, options.config);
  const strict = options.strict || config.strict;
  const inputs = options.paths.length > 0 ? options.paths : ["."];

  const extensions = [...new Set(options.ext)];
  const read = collect(inputs, { cwd, ext: extensions, ignore: config.ignore });
  if (read.missing.length > 0) {
    return usageError(`No file matches ${listed(read.missing)}; luz-check reads .html, .htm and .css files and the extensions of --ext.`);
  }

  // Theme files are CSS the contrast check reads; they are read, and counted, like any other file
  const themes = [...config.themes, ...options.themes];
  for (const theme of themes) {
    if (!theme.toLowerCase().endsWith(".css")) return usageError(`Theme ${shown(theme)} is not a .css file.`);
  }
  // One at a time: the order they are named in is the load order
  const themed = themes.map((theme) => collect([theme], { cwd }));
  const absent = themed.flatMap((one) => one.missing);
  if (absent.length > 0) return usageError(`No theme file ${listed(absent)}.`);

  const files = [...read.files];
  const skipped = [...read.skipped];
  for (const one of themed) {
    for (const file of one.files) if (!files.some((known) => known.path === file.path)) files.push(file);
    for (const entry of one.skipped) if (!skipped.some((known) => known.file === entry.file)) skipped.push(entry);
  }

  if (files.length === 0) {
    const left = read.ignored > 0 ? ` (${read.ignored} left out by the ignore list)` : "";
    return usageError(`No HTML or CSS file to read${left}; luz-check reads .html, .htm and .css files and the extensions of --ext.`);
  }

  const data = typeof env.data === "string" && env.data !== "" ? env.data : BUNDLED_DATA;
  const facts = createFacts({ data });
  const defined = definedClasses(files);
  const imports = importsOfRun(files);
  const startFile = createBudget();
  const manifests = [];
  const findings = [];
  // The facts of the packages a folder sees, listed once in the report; null when no manifest is to be had
  let missing = false;
  const worlds = new Map(); // world -> the first file that asked for it, for load/versions
  const worldOf = (directory, file) => {
    const world = facts.forDirectory(directory);
    if (world.packages.length === 0) {
      missing = true;
      return null;
    }
    if (!worlds.has(world)) worlds.set(world, file);
    for (const entry of world.packages) {
      if (!manifests.some((known) => known.package === entry.package && known.version === entry.version && known.source === entry.source)) manifests.push(entry);
    }
    return world;
  };
  const themesNamed = []; // the data-theme of each page, for the theme no file of the run writes
  const linked = []; // the stylesheets the pages of the run link, for the order of the theme files
  // load/no-stylesheet: the pages that name LUZ (a fragment or a file of --ext has no head to link from), and whether any file of the run brings a stylesheet
  const named = [];
  let reached = false;
  const loaded = new Map(); // a component stylesheet that is loaded -> the first place that loads it, for unused/stylesheet
  const load = (entry, place) => {
    if (entry?.file && !loaded.has(`${entry.pkg}/${entry.file}`)) loaded.set(`${entry.pkg}/${entry.file}`, { ...entry, place });
  };
  for (const file of files) {
    const parsed = parseFile(file);
    for (const error of parsed.errors) {
      const key = file.kind === "template" ? "parse/error:template" : "parse/error";
      findings.push(finding(key, { file: file.path, line: error.line, column: error.column, vars: { kind: error.kind } }));
    }
    const directory = dirname(resolve(cwd, file.path));
    const take = startFile();
    let doc = null;
    if (file.kind === "css") {
      reached = reached || reachesLuz(file.path, imports);
      for (const url of imports.get(file.path) ?? []) load(classify(url), { file: file.path });
      // The warnings about a stylesheet are for any stylesheet, whether it names LUZ or not
      for (const found of cssRules({ file: file.path, css: parsed.css, text: file.text, world: () => worldOf(directory, file.path), take })) findings.push(found);
      if (missing) return usageError(NO_MANIFEST);
    } else {
      doc = documentOf(parsed.records, file.path, imports);
      reached = reached || doc.bundled || doc.dynamic || doc.inline || doc.entries.length > 0;
      for (const entry of doc.entries) load(entry, { file: file.path, line: entry.record.line, column: entry.record.column });
      if (file.text.includes("--luz-")) findings.push(...markupTokens({ file: file.path, text: file.text, records: parsed.records, world: () => worldOf(directory, file.path), take }));
      if (missing) return usageError(NO_MANIFEST);
      for (const record of parsed.records) {
        if (record.name === "html" && record.attrs?.has("data-theme")) themesNamed.push({ file: file.path, theme: record.attrs.get("data-theme").value });
        const rel = record.name === "link" ? record.attrs.get("rel") : undefined;
        const href = rel !== undefined && STYLESHEET.test(rel.value) ? record.attrs.get("href") : undefined;
        const target = href === undefined ? null : runPath(file.path, href.value);
        if (target !== null) linked.push(target);
      }
    }
    if (!namesLuz(parsed)) continue;
    if (doc !== null && doc.page && file.kind === "html" && parsed.errors.length === 0) named.push(file.path);
    const world = worldOf(directory, file.path);
    if (world === null) return usageError(NO_MANIFEST);
    for (const found of checkParsed(parsed, { world, defined, take, doc })) findings.push(found);
  }
  findings.push(...unreadTheme(themesNamed, files));
  // The theme rules read the stylesheets together, in load order
  const sheets = files.filter((file) => file.kind === "css");
  if (sheets.length > 0) {
    const given = [...new Set(themed.flatMap((one) => one.files.map((file) => file.path)))];
    for (const found of themeFindings({ files: sheets, named: given, linked, tokensFor: (path, bundled) => facts.tokensFor(dirname(resolve(cwd, path)), bundled) })) findings.push(found);
  }
  // The project around the run: the CSS it did not read, and the modules that load LUZ
  const { css, sources } = survey(cwd, files);
  const asked = inputs.map((input) => posix.normalize(input.replaceAll("\\", "/")).replace(/\/$/, ""));
  for (const source of sources) {
    const imports = importsOfScript(source.text);
    if (imports.length > 0) reached = true;
    const entries = imports.filter((entry) => !entry.css).map(({ url, line }) => ({ ...classify(url), line }));
    // What is said of a module is said only when its folder was asked for
    if (entries.length === 0 || !asked.some((path) => path === "." || source.path === path || source.path.startsWith(`${path}/`))) continue;
    findings.push(...orderOf(entries, source.path));
    for (const entry of entries) load(entry, { file: source.path, line: entry.line });
  }
  // An unknown name may be how a stylesheet is used: a misspelled class, or one of a newer release
  if (!findings.some(({ rule }) => rule === "class/unknown" || rule === "element/unknown")) findings.push(...unusedSheets({ loaded: [...loaded.values()], read: files, cwd, worldOf: (file) => worldOf(dirname(resolve(cwd, file)), file) }));
  if (named.length > 0 && !reached) findings.push(finding("load/no-stylesheet", { file: named[0], vars: { count: String(named.length) } }));
  for (const found of projectVersions({ worlds: [...worlds].map(([world, file]) => ({ world, file })), cwd })) findings.push(found);
  // A warning a config switched off is not reported; a blocking rule cannot be switched off
  const kept = findings.filter((found) => !(found.severity === "warn" && config.rules[found.rule] === "off"));
  const order = new Map(PACKAGE_ORDER.map((name, index) => [`@luz-ds/${name}`, index]));
  manifests.sort((a, b) => order.get(a.package) - order.get(b.package));
  const report = buildReport({
    version,
    files: files.map((file) => file.path),
    manifests,
    findings: kept,
    skipped,
    config: { file: configFile, off: Object.keys(config.rules) },
    ignored: read.ignored,
    strict,
    css,
  });
  return { code: report.ok ? 0 : 1, stdout: options.json ? formatJson(report) : formatText(report), stderr: "" };
}

/**
 * @param {string[]} argv arguments after the program name
 * @param {{ version: string, cwd: string }} env
 * @returns {{ code: number, stdout: string, stderr: string }}
 */
export function run(argv, env) {
  try {
    return execute(argv, env);
  } catch (error) {
    if (error instanceof ConfigError) return usageError(cleanText(error.message, 200));
    // One fixed line: what the error said may hold a path or text from a file
    return usageError("luz-check stopped on an internal error; no file was checked.");
  }
}
