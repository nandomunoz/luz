/**
 * LUZ — the contrast engine and `luz-tokens check-contrast`
 * (packages/tokens/lib, packages/tokens/bin). The engine is shared with
 * scripts/check-contrast.js and with the docs pages; these tests pin the
 * colour reader, the cascade model and the command's report and exit codes,
 * and that the pairs the docs pages print are pairs the command checks.
 */
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { PAIRS, createResolver, expandPairs, formatRatio, parseColor, ratio } from "../packages/tokens/lib/contrast.js";
import { run } from "../packages/tokens/lib/cli.js";
import { site } from "./helpers/docs-site.js";

const tokensPath = fileURLToPath(new URL("../packages/tokens/dist/tokens.css", import.meta.url));
const built = existsSync(tokensPath);

/** Run the command over in-memory files. */
const check = (files, args = []) =>
  run(["check-contrast", ...Object.keys(files), ...args], {
    tokensPath,
    read: (path) => {
      if (path in files) return files[path];
      return readFileSync(path, "utf-8");
    },
  });
const json = (files, args = []) => JSON.parse(check(files, [...args, "--json"]).stdout);

describe("parseColor and ratio", () => {
  it("reads hex, rgb and hsl in both syntaxes, and the three keywords", () => {
    expect(parseColor("#fff")).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(parseColor("#00000080").a).toBeCloseTo(0.502, 2);
    expect(parseColor("rgb(10 20 30 / 50%)")).toEqual({ r: 10, g: 20, b: 30, a: 0.5 });
    expect(parseColor("rgba(10, 20, 30, 0.25)").a).toBe(0.25);
    expect(parseColor("hsl(0 100% 50%)")).toMatchObject({ r: 255, g: 0, b: 0 });
    expect(parseColor("transparent").a).toBe(0);
  });

  it("refuses what it cannot measure instead of guessing", () => {
    for (const value of ["rebeccapurple", "color-mix(in srgb, red, blue)", "oklch(0.7 0.1 200)", "var(--x)"]) {
      expect(() => parseColor(value), value).toThrow(/cannot read the colour/);
    }
  });

  it("gives the WCAG ratios: 21:1 for black on white, 1:1 for equal colours", () => {
    expect(ratio(parseColor("#000"), parseColor("#fff"))).toBeCloseTo(21, 5);
    expect(ratio(parseColor("#777"), parseColor("#777"))).toBe(1);
    expect(formatRatio(4.549)).toBe("4.5:1");
  });
});

describe("color-mix(), light-dark() and var() inside them", () => {
  const rounded = (value) => {
    const { r, g, b, a } = parseColor(value);
    return [...[r, g, b].map(Math.round), Number(a.toFixed(3))];
  };

  // The numbers are Chromium's, read from a canvas
  it("mixes as the browser does, in srgb and in oklab, with the shares on either side", () => {
    expect(rounded("color-mix(in srgb, #ff0000, #0000ff)")).toEqual([128, 0, 128, 1]);
    expect(rounded("color-mix(in srgb, #ff0000 25%, #0000ff)")).toEqual([64, 0, 191, 1]);
    expect(rounded("color-mix(in srgb, #ff0000, 25% #0000ff)")).toEqual([191, 0, 64, 1]);
    expect(rounded("color-mix(in oklab, #ffffff, #000000)")).toEqual([99, 99, 99, 1]);
    expect(rounded("color-mix(in oklab, #2365a6 80%, #231c16)")).toEqual([40, 86, 135, 1]);
  });

  it("keeps the alpha: a share of transparent, and shares that add up to less than 100%", () => {
    expect(rounded("color-mix(in oklab, #2172c1 9%, transparent)")).toEqual([33, 114, 193, 0.09]);
    expect(rounded("color-mix(in srgb, #ff0000 20%, #ff0000 30%)")).toEqual([255, 0, 0, 0.5]);
  });

  it("refuses a mix in another space, or of a colour it cannot read", () => {
    for (const value of ["color-mix(in oklch, #ff0000, #0000ff)", "color-mix(in srgb, tomato, #0000ff)", "color-mix(in srgb, #ff0000)", "color-mix(in srgb, #ff0000 0%, #0000ff 0%)"]) expect(() => parseColor(value), value).toThrow(/cannot read the colour/);
  });

  it("follows var() inside a function, and picks the side of light-dark() the scheme asks for", () => {
    const values = { "--a": "light-dark(#fff, var(--b))", "--b": "#000", "--c": "color-mix(in srgb, var(--a) 50%, var(--missing, #f00))" };
    expect(createResolver(values)("--a")).toEqual({ value: "#fff", chain: ["--a"] });
    expect(createResolver(values, { scheme: "dark" })("--c")).toEqual({ value: "color-mix(in srgb, #000 50%, #f00)", chain: ["--c", "--a", "--b"] });
  });

  it("stops at a loop, and at a file made to grow for ever", () => {
    expect(() => createResolver({ "--a": "color-mix(in srgb, var(--b), #fff)", "--b": "var(--a)" })("--a")).toThrow(/refers to itself/);
    const bomb = { "--x0": "#fff" };
    for (let i = 1; i < 60; i++) bomb[`--x${i}`] = `var(--x${i - 1}) var(--x${i - 1})`;
    expect(() => createResolver(bomb)("--x59")).toThrow(/too many/);
  });
});

