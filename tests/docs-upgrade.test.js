/**
 * The page Upgrade LUZ (/docs/get-started/upgrade/): how to know your version, the command, the order, what each release
 * after 0.3.0 asks and how to check. What a release asks is written by the build from the CHANGELOGs, so it is never old.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { buildSite, scanSite } from "../scripts/docs-site/site.js";
import { parse, queryAll, textOf } from "./helpers/html-dom.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => (existsSync(join(root, path)) ? readFileSync(join(root, path), "utf-8") : "");
const ROUTE = "/docs/get-started/upgrade/";
const { rendered } = buildSite(scanSite(join(root, "apps/docs"), root), { unchecked: ["/"] });
const html = rendered.get(ROUTE) ?? "";
/** The versions of core with a marked change, and the ones without, after 0.3.0. */
const versions = read("packages/core/CHANGELOG.md").split(/^## /m).slice(1).map((part) => ({ version: part.split("\n")[0], breaks: /\*\*Breaking:\*\*/.test(part) })).filter(({ version }) => version.localeCompare("0.3.0", "en", { numeric: true }) > 0);

describe("the page Upgrade LUZ", () => {
  it("says how to know the version, the command, one version for the three packages and how to check", () => {
    const text = textOf(queryAll(parse(html), "main")[0]);
    expect(text).toContain("npx @luz-ds/ai@latest upgrade");
    expect(text).toContain("npm ls @luz-ds/tokens @luz-ds/core @luz-ds/catalog");
    expect(text).toMatch(/npx @luz-ds\/check@\d/);
    expect(text).toContain("check-contrast");
    expect(html).toContain('id="one-version"');
  });

  it("has a heading for each release that asks for something, and names the ones that ask nothing", () => {
    const ids = queryAll(parse(html), "h3").map((n) => n.attrs.get("id"));
    expect(versions.length).toBeGreaterThan(4);
    for (const { version, breaks } of versions) if (breaks) expect(ids, version).toContain(`release-${version.replaceAll(".", "-")}`);
    const quiet = /These releases ask nothing of you: ([^<]*)</.exec(html)?.[1] ?? "";
    for (const version of ["0.4.1", "0.5.1", "0.6.0", "0.6.1"]) expect(quiet).toContain(version);
  });

  it("says the two visible changes, with what to write to keep the old look, and escapes their code", () => {
    expect(html).toContain('<code>&lt;html data-theme="light"&gt;</code>');
    expect(html).toMatch(/no longer a dark panel/);
    expect(html).not.toContain("**");
    expect(html).not.toContain("luz:releases");
  });

  it("is linked from Install LUZ and from the commands of the skill, in English and in Spanish", () => {
    for (const from of ["get-started/", "ai/commands/"]) expect(rendered.get(`/docs/${from}`), from).toContain(`href="${ROUTE}"`);
    for (const from of ["get-started/index.html", "ai/commands.html"]) expect(read(`apps/docs/i18n/es/pages/${from}`), from).toContain(`href="${ROUTE}"`);
  });

  it("is one of the pages the build fails for when its marker is missing", async () => {
    const { fillReleaseMarker } = await import("../scripts/docs-site/upgrade.js");
    expect(() => fillReleaseMarker("<p>x</p>", {}, { file: "x.html" })).toThrow(/x\.html: .*luz:releases/);
  });
});
