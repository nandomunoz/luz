/**
 * The consumer's contrast checker (packages/tokens/lib/theme.js, behind `luz-tokens check-contrast` and the rules of @luz-ds/check)
 * understands a theme with tones: a [data-tone="name"] selector next to [data-theme] and [data-mode], as the theme oslo
 * of @luz-ds/tokens is written. The targets it measures are "oslo", "oslo/<mode>", "oslo/<tone>" and "oslo/<tone>/<mode>":
 * a block with no tone is the theme's own (its default tone, and every tone that does not set the token), and a block
 * with one layers over it. The checked radio of <luz-theme-mode> is read as the no-JavaScript path of a tone, not
 * reported as a rule that was left unread.
 */
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { analyze } from "../packages/tokens/lib/check.js";
import { run } from "../packages/tokens/lib/cli.js";
import { parseRules, targetsOf, valuesFor } from "../packages/tokens/lib/theme.js";

const repo = fileURLToPath(new URL("../", import.meta.url));
// Without the file (before the theme exists) the tests that read it fail on what they expect, not on a missing file
const OSLO = existsSync(repo + "packages/tokens/src/themes/oslo.css") ? readFileSync(repo + "packages/tokens/src/themes/oslo.css", "utf-8") : "";
const tokensPath = repo + "packages/tokens/dist/tokens.css";

const MODES = ["light", "dark", "high-contrast"];
const names = (rules) => targetsOf(rules).map((t) => t.name);
const target = (rules, name) => targetsOf(rules).find((t) => t.name === name);
const valuesOf = (css, name, file = "t.css") => {
  const rules = parseRules(css);
  const t = target(rules, name);
  expect(t, name + " is a target").toBeTruthy();
  return valuesFor(t, [{ file, rules }]);
};

/** A theme with one tone, in the way oslo is written: the first tone is the theme's own blocks, the second layers over it. */
const TONES = [
  '[data-theme="duo"] { --luz-brand-fill: #111111; --luz-surface-page: #ffffff; }',
  '[data-theme="duo"][data-mode="dark"] { --luz-brand-fill: #222222; --luz-surface-page: #000000; }',
  '[data-theme="duo"][data-tone="wine"] { --luz-brand-fill: #333333; }',
  '[data-theme="duo"][data-tone="wine"][data-mode="dark"] { --luz-brand-fill: #444444; }',
].join("\n");

describe("the targets of a theme with tones", () => {
  it("are the theme and its three modes, then the same for each tone, after the three base modes", () => {
    expect(names(parseRules(TONES))).toEqual(["light", "dark", "high-contrast", "duo", "duo/light", "duo/dark", "duo/high-contrast", "duo/wine", "duo/wine/light", "duo/wine/dark", "duo/wine/high-contrast"]);
  });

  it("carry the tone, null for the theme with none, and keep the shape of a theme without tones", () => {
    const rules = parseRules(TONES);
    expect(target(rules, "duo")).toMatchObject({ theme: "duo", tone: null, mode: null, custom: true });
    expect(target(rules, "duo/wine")).toMatchObject({ theme: "duo", tone: "wine", mode: null, custom: true });
    expect(target(rules, "duo/wine/dark")).toMatchObject({ theme: "duo", tone: "wine", mode: "dark", scheme: "dark", custom: true });
    expect(target(rules, "duo/wine/high-contrast")).toMatchObject({ mode: "high-contrast", scheme: null });
    // A theme with no tone has no target of a tone
    expect(names(parseRules('[data-theme="solo"] { --luz-brand-fill: #111111; }'))).toEqual(["light", "dark", "high-contrast", "solo", "solo/light", "solo/dark", "solo/high-contrast"]);
  });

  it("are the six pages of oslo, and its two default pages, as the file is written", () => {
    expect(names(parseRules(OSLO))).toEqual(["light", "dark", "high-contrast", "oslo", "oslo/light", "oslo/dark", "oslo/high-contrast", "oslo/granate", "oslo/granate/light", "oslo/granate/dark", "oslo/granate/high-contrast"]);
  });
});