describe.skipIf(!built)("luz-tokens check-contrast", () => {
  it("passes LUZ's own tokens, with nothing overridden", () => {
    const report = json({ "empty.css": "" });
    expect(report.ok).toBe(true);
    expect(report.modes).toEqual(["light", "dark", "high-contrast"]);
    expect(report.checked).toBeGreaterThan(300);
    expect(check({ "empty.css": "" }).code).toBe(0);
  });

  it("passes a file that sets only the size knobs, and reads and ignores nothing in it", () => {
    // Sizes are not colours: a stylesheet of `:root { --luz-type-base: … }` is a "light" target with LUZ's own colours
    const css = ":root {\n  --luz-type-base: 1.125rem;\n  --luz-type-ratio: 1.2;\n  --luz-space-unit: 0.1875rem;\n}\n";
    const report = json({ "sizes.css": css });
    expect(report).toMatchObject({ ok: true, failures: [], unreadable: [], ignored: [] });
    expect(report.checked).toBeGreaterThan(300);
    expect(check({ "sizes.css": css }).code).toBe(0);
  });

  it("passes the same knobs in a media query on :root, as a consumer re-scales paper", () => {
    const css = "@media print { :root { --luz-type-base: 0.9375rem; } }\n";
    const report = json({ "print.css": css });
    expect(report.ok).toBe(true);
    expect(report.unreadable).toEqual([]);
  });

  it("fails a text pair below 4.5:1, says where the colour was set, and exits 1", () => {
    const css = ":root {\n  --luz-text-secondary: #999;\n}\n";
    const result = check({ "my.css": css });
    expect(result.code).toBe(1);
    expect(result.stdout).toMatch(/✗ .*light.*--luz-text-secondary on surface-page is 2\.6:1, needs 4\.5:1 \(text\)/);
    expect(result.stdout).toContain("--luz-text-secondary: #999 is set in my.css:2");
    const report = json({ "my.css": css });
    expect(report.ok).toBe(false);
    const f = report.failures.find((x) => x.mode === "light" && x.background === "surface-page");
    expect(f).toMatchObject({ foreground: "--luz-text-secondary", minimum: 4.5, kind: "text" });
    expect(f.overrides).toEqual([{ token: "--luz-text-secondary", value: "#999", file: "my.css", line: 2 }]);
  });

  it("writes the control characters of a stylesheet as \\u{hex}, never to the terminal", () => {
    const css = ":root {\n  --luz-text-secondary: #999;\n}\n.x\x1bpwned\x07 { --luz-text-primary: #000; }\n";
    const result = check({ "esc.css": css });
    // eslint-disable-next-line no-control-regex -- no control character but the newline reaches the terminal
    expect(result.stdout).not.toMatch(/[\x00-\x09\x0b-\x1f\x7f-\x9f]/);
    expect(result.stdout).toContain("\\u{1b}pwned\\u{7}");
  });

  it("holds a focus ring and a field border to 3:1, as UI components", () => {
    const report = json({ "my.css": ":root { --luz-focus-ring: #eee; --luz-input-border: #ddd; }" });
    const kinds = new Set(report.failures.map((f) => f.kind));
    expect(kinds).toEqual(new Set(["ui"]));
    expect(report.failures.every((f) => f.minimum === 3)).toBe(true);
  });

  it("applies [data-theme] blocks to their own mode only", () => {
    const report = json({ "my.css": '[data-theme="dark"] { --luz-text-primary: #555; }' });
    const modes = new Set(report.failures.map((f) => f.mode));
    expect(modes).toEqual(new Set(["dark"]));
  });

  it("lets a later :root win over LUZ's dark block at equal specificity, as the browser does", () => {
    // #555 is fine on the light page and unreadable on the dark one
    const report = json({ "my.css": ":root { --luz-text-primary: #555; }" });
    expect(new Set(report.failures.map((f) => f.mode))).toEqual(new Set(["dark"]));
  });

  it("lets a more specific selector win over a later one", () => {
    const css = ':root[data-theme="dark"] { --luz-text-primary: #fff; }\n[data-theme="dark"] { --luz-text-primary: #555; }';
    expect(json({ "my.css": css }).ok).toBe(true);
  });

  it("reads prefers-color-scheme as the dark and light modes", () => {
    const css = "@media (prefers-color-scheme: dark) { :root { --luz-text-primary: #555; } }";
    expect(new Set(json({ "my.css": css }).failures.map((f) => f.mode))).toEqual(new Set(["dark"]));
  });

  it("checks a custom theme and its three modes, from the light values", () => {
    const css = '[data-theme="brand"] { --luz-surface-page: #fffff0; --luz-brand-primary: #6fa8ff; }';
    const report = json({ "my.css": css });
    expect(report.modes).toEqual(["light", "dark", "high-contrast", "brand", "brand/light", "brand/dark", "brand/high-contrast"]);
    expect(report.failures.some((f) => f.mode === "brand" && f.foreground === "--luz-brand-primary")).toBe(true);
  });

  it("resolves var() chains and their fallbacks", () => {
    const css = ":root { --my-grey: #999; --luz-text-secondary: var(--my-grey); }";
    expect(json({ "my.css": css }).ok).toBe(false);
  });

  it("reads your own properties too: a brand colour kept under another name is followed", () => {
    expect(json({ "my.css": ":root { --my-grey: #404040; }\n[data-theme=\"brand\"] { --luz-text-secondary: var(--my-grey); }" })).toMatchObject({ ok: true, unreadable: [], ignored: [] });
    expect(json({ "my.css": ".card { --my-pad: 1rem; color-scheme: dark; }" }).ignored).toEqual([]);
  });

  it("takes the side of light-dark() of the color-scheme the file sets, which is light when it sets none", () => {
    const text = "--luz-text-primary: light-dark(#000, #fff);";
    const failing = (css) => [...new Set(json({ "my.css": css }).failures.map((f) => f.mode))];
    expect(failing(`[data-theme="b"] { color-scheme: dark; --luz-surface-page: #fff; ${text} }`)).toContain("b/light");
    const both = `[data-theme="b"] { color-scheme: var(--luz-scheme, light); --luz-surface-page: light-dark(#fff, #000); ${text} }`;
    expect(json({ "my.css": both }).failures.filter((f) => f.foreground === "--luz-text-primary" && f.background === "surface-page")).toEqual([]);
    expect(failing(`[data-theme="dark"] { ${text} }`)).toEqual(["dark"]);
  });

  it("reads :not() of a mode, alone and in :where()", () => {
    for (const selector of ['[data-theme="b"]:not([data-mode="dark"])', '[data-theme="b"]:where(:not([data-mode="dark"], :has([name="luz-theme-mode"][value="dark"]:checked)))']) {
      const report = json({ "my.css": `${selector} { --luz-text-primary: #ccc; }` });
      expect(report.ignored).toEqual([]);
      expect([...new Set(report.failures.map((f) => f.mode))]).toEqual(["b", "b/light", "b/high-contrast"]);
    }
  });

  it("names the token to change: the one a derived colour follows from, or LUZ's own that the theme left", () => {
    const derived = check({ "my.css": '[data-theme="b"] {\n  --luz-text-primary: #999;\n  --luz-input-border: color-mix(in oklab, var(--luz-text-primary) 50%, #fff);\n}' }).stdout;
    expect(derived).toMatch(/--luz-input-border on input-bg is 1\.\d:1, needs 3:1 \(ui\): change --luz-text-primary/);
    expect(derived).toContain("--luz-input-border: color-mix(in oklab, var(--luz-text-primary) 50%, #fff) is derived in my.css:3");
    // A theme that changed the surfaces and not the border of its fields
    const partial = check({ "my.css": '[data-theme="b"] { --luz-input-bg: #8d8d8d; }' }).stdout;
    expect(partial).toMatch(/--luz-input-border on input-bg is 1\.\d:1, needs 3:1 \(ui\): change --luz-input-border/);
    expect(partial).toContain("--luz-input-border: #8b7d6f is LUZ's own value: set it in your file too");
    // ... and one that changed the page and the text, and not the surface of a hovered row
    const dark = check({ "my.css": '[data-theme="b"] { --luz-surface-page: #12001a; --luz-text-primary: #f6dcff; }' }).stdout;
    expect(dark).toMatch(/--luz-text-primary on surface-hover is 1\.\d:1, needs 4\.5:1 \(text\): change --luz-surface-hover/);
  });

  it("says how many pairs fail", () => {
    expect(check({ "my.css": ":root { --luz-text-secondary: #999; }" }).stdout).toMatch(/✗ contrast: \d+ pairs fail \(\d+ of \d+ measurements\)/);
  });

  it("warns about a colour under a name LUZ does not know, with the closest one, and does not fail for it", () => {
    const css = ":root {\n  --luz-brand-fil: #2365a6;\n  --luz-nothing-like-it: #fff;\n  --luz-card-ratio: 2;\n  --mine: #fff;\n}";
    const report = json({ "my.css": css });
    expect(report.ok).toBe(true);
    expect(report.unknown).toEqual([{ token: "--luz-brand-fil", file: "my.css", line: 2, closest: "--luz-brand-fill" }, { token: "--luz-nothing-like-it", file: "my.css", line: 3, closest: null }]);
    expect(check({ "my.css": css }).stdout).toContain("! my.css:2 --luz-brand-fil is not one of LUZ's tokens: did you mean --luz-brand-fill?");
  });

  it("counts a colour it cannot read as a failure, and names the override", () => {
    const css = ":root { --luz-text-primary: color-mix(in srgb, red, blue); }";
    const result = check({ "my.css": css });
    expect(result.code).toBe(1);
    expect(result.stdout).toContain("was not measured");
    expect(result.stdout).toContain("--luz-text-primary: color-mix(in srgb, red, blue) is set in my.css:1");
    expect(json({ "my.css": css }).unreadable.length).toBeGreaterThan(0);
  });

  it("lists what it did not read, and leaves it out of the verdict", () => {
    const css = ".card { --luz-text-primary: #000; }\n@media (min-width: 40em) { :root { --luz-text-primary: #000; } }";
    const report = json({ "my.css": css });
    expect(report.ok).toBe(true);
    expect(report.ignored.map((i) => i.reason).join("\n")).toMatch(/only html, :root/);
    expect(report.ignored.map((i) => i.reason).join("\n")).toMatch(/min-width/);
  });

  it("ignores comments and keeps line numbers", () => {
    const css = "/* a\n   comment */\n:root {\n  /* --luz-text-primary: #fff; */\n  --luz-text-secondary: #aaa;\n}";
    const report = json({ "my.css": css });
    expect(report.failures[0].overrides[0]).toMatchObject({ token: "--luz-text-secondary", line: 5 });
  });

  it("exits 2 for a missing file, an unknown command or option, and no file", () => {
    expect(check({}, []).code).toBe(2);
    expect(run(["check-contrast", "nope.css"], { tokensPath, read: () => { throw new Error("cannot read nope.css: no such file"); } })).toMatchObject({ code: 2 });
    expect(run(["frobnicate"], { tokensPath, read: () => "" }).code).toBe(2);
    expect(run(["check-contrast", "x.css", "--wat"], { tokensPath, read: () => "" }).code).toBe(2);
    expect(run(["--help"], { tokensPath, read: () => "" }).code).toBe(0);
  });
});

