/**
 * luz-check says what it read and what it did not (dev/FRICTION.md: "An agent
 * rebuilt pieces LUZ already has"). A run with no findings on a project whose
 * CSS is in `.vue` files said "no findings", and nobody knew that most of the
 * CSS was never read.
 *
 * - the report has `css`: the stylesheets read and their lines, the <style> of
 *   the markup, and the files of the project with CSS that were not read. It is
 *   never a finding and never changes the exit code.
 * - `unused/stylesheet`: a component stylesheet of LUZ that is loaded and that
 *   nothing uses, said only when every file was read.
 * - a module that imports LUZ stylesheets loads them, as a page does.
 * - an unknown --luz-* token in a `style` or a <style> is reported, with a
 *   fallback or without one.
 * - a link that is off may be a span with role="link", unless it can still be
 *   reached or followed.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { run } from "../packages/check/src/cli.js";

const made = [];
afterAll(() => made.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

/** Writes `files` in a new folder and runs the command there. */
function check(files, ...argv) {
  const cwd = mkdtempSync(join(tmpdir(), "luz-check-reach-"));
  made.push(cwd);
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(cwd, path)), { recursive: true });
    writeFileSync(join(cwd, path), text);
  }
  const at = { version: "0.0.0", cwd };
  return { ...JSON.parse(run([...argv, "--json"], at).stdout), code: run(argv, at).code, text: run(argv, at).stdout };
}

const link = (pkg, file) => `<link rel="stylesheet" href="/node_modules/@luz-ds/${pkg}/dist/${file}">`;
const page = (body, ...links) => `<!doctype html>
<html lang="en">
<head><title>x</title>
${[link("tokens", "luz-tokens.css"), link("core", "luz.css"), ...links].join("\n")}
</head>
<body>
${body}
</body>
</html>
`;
const of = (report, rule) => report.findings.filter((found) => found.rule === rule);

describe("what the run read", () => {
  it("counts the stylesheets and the lines it read", () => {
    const report = check({ "index.html": page("<p>a</p>"), "a.css": ".a { color: red; }\n.b { color: red; }\n", "b.css": ".c { color: red; }\n" });
    expect(report.css.sheets).toEqual({ files: 2, lines: 3 });
    expect(report.text).toContain("CSS read: 2 stylesheets (3 lines)");
  });

  it("names the files with CSS that it did not read, and does not fail for them", () => {
    const report = check(
      {
        "index.html": page("<p>a</p>"),
        "src/App.vue": "<template><p>a</p></template>\n<style scoped>\n.a { color: red; }\n.b { color: red; }\n</style>\n",
        "src/theme.scss": "$a: 1px;\n",
        "src/Plain.vue": "<template><p>a</p></template>\n",
      },
      "--strict",
    );
    expect(report.css.unread).toEqual({ files: 2, lines: 3, complete: true, paths: ["src/App.vue", "src/theme.scss"] });
    expect(report.text).toContain("CSS not read: 2 files (3 lines): src/App.vue, src/theme.scss");
    expect(report.text).toContain("some CSS not read");
    expect(report.findings).toEqual([]);
    expect([report.ok, report.code]).toEqual([true, 0]);
  });

  it("leaves out what is installed or generated, and says so when nothing is left", () => {
    const sheet = ".a { color: red; }\n";
    const report = check({ "index.html": page("<p>a</p>"), "node_modules/x/a.scss": sheet, "dist/a.css": sheet, "build/a.css": sheet, "coverage/a.css": sheet, ".cache/a.css": sheet }, "index.html");
    expect(report.css.unread).toEqual({ files: 0, lines: 0, complete: true, paths: [] });
    expect(report.text).toContain("CSS not read: 0 files");
    expect(report.text).not.toContain("some CSS not read");
  });

  it("names the stylesheets beside the page when only the page was asked for, a few of them in the text", () => {
    const sheets = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`css/${String(i).padStart(2, "0")}.css`, ".a { color: red; }\n"]));
    const report = check({ "index.html": page("<p>a</p>"), ...sheets }, "index.html");
    expect(report.css.unread).toMatchObject({ files: 30, lines: 30, complete: true });
    expect(report.css.unread.paths).toHaveLength(20);
    expect(report.text.match(/css\/\d\d\.css/g)).toHaveLength(5);
  });

  it("reads the same files with --ext, and then has nothing left unread", () => {
    const report = check({ "index.html": page("<p>a</p>"), "src/App.vue": '<template><p class="a">a</p></template>\n<style>\n.a { color: red; }\n</style>\n' }, "--ext", ".vue");
    expect(report.css.unread.files).toBe(0);
    expect(report.css.styles).toEqual({ files: 1, lines: 1 });
  });
});