describe("the values of a page with a tone", () => {
  it("take the blocks with no tone for the page with no tone, and never a block of a tone", () => {
    expect(valuesOf(TONES, "duo").values["--luz-brand-fill"]).toBe("#111111");
    expect(valuesOf(TONES, "duo/dark").values["--luz-brand-fill"]).toBe("#222222");
  });

  it("layer the blocks of the tone over the theme's own: what the tone leaves out is the theme's", () => {
    const light = valuesOf(TONES, "duo/wine").values;
    expect(light["--luz-brand-fill"]).toBe("#333333");
    expect(light["--luz-surface-page"], "left out by the tone").toBe("#ffffff");
    const dark = valuesOf(TONES, "duo/wine/dark").values;
    expect(dark["--luz-brand-fill"]).toBe("#444444");
    expect(dark["--luz-surface-page"], "left out by the tone, set by the dark block of the theme").toBe("#000000");
  });

  it("do not take a block of another tone", () => {
    const css = TONES + '\n[data-theme="duo"][data-tone="moss"] { --luz-brand-fill: #555555; }';
    expect(valuesOf(css, "duo/wine").values["--luz-brand-fill"]).toBe("#333333");
    expect(valuesOf(css, "duo/moss").values["--luz-brand-fill"]).toBe("#555555");
    expect(valuesOf(css, "duo").values["--luz-brand-fill"]).toBe("#111111");
  });

  it("read the tones of oslo: the action colour is azul's, granate's, in each mode", () => {
    const brand = (name) => valuesOf(OSLO, name, "oslo.css").values["--luz-brand-fill"];
    expect(brand("oslo")).toBe("#1d4ed8");
    expect(brand("oslo/light")).toBe("#1d4ed8");
    expect(brand("oslo/dark")).toBe("#2563eb");
    expect(brand("oslo/granate")).toBe("#9f1239");
    expect(brand("oslo/granate/light")).toBe("#9f1239");
    expect(brand("oslo/granate/dark")).toBe("#d81b47");
    expect(brand("oslo/high-contrast")).toBe("#00256c");
    expect(brand("oslo/granate/high-contrast")).toBe("#6d0f2c");
  });

  it("take, in granate's high contrast, the page of oslo's one high contrast for both tones", () => {
    const azul = valuesOf(OSLO, "oslo/high-contrast", "oslo.css").values;
    const granate = valuesOf(OSLO, "oslo/granate/high-contrast", "oslo.css").values;
    expect(granate["--luz-surface-page"]).toBe(azul["--luz-surface-page"]);
    expect(granate["--luz-text-primary"]).toBe(azul["--luz-text-primary"]);
  });

  it("read the radios of <luz-theme-mode> as the no-JavaScript path of oslo, in both tones, and leave nothing unread", () => {
    for (const name of ["oslo", "oslo/granate", ...MODES.flatMap((m) => ["oslo/" + m, "oslo/granate/" + m])]) {
      expect(valuesOf(OSLO, name, "oslo.css").ignored, name).toEqual([]);
    }
  });

  it("still reports a selector it does not read, as it did", () => {
    const css = TONES + '\n[data-theme="duo"][data-tone="wine"] .card { --luz-brand-fill: #666666; }';
    const { ignored, values } = valuesOf(css, "duo/wine");
    expect(ignored.map((i) => i.selector)).toEqual(['[data-theme="duo"][data-tone="wine"] .card']);
    expect(values["--luz-brand-fill"]).toBe("#333333");
  });
});

describe("luz-tokens check-contrast on a theme with tones", () => {
  const check = (css, args = []) => run(["check-contrast", "oslo.css", ...args], { tokensPath, read: (path) => (path === "oslo.css" ? css : readFileSync(path, "utf-8")) });

  it("passes the real oslo.css in all eleven pages, and reads every rule of it", () => {
    const done = check(OSLO, ["--json"]);
    const report = JSON.parse(done.stdout);
    expect(done.code).toBe(0);
    expect(report.ok).toBe(true);
    expect(report.modes).toEqual(["light", "dark", "high-contrast", "oslo", "oslo/light", "oslo/dark", "oslo/high-contrast", "oslo/granate", "oslo/granate/light", "oslo/granate/dark", "oslo/granate/high-contrast"]);
    expect(report.failures).toEqual([]);
    expect(report.unreadable).toEqual([]);
    expect(report.ignored).toEqual([]);
  });

  it("fails on the page of one tone and one mode, names it, and says where the override is", () => {
    const css = OSLO + '\n[data-theme="oslo"][data-tone="granate"][data-mode="dark"] { --luz-text-secondary: #555555; }\n';
    const done = check(css, ["--json"]);
    const report = JSON.parse(done.stdout);
    expect(done.code).toBe(1);
    expect(report.ok).toBe(false);
    expect([...new Set(report.failures.map((f) => f.mode))]).toEqual(["oslo/granate/dark"]);
    expect(report.failures[0]).toMatchObject({ foreground: "--luz-text-secondary", minimum: 4.5 });
    expect(report.failures[0].overrides.map((o) => o.file)).toContain("oslo.css");
    expect(check(css).stdout).toContain("✗ oslo/granate/dark: --luz-text-secondary on surface-page");
  });

  it("gives analyze() the same verdict: a tone is a page of its own, the other tone is not blamed", () => {
    const rules = parseRules(OSLO + '\n[data-theme="oslo"][data-tone="granate"][data-mode="light"] { --luz-text-primary: #cccccc; }\n');
    const result = analyze([{ file: "tokens", rules: parseRules(readFileSync(tokensPath, "utf-8")) }, { file: "oslo.css", rules }]);
    const modes = [...new Set(result.failures.map((f) => f.mode))];
    expect(modes).toEqual(["oslo/granate/light"]);
  });
});
