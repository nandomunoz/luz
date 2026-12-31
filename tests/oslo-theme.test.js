/**
 * The opt-in theme oslo (packages/tokens/src/themes/oslo.css, built to dist/themes/oslo.css and oslo.min.css, exported as
 * @luz-ds/tokens/themes/oslo.css): one file, two tones (azul, the default, and granate), three modes (light, dark and high
 * contrast). What it must be, from outside:
 *
 *   - a file of its own in the layer luz.themes, with custom properties and nothing else, that no other stylesheet holds;
 *   - azul when the page names no tone; granate layers over it and sets only the tokens of its tone;
 *   - the two blocks of a tone (light and dark) set the same tokens, so one never leaks into the other, and every block
 *     also answers to the checked radio of <luz-theme-mode> (no JavaScript);
 *   - every colour token of the semantic layer is set by the theme itself in each of the six tone-and-mode pages, and each
 *     of the six keeps every pair LUZ promises (the 7:1 syntax colours of high contrast included).
 *
 * The page in a browser is tests/oslo-theme.spec.js and tests/oslo-theme-nojs.spec.js; the docs, tests/docs-themes.test.js.
 */
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { HIGH_CONTRAST_PAIRS, createResolver, measure, pairsFor } from "../packages/tokens/lib/contrast.js";
import { LAYER_ORDER } from "../scripts/luz-layers.js";
import { MODES, colorTokens, themeContrast, themeDeclared, themeScope, themeTones, themeValues } from "./helpers/design-tokens.js";

const repo = fileURLToPath(new URL("../", import.meta.url));
const read = (path) => readFileSync(join(repo, path), "utf-8");
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const squash = (text) => text.replace(/\s+/g, "");

const TONES = ["azul", "granate"];
const SOURCE = "packages/tokens/src/themes/oslo.css";
const DIST = "packages/tokens/dist/themes/oslo.css";
const DIST_MIN = "packages/tokens/dist/themes/oslo.min.css";
const sizeOf = (path) => (existsSync(join(repo, path)) ? readFileSync(join(repo, path)).length : Number.POSITIVE_INFINITY);

/** The selectors of a rule, split at the commas that are not inside parentheses or brackets, with no white space. */
const selectorsOf = (selector) => selector.split(/,(?![^([]*[)\]])/).map(squash).filter(Boolean);

/** The rules of the source: their selectors and the custom properties they set. */
const blocks = (css) => [...strip(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ selectors: selectorsOf(selector), names: [...body.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]) }));

// A source that is not there yet gives no rule, so the tests below fail on what they expect and not on a missing file
const rules = existsSync(join(repo, SOURCE)) ? blocks(read(SOURCE)) : [];
const radio = (tone, mode) => ':is(:root[data-theme="oslo"]' + (tone === "granate" ? '[data-tone="granate"]' : "") + ':not([data-mode]):has(input[name="luz-theme-mode"][value="' + mode + '"]:checked))';
const withSelector = (selector) => rules.filter((r) => r.selectors.includes(squash(selector)));
const FONTS = ["--luz-font-body", "--luz-font-heading"];

