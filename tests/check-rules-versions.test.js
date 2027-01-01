/**
 * load/versions of @luz-ds/check: tokens, core and catalog are released together and tested only together, and their peer
 * ranges accept older ones, so npm says nothing when they differ. A warning, once a page for the CDN addresses and once a
 * run for the packages of the project, read offline.
 */
import { afterAll, describe, expect, it } from "vitest";
import { removeWorkspaces } from "./helpers/check-fixtures.js";
import { check, links, ofRule, page } from "./helpers/check-run.js";

afterAll(removeWorkspaces);
const cdn = (pkg, version, file) => `  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@luz-ds/${pkg}${version ? `@${version}` : ""}/dist/${file}">`;
const button = '<button class="luz-btn">Go</button>';
const found = (files, options) => ofRule(check(files, options), "load/versions");
const manifest = (tokens, core) => JSON.stringify({ dependencies: { "@luz-ds/tokens": tokens, "@luz-ds/core": core } });
const local = { "index.html": page(button) };

describe("load/versions: the addresses of a page", () => {
  it("warns at the first address that is not at the version of the one before it, and says both", () => {
    const [finding, ...rest] = found({ "index.html": page(button, links(cdn("tokens", "0.3.0", "luz-tokens.min.css"), cdn("core", "0.6.1", "luz.min.css"), cdn("catalog", "0.5.0", "components/hero.min.css"))) });
    expect(rest).toEqual([]);
    expect(finding).toMatchObject({ severity: "warn", file: "index.html", line: 7, message: "core is 0.6.1 and tokens is 0.3.0; use one version for tokens, core and catalog" });
    expect(finding.docs).toMatch(/\/docs\/get-started\/upgrade\/#one-version$/);
  });

  it("reads the scripts too, and an import in a style", () => {
    const script = page(`${button}<script type="module" src="https://cdn.jsdelivr.net/npm/@luz-ds/core@0.5.0/dist/luz.min.js"></script>`, links(cdn("tokens", "0.6.1", "luz-tokens.min.css"), cdn("core", "0.6.1", "luz.min.css")));
    expect(found({ "index.html": script })).toHaveLength(1);
    const style = page(button, '<style>@import "https://x.test/@luz-ds/tokens@0.6.1/dist/luz-tokens.css"; @import "https://x.test/@luz-ds/core@0.6.0/dist/luz.css";</style>\n');
    expect(found({ "index.html": style })).toHaveLength(1);
  });

  it("is silent at one version, with an address that names none, and for the checker's own version", () => {
    expect(found({ "index.html": page(button, links(cdn("tokens", "0.6.1", "luz-tokens.min.css"), cdn("core", "0.6.1", "luz.min.css"))) })).toEqual([]);
    expect(found({ "index.html": page(button, links(cdn("tokens", "0.6.1", "luz-tokens.min.css"), cdn("core", "", "luz.min.css"), cdn("check", "0.5.1", "x.css"))) })).toEqual([]);
  });
});

describe("load/versions: the packages of the project", () => {
  it("warns once a run when the installed ones differ", () => {
    const both = { ...local, "about.html": page(button) };
    const mixed = { ...both, "node_modules/@luz-ds/core/package.json": "" };
    const result = check(mixed, { installed: { overrides: { core: { version: "0.2.0" } } } });
    expect(ofRule(result, "load/versions")).toHaveLength(1);
    expect(ofRule(result, "load/versions")[0].message).toMatch(/^core is 0\.2\.0 and tokens is 0\.1\.0;/);
    expect(found(both, { installed: {} })).toEqual([]);
  });

  it("reads the ranges of package.json when none is installed, at their lowest version", () => {
    expect(found({ ...local, "package.json": manifest("^0.3.0", "~0.6.1") })).toMatchObject([{ file: "package.json", severity: "warn", message: "core is 0.6.1 and tokens is 0.3.0; use one version for tokens, core and catalog" }]);
    for (const same of [manifest("^0.6.1", "0.6.1"), manifest("latest", "0.6.1"), manifest("workspace:*", "0.6.1"), "not json", "[]", "null"]) expect(found({ ...local, "package.json": same }), same).toEqual([]);
  });
});
