/**
 * The sheen of oslo: a soft gradient laid over two of its flat colours, the action fill and the dark bar, so a blue
 * is a blue drifting to a blue a hair away, and a granate to a plum. Two tokens of the theme hold it, --luz-sheen
 * (read by the primary button, with a class or bare) and --luz-sidebar-sheen (read by the sidebar of catalog); a
 * page with no theme names neither, and the fill stays flat. What it must be:
 *
 *   - a gradient in light and dark, in both tones, and none in high contrast (flat, as everything there);
 *   - a hue that only drifts and darkens: the text on the fill and on the bar keeps its contrast at every stop;
 *   - core lays the token under the colour (background: var(--luz-sheen,) var(--luz-brand-fill)), and hover and
 *     active change the colour only (background-color), so the sheen stays when the colour changes;
 *   - Vejer (semantic.css) does not name it.
 *
 * The page in a browser: tests/oslo-sheen.spec.js.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { MODES, resolveThemeColor, themeScope } from "./helpers/design-tokens.js";

const repo = fileURLToPath(new URL("../", import.meta.url));
const read = (path) => readFileSync(join(repo, path), "utf-8");
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const squash = (text) => text.replace(/\s+/g, "");

const TONES = [null, "granate"];
const nameOf = (tone) => tone ?? "azul";

/* ---- colour arithmetic of WCAG, for the stops of a gradient --------------- */
const hex = (value) => {
  const m = value.trim().match(/^#([\da-f]{3}|[\da-f]{6})$/i);
  if (!m) throw new Error("not a hex colour: " + value);
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
const rgba = (value) => {
  const m = value.match(/^rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)$/);
  if (!m) throw new Error("not an rgb() stop: " + value);
  return { rgb: [m[1], m[2], m[3]].map(Number), a: Number(m[4]) };
};
const blend = (top, under) => under.map((c, i) => top.a * top.rgb[i] + (1 - top.a) * c);
const lum = (rgb) => {
  const [r, g, b] = rgb.map((c) => c / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
/** The rgb() stops of a linear-gradient (transparent ones left out). */
const stops = (gradient) => [...gradient.matchAll(/rgb\([^)]*\)/g)].map((m) => rgba(m[0]));

describe("the theme sets the two sheen tokens", () => {
  for (const tone of TONES) {
    for (const mode of ["light", "dark"]) {
      it(nameOf(tone) + ", " + mode + ": --luz-sheen and --luz-sidebar-sheen are soft linear gradients with one coloured stop", () => {
        const scope = themeScope("oslo", tone, mode);
        for (const name of ["--luz-sheen", "--luz-sidebar-sheen"]) {
          expect(scope[name], name).toMatch(/^linear-gradient\(/);
          expect(scope[name], name).toContain("transparent");
          const coloured = stops(scope[name]);
          expect(coloured, name).toHaveLength(1);
          expect(coloured[0].a, name + ": soft, never a solid colour").toBeLessThanOrEqual(0.5);
        }
      });
    }
    it(nameOf(tone) + ", high contrast: both are none, so the fills stay flat", () => {
      const scope = themeScope("oslo", tone, "high-contrast");
      expect(scope["--luz-sheen"]).toBe("none");
      expect(scope["--luz-sidebar-sheen"]).toBe("none");
    });
  }

  it("granate has a sheen of its own, not azul's", () => {
    for (const mode of ["light", "dark"]) {
      expect(themeScope("oslo", "granate", mode)["--luz-sheen"], mode).not.toBe(themeScope("oslo", null, mode)["--luz-sheen"]);
      expect(themeScope("oslo", "granate", mode)["--luz-sidebar-sheen"], mode).not.toBe(themeScope("oslo", null, mode)["--luz-sidebar-sheen"]);
    }
  });
});

describe("the text keeps its contrast at every point of the gradient", () => {
  for (const tone of TONES) {
    for (const mode of ["light", "dark"]) {
      it(nameOf(tone) + ", " + mode + ": the text on the fill, and the text and the labels of the bar, stay at 4.5:1 or more", () => {
        const colour = (token) => hex(resolveThemeColor("oslo", tone, mode, token));
        const scope = themeScope("oslo", tone, mode);
        const onFill = colour("--luz-text-on-fill");
        for (const fill of ["--luz-brand-fill", "--luz-brand-fill-hover", "--luz-brand-fill-active"]) {
          for (const stop of stops(scope["--luz-sheen"])) expect(ratio(onFill, blend(stop, colour(fill))), fill).toBeGreaterThanOrEqual(4.5);
        }
        for (const text of ["--luz-sidebar-text", "--luz-sidebar-label"]) {
          for (const stop of stops(scope["--luz-sidebar-sheen"])) expect(ratio(colour(text), blend(stop, colour("--luz-sidebar-bg"))), text).toBeGreaterThanOrEqual(4.5);
        }
      });
    }
  }
});

describe("core and catalog read it, and only a theme sets it", () => {
  const core = squash(strip(read("packages/core/src/components/button.css")));
  const forms = squash(strip(read("packages/core/src/elements/forms.css")));
  const sidebar = squash(strip(read("packages/catalog/src/components/sidebar.css")));

  it("the primary button lays the sheen under its fill, and hover and active change the colour only", () => {
    expect(core).toContain(".luz-btn--primary{background:var(--luz-sheen,)var(--luz-brand-fill);");
    expect(core).toContain(".luz-btn--primary:hover{background-color:var(--luz-brand-fill-hover);");
    expect(core).toContain(".luz-btn--primary:active{background-color:var(--luz-brand-fill-active);");
  });

  it("the bare submit button does the same", () => {
    expect(forms).toContain("background:var(--luz-sheen,)var(--luz-brand-fill);");
    expect(forms).toContain("background-color:var(--luz-brand-fill-hover);");
    expect(forms).toContain("background-color:var(--luz-brand-fill-active);");
  });

  it("the sidebar of catalog lays --luz-sidebar-sheen under its colour", () => {
    expect(sidebar).toContain("background:var(--luz-sidebar-sheen,)var(--luz-sidebar-bg);");
  });

  it("Vejer names neither token: with no theme the fills are flat", () => {
    const semantic = read("packages/tokens/src/semantic.css");
    expect(semantic).not.toMatch(/--luz-(sidebar-)?sheen\s*:/);
    for (const mode of MODES) expect(themeScope("oslo", null, mode)).toHaveProperty("--luz-sheen");
  });
});