describe("the pairs the docs pages print", () => {
  it("are all pairs the command checks, at least as strictly", () => {
    // A pair listed twice (as text and as a shape) is checked at its strictest
    const known = new Map();
    for (const p of expandPairs(PAIRS)) known.set(`${p.fg}|${p.bg}`, Math.max(p.min, known.get(`${p.fg}|${p.bg}`) ?? 0));
    const missing = [];
    for (const page of site.pages) {
      if (page.meta.area !== "components" && page.meta.group !== "patterns") continue;
      for (const [row] of page.body.matchAll(/<tr><td data-label="Part">[\s\S]*?<\/tr>/g)) {
        const cells = [...row.matchAll(/<td data-label="[^"]+"><div>([\s\S]*?)<\/div><\/td>/g)].map((m) => m[1]);
        if (cells.length < 6) continue;
        const tokens = [...cells[1].matchAll(/<code>--luz-([\w-]+)<\/code>/g)].map((m) => m[1]);
        const [fg, ...bg] = tokens;
        const min = Number(cells.at(-1).replace(":1", ""));
        const key = `${fg}|${bg.join(" > ")}`;
        // The command may hold a pair to more than the page needs (an icon
        // is 3:1 on the page, and the command keeps its text to 4.5:1)
        if (!(known.get(key) >= min)) missing.push(`${page.file}: ${key} needs ${min}:1`);
      }
    }
    expect([...new Set(missing)]).toEqual([]);
  });
});