describe("unused/stylesheet", () => {
  const SHEET = link("catalog", "components/timeline.css");
  const used = (files, ...argv) => of(check(files, ...argv), "unused/stylesheet");

  it("warns about a component stylesheet that nothing uses, and says how many files were read", () => {
    const found = used({ "index.html": page("<p>a</p>", SHEET), "other.html": page("<p>b</p>") });
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ severity: "warn", file: "index.html" });
    expect(found[0].message).toContain("@luz-ds/catalog/components/timeline.css");
    expect(found[0].message).toContain("files read (2)");
  });

  it.each([
    ["the page has the element", { "index.html": page("<luz-timeline></luz-timeline>", SHEET) }],
    ["another page has it", { "index.html": page("<p>a</p>", SHEET), "b.html": page("<luz-timeline></luz-timeline>") }],
    ["a script writes it", { "index.html": page("<p>a</p>", SHEET), "app.js": 'el.innerHTML = "<luz-timeline></luz-timeline>";\n' }],
    ["a file that was not asked for has it", { "index.html": page("<p>a</p>", SHEET), "src/List.vue": "<template><luz-timeline></luz-timeline></template>\n" }],
    ["a script finishes the name", { "index.html": page("<p>a</p>", SHEET), "app.js": "el.innerHTML = `<luz-${kind}>`;\n" }],
  ])("is silent when %s", (_, files) => {
    expect(used(files)).toEqual([]);
  });

  it("waits while a name is unknown, which may be the use of it, misspelled", () => {
    const report = check({ "index.html": page("<luz-timelin></luz-timelin>", SHEET) });
    expect(of(report, "element/unknown")).toHaveLength(1);
    expect(of(report, "unused/stylesheet")).toEqual([]);
  });

  it("is silent when a file of the project could not be read, because it may be there", () => {
    expect(used({ "index.html": page("<p>a</p>", SHEET), "big.js": `// ${"x".repeat(1024 * 1024 + 1)}\n` })).toEqual([]);
  });

  it("says nothing of luz.css or of the tokens, which every page loads whole", () => {
    expect(used({ "index.html": page("<p>a</p>") })).toEqual([]);
  });
});

describe("a module that imports LUZ stylesheets", () => {
  const main = (...files) => files.map((file) => `import "@luz-ds/${file}";\n`).join("");
  const VUE = '<template><button class="luz-btn">a</button></template>\n';

  it("loads them: the run does not say that no stylesheet is loaded", () => {
    const report = check({ "src/main.js": main("tokens/css", "core/css"), "src/App.vue": VUE }, "src", "--ext", ".vue");
    expect(of(report, "load/no-stylesheet")).toEqual([]);
  });

  it("is reported when it imports one that nothing uses, at its line", () => {
    const report = check({ "src/main.js": main("tokens/css", "core/css", "catalog/components/timeline.css"), "src/App.vue": VUE }, "src", "--ext", ".vue");
    expect(of(report, "unused/stylesheet")).toMatchObject([{ file: "src/main.js", line: 3 }]);
  });
});

describe("css/unknown-token in the markup", () => {
  const tokens = (report) => of(report, "css/unknown-token").map(({ file, line, suggestion }) => [file, line, suggestion]);

  it.each([
    ["a style attribute", '<p style="color: var(--luz-text-primry)">a</p>'],
    ["a style attribute, with a fallback", '<p style="color: var(--luz-text-primry, #000)">a</p>'],
    ["a <style>", "<style>p { color: var(--luz-text-primry); }</style>"],
    ["a <style>, with a fallback", "<style>p { color: var(--luz-text-primry, #000); }</style>"],
  ])("finds it in %s", (_, body) => {
    expect(tokens(check({ "index.html": page(body) }))).toEqual([["index.html", 8, "--luz-text-primary"]]);
  });

  it("leaves a token LUZ has and a name that a template finishes", () => {
    expect(tokens(check({ "index.html": page('<p style="color: var(--luz-text-primary, #000)">a</p>\n<p style="color: var(--luz-text-{{ tone }})">b</p>\n<p style="color-scheme: var(--luz-scheme, light)">c</p>') }))).toEqual([]);
  });

  it("finds it in a stylesheet with a fallback, as without one", () => {
    const report = check({ "index.html": page("<p>a</p>"), "a.css": "p { color: var(--luz-text-primry, #000); }\n" });
    expect(tokens(report)).toEqual([["a.css", 1, "--luz-text-primary"]]);
  });
});

describe("a link that is off", () => {
  const roles = (body) => of(check({ "index.html": page(body) }), "a11y/role-on-generic").length;

  it('is a span with role="link" and aria-disabled="true"', () => {
    expect(roles('<span role="link" aria-disabled="true">Next</span>')).toBe(0);
  });

  it.each([
    ["the keyboard reaches it", 'tabindex="0"'],
    ["a click still follows it", 'onclick="go()"'],
    ["both", 'tabindex="0" onclick="go()"'],
  ])("is reported when %s", (_, attribute) => {
    expect(roles(`<span role="link" aria-disabled="true" ${attribute}>Next</span>`)).toBe(1);
  });
});