describe("the file the build writes", () => {
  it("is themes/oslo.css and themes/oslo.min.css in the dist of tokens", () => {
    expect(existsSync(join(repo, DIST)), DIST).toBe(true);
    expect(existsSync(join(repo, DIST_MIN)), DIST_MIN).toBe(true);
    expect(sizeOf(DIST_MIN)).toBeLessThan(sizeOf(DIST));
  });

  for (const file of [DIST, DIST_MIN]) {
    it(file + ": the order statement first, then one @layer luz.themes block, and nothing else at the top", () => {
      expect(existsSync(join(repo, file)), file).toBe(true);
      const css = squash(strip(read(file)));
      expect(css.startsWith(squash(LAYER_ORDER)), "the layer order statement first").toBe(true);
      const rest = css.slice(squash(LAYER_ORDER).length);
      expect(rest.startsWith("@layer luz.themes{".replace(/\s+/g, "")), "a block in luz.themes").toBe(true);
      expect(rest.match(/@layer/g), "one block of the layer").toHaveLength(1);
      expect(rest.endsWith("}")).toBe(true);
    });

    it(file + ": every declaration is a custom property, and it names the two tones", () => {
      expect(existsSync(join(repo, file)), file).toBe(true);
      const css = strip(read(file));
      const declarations = [...css.matchAll(/[^{}]*\{([^{}]*)\}/g)].flatMap((m) => m[1].split(";")).map((d) => d.trim()).filter(Boolean);
      expect(declarations.length).toBeGreaterThan(100);
      expect(declarations.filter((d) => !/^--[\w-]+\s*:/.test(d)), "a declaration that is not a custom property").toEqual([]);
      // The minified file drops the quotes of an attribute value
      expect(css).toMatch(/data-theme="?oslo/);
      expect(css).toMatch(/data-tone="?granate/);
      expect(css).not.toMatch(/@font-face|@import|url\(/);
    });
  }

  it("is in no other stylesheet: not in luz-tokens.css, tokens.css, luz.css or luz.conditional.css, in either form", () => {
    expect(existsSync(join(repo, DIST)), DIST).toBe(true);
    for (const file of ["tokens/dist/luz-tokens.css", "tokens/dist/luz-tokens.min.css", "tokens/dist/tokens.css", "tokens/dist/tokens.min.css", "core/dist/luz.css", "core/dist/luz.min.css", "core/dist/luz.conditional.css", "core/dist/luz.conditional.min.css"]) {
      const css = read("packages/" + file);
      expect(css, file).not.toMatch(/data-theme=["']?oslo/);
      expect(css, file).not.toMatch(/data-tone/);
    }
  });

  it("is the source in the layer: every property of the source reaches the file, with its value", () => {
    expect(existsSync(join(repo, DIST)), DIST).toBe(true);
    const built = squash(strip(read(DIST)));
    for (const [, name, value] of strip(read(SOURCE)).matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) expect(built, name).toContain(name + ":" + squash(value));
  });

  it("is listed among the files the tarball ships, as the source and the minified file", () => {
    const listed = read("packages/tokens/pack-files.txt").split("\n");
    expect(listed).toContain("dist/themes/oslo.css");
    expect(listed).toContain("dist/themes/oslo.min.css");
  });

  it("is an export of @luz-ds/tokens, as ./themes/*.css", () => {
    expect(JSON.parse(read("packages/tokens/package.json")).exports["./themes/*.css"].default).toBe("./dist/themes/*.css");
  });
});

describe("what the theme overrides", () => {
  it("is semantic tokens only: no primitive of the palette is set, and no scale, radius or motion token", () => {
    expect(rules.length).toBeGreaterThan(0);
    const primitives = new Set();
    const tokens = JSON.parse(read("packages/tokens/tokens.json"));
    for (const [family, steps] of Object.entries(tokens.color)) for (const step of Object.keys(steps)) primitives.add("--luz-" + family + "-" + step);
    const names = rules.flatMap((r) => r.names);
    expect(names.filter((n) => primitives.has(n))).toEqual([]);
    expect(names.filter((n) => /^--luz-(space|radius|text-(xs|sm|md|lg|xl|[2-9]xl|base)|duration|ease|mq|z)-/.test(n))).toEqual([]);
  });

  it("sets the type of the page and the shadows too, in the first block: one rounded face and tinted shadows", () => {
    const light = withSelector('[data-theme="oslo"]')[0];
    expect(light, 'a block for [data-theme="oslo"]').toBeTruthy();
    for (const name of [...FONTS, "--luz-shadow-sm", "--luz-shadow-md", "--luz-shadow-lg"]) expect(light.names, name).toContain(name);
  });
});

describe("the tones", () => {
  it("are azul, the default, and granate, in that order", () => {
    expect(themeTones("oslo")).toEqual(TONES);
  });

  it("has no block for azul that asks for it: azul is the page with no data-tone, and a block for granate says so in every selector it has", () => {
    expect(rules.flatMap((r) => r.selectors).filter((s) => s.includes('data-tone="azul"'))).toEqual([]);
    for (const rule of rules) {
      const tones = rule.selectors.map((s) => (s.includes('data-tone="granate"') ? "granate" : "azul"));
      expect(new Set(tones).size, rule.selectors.join(" | ")).toBe(1);
    }
    expect(rules.some((r) => r.selectors.some((s) => s.includes('data-tone="granate"')))).toBe(true);
  });

  it("makes granate override only the tokens of its tone: the type, the status colours, the code and the extended colours are azul's and are not named by a block of granate", () => {
    const granate = rules.filter((r) => r.selectors.every((s) => s.includes('data-tone="granate"')));
    expect(granate.length).toBeGreaterThanOrEqual(3);
    const azul = new Set(rules.filter((r) => !granate.includes(r)).flatMap((r) => r.names));
    for (const name of granate.flatMap((r) => r.names)) expect(azul.has(name), name + " is a token azul sets too").toBe(true);
    const named = granate.flatMap((r) => r.names);
    expect(named.filter((n) => FONTS.includes(n) || /^--luz-(color-(success|danger|warning|teal|purple|code)|code-)/.test(n))).toEqual([]);
    // ...and it does set the colour of its tone
    for (const name of ["--luz-brand-primary", "--luz-brand-fill", "--luz-sidebar-bg", "--luz-surface-page"]) expect(named, name).toContain(name);
  });

  it("gives granate another action colour, in the three modes, and keeps what is not its own", () => {
    for (const mode of MODES) {
      const azul = themeScope("oslo", null, mode);
      const granate = themeScope("oslo", "granate", mode);
      expect(granate["--luz-brand-fill"], mode).not.toBe(azul["--luz-brand-fill"]);
      expect(granate["--luz-brand-primary"], mode).not.toBe(azul["--luz-brand-primary"]);
      for (const name of ["--luz-color-success", "--luz-color-danger", "--luz-color-warning", "--luz-color-teal", "--luz-color-purple", "--luz-code-string"]) expect(granate[name], mode + " " + name).toBe(azul[name]);
    }
    // High contrast is black on white in both tones: only the action colour keeps the tone
    const azul = themeScope("oslo", null, "high-contrast");
    const granate = themeScope("oslo", "granate", "high-contrast");
    for (const name of ["--luz-surface-page", "--luz-surface", "--luz-text-primary", "--luz-text-secondary", "--luz-divider", "--luz-outline", "--luz-input-border"]) expect(granate[name], name).toBe(azul[name]);
  });

  it("names the tone of a page by data-tone and the absence of it is azul: the page with data-tone azul is the page with none", () => {
    for (const mode of MODES) expect(themeScope("oslo", "azul", mode)).toEqual(themeScope("oslo", null, mode));
  });
});

describe("the two blocks of a tone, light and dark, set the same tokens (no token leaks from one block into the other)", () => {
  const SELECTORS = {
    azul: { light: '[data-theme="oslo"][data-mode="light"]', dark: '[data-theme="oslo"][data-mode="dark"]' },
    granate: { light: '[data-theme="oslo"][data-tone="granate"][data-mode="light"]', dark: '[data-theme="oslo"][data-tone="granate"][data-mode="dark"]' },
  };
  const names = (tone, mode) => withSelector(SELECTORS[tone][mode]).flatMap((r) => r.names);

  for (const tone of TONES) {
    it(tone + ": the light block and the dark block name the same custom properties (the type is the theme's, set once in the first block)", () => {
      const light = names(tone, "light").filter((n) => !FONTS.includes(n)).sort();
      expect(light.length, tone + " light").toBeGreaterThan(30);
      expect(names(tone, "dark").filter((n) => !FONTS.includes(n)).sort()).toEqual(light);
    });

    it(tone + ": the dark block sets nothing that its light block leaves out, so it cannot lean on it", () => {
      const light = new Set(names(tone, "light"));
      expect(names(tone, "dark").filter((n) => !light.has(n) && !FONTS.includes(n))).toEqual([]);
    });
  }
});

describe("without JavaScript the checked radio of <luz-theme-mode> picks the block", () => {
  for (const tone of TONES) {
    for (const mode of MODES) {
      it(tone + ", " + mode + ": the block of data-mode carries the selector of the radio, with the tone where there is one", () => {
        const selector = radio(tone, mode);
        const carrying = withSelector(selector);
        expect(carrying, selector).toHaveLength(1);
        // The same rule answers to data-mode: one block, two ways to ask for it
        const attribute = tone === "granate" ? '[data-theme="oslo"][data-tone="granate"][data-mode="' + mode + '"]' : '[data-theme="oslo"][data-mode="' + mode + '"]';
        expect(carrying[0].selectors, selector).toContain(attribute);
        // The radio only counts while the page has no data-mode (the script's word is final)
        expect(selector).toContain(":not([data-mode])");
        expect(carrying[0].names.length).toBeGreaterThan(5);
      });
    }
  }

  it("high contrast is one block for both tones, and a small one for the action colour of granate", () => {
    const both = withSelector(radio("azul", "high-contrast"))[0];
    const own = withSelector(radio("granate", "high-contrast"))[0];
    expect(both, "the block of both tones").toBeTruthy();
    expect(own, "the block of granate").toBeTruthy();
    expect(both.names.length).toBeGreaterThan(30);
    expect(own.names.length).toBeLessThan(15);
    expect(own.names).toContain("--luz-brand-fill");
    expect(own.names).toContain("--luz-brand-primary");
    expect(own.names.filter((n) => /surface|text-|sidebar|divider|outline|input/.test(n))).toEqual([]);
  });
});

describe("contrast: two tones by three modes", () => {
  const COLOURS = colorTokens().filter((name) => !name.startsWith("--luz-shadow-"));

  it("has colour tokens to hold the theme to", () => {
    expect(COLOURS.length).toBeGreaterThan(60);
  });

  for (const tone of TONES) {
    for (const mode of MODES) {
      describe(tone + " " + mode, () => {
        it("sets every colour token of the semantic layer itself, so the page takes none of Vejer's", () => {
          const own = themeDeclared("oslo", tone, mode);
          expect(COLOURS.filter((name) => !own.has(name))).toEqual([]);
        });

        it("keeps every pair LUZ promises: text 4.5:1, disabled text, focus ring and borders 3:1, the series of a chart apart", () => {
          const { results, unreadable } = measure(createResolver(themeValues("oslo", tone, mode)), pairsFor(mode));
          expect(unreadable).toEqual([]);
          expect(results.length).toBeGreaterThan(150);
          const failing = results.filter((r) => !r.ok && !r.advisory).map((r) => r.foreground + " on " + r.background + " is " + r.ratio.toFixed(2) + ":1, needs " + r.minimum + ":1");
          expect(failing).toEqual([]);
        });
      });
    }

    it(tone + " high contrast: the syntax colours keep 7:1 on the code block, as in LUZ's own high contrast", () => {
      const sevens = HIGH_CONTRAST_PAIRS.filter((p) => p.min === 7);
      expect(sevens.length).toBeGreaterThan(0);
      const { results } = measure(createResolver(themeValues("oslo", tone, "high-contrast")), sevens);
      expect(results.length).toBeGreaterThan(0);
      expect(results.filter((r) => r.ratio + 1e-9 < 7).map((r) => r.foreground + " on " + r.background + " " + r.ratio.toFixed(2))).toEqual([]);
    });
  }

  it("keeps the text of high contrast at the 7:1 of AAA on the page and the action: black on white, in both tones", () => {
    for (const tone of TONES) {
      expect(themeContrast("oslo", tone, "high-contrast", "text-primary", "surface-page"), tone).toBeGreaterThanOrEqual(7);
      expect(themeContrast("oslo", tone, "high-contrast", "text-primary", "surface"), tone).toBeGreaterThanOrEqual(7);
      expect(themeContrast("oslo", tone, "high-contrast", "text-on-fill", "brand-fill"), tone + " the action").toBeGreaterThanOrEqual(7);
    }
  });
});

/* ---- scripts/check-contrast.js on the theme ----------------------------------------------------- */

/**
 * scripts/check-contrast.js in a copy of the repository's layout: its own file, the tokens package linked file by file,
 * and the themes of the package as given (the real oslo.css, a changed one, or none), so the script under test is the
 * real one. Returns the output, the exit code and the number of themes it says it measured.
 */
function runCheckContrast(oslo) {
  const dir = mkdtempSync(join(tmpdir(), "luz-oslo-contrast-"));
  try {
    mkdirSync(join(dir, "scripts"));
    mkdirSync(join(dir, "tests/fixtures"), { recursive: true });
    mkdirSync(join(dir, "packages/tokens/src/themes"), { recursive: true });
    writeFileSync(join(dir, "package.json"), '{"type":"module"}');
    copyFileSync(join(repo, "scripts/check-contrast.js"), join(dir, "scripts/check-contrast.js"));
    copyFileSync(join(repo, "tests/fixtures/red-line-debt.json"), join(dir, "tests/fixtures/red-line-debt.json"));
    for (const entry of ["tokens.json", "lib"]) symlinkSync(join(repo, "packages/tokens", entry), join(dir, "packages/tokens", entry));
    symlinkSync(join(repo, "packages/tokens/src/semantic.css"), join(dir, "packages/tokens/src/semantic.css"));
    symlinkSync(join(repo, "packages/core"), join(dir, "packages/core"));
    if (oslo !== null) writeFileSync(join(dir, "packages/tokens/src/themes/oslo.css"), oslo);
    const done = spawnSync(process.execPath, ["scripts/check-contrast.js"], { cwd: dir, encoding: "utf-8" });
    const output = done.stdout + done.stderr;
    return { code: done.status, output, failures: output.split("\n").filter((l) => l.startsWith("✗")), themes: Number(output.match(/in (\d+) themes/)?.[1] ?? Number.NaN) };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe("scripts/check-contrast.js reads the theme the tokens package ships", () => {
  const real = existsSync(join(repo, SOURCE)) ? read(SOURCE) : "";

  it("passes with the real oslo.css", () => {
    const done = runCheckContrast(real);
    expect(done.failures).toEqual([]);
    expect(done.code, done.output).toBe(0);
  });

  it("measures eight themes more with oslo than without it: each of the two tones in its default mode and in the three modes", () => {
    const without = runCheckContrast(null);
    expect(without.code, without.output).toBe(0);
    const done = runCheckContrast(real);
    expect(done.themes - without.themes).toBe(8);
  });

  it("fails, and names the tone and the mode, when a text colour of high contrast falls under its pair", () => {
    const broken = real.replace(/(\[data-theme="oslo"\]\[data-mode="high-contrast"\][\s\S]*?--luz-text-secondary:\s*)[^;]+;/, "$1#8a8a8a;");
    expect(broken).not.toBe(real);
    const done = runCheckContrast(broken);
    expect(done.code, done.output).toBe(1);
    expect(done.failures.join("\n")).toMatch(/oslo(\/granate)?\/high-contrast: --luz-text-secondary/);
  });

  it("fails, and names granate and its mode, when only the action colour of granate in dark is too light for its text", () => {
    const broken = real.replace(/(\[data-theme="oslo"\]\[data-tone="granate"\]\[data-mode="dark"\][\s\S]*?--luz-brand-fill:\s*)[^;]+;/, "$1#ffd6de;");
    expect(broken).not.toBe(real);
    const done = runCheckContrast(broken);
    expect(done.code, done.output).toBe(1);
    expect(done.failures.join("\n")).toMatch(/oslo\/granate\/dark: --luz-text-on-fill on brand-fill/);
    expect(done.failures.join("\n")).not.toMatch(/oslo\/dark: /);
  });

  it("fails when a colour token is left unset in every block: the page would take Vejer's value for it, and the check says which token and where", () => {
    const broken = real.replace(/^\s*--luz-input-border:[^;]+;\n/gm, "");
    expect(broken).not.toBe(real);
    const done = runCheckContrast(broken);
    expect(done.code, done.output).toBe(1);
    const lines = done.failures.filter((l) => l.includes("--luz-input-border"));
    expect(lines.length, done.output).toBeGreaterThanOrEqual(6);
    for (const target of ["oslo/light", "oslo/dark", "oslo/high-contrast", "oslo/granate/light", "oslo/granate/dark", "oslo/granate/high-contrast"]) expect(lines.some((l) => l.includes(target + ": ")), target).toBe(true);
  });
});
