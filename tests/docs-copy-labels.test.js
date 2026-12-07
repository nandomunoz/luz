/**
 * The copy buttons of a translated docs page are in its language (analysis 2026-12-07, #258; WCAG 3.1.2, 2.5.3). The 382
 * buttons of the Spanish pages kept the visible word "Copy" and an English `aria-label="Copy the … markup"`: a Spanish screen
 * reader announced English. The generator writes both from the strings of the language, so no translation has to.
 */
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildSite, scanSite } from "../scripts/docs-site/site.js";
import { repo } from "./helpers/page-facts.js";

const site = scanSite(join(repo, "apps/docs"), repo);
let built;
const rendered = () => (built ??= buildSite(site, { languages: true, unchecked: ["/", "/es/", "/ar/"] }).rendered);
const buttonsOf = (html) => [...html.matchAll(/<button\b[^>]*\bluz-copy-btn\b[^>]*>[^<]*<\/button>/g)].map((m) => m[0]);
const es = JSON.parse(await import("node:fs").then((fs) => fs.readFileSync(join(repo, "apps/docs/i18n/es/strings.json"), "utf-8")));
const en = JSON.parse(await import("node:fs").then((fs) => fs.readFileSync(join(repo, "apps/docs/i18n/en/strings.json"), "utf-8")));

describe("the copy buttons of the Spanish docs", () => {
  it("has the string the generator writes, in both catalogs", () => {
    expect(en["snippets.copy-code"]).toBeTruthy();
    expect(es["snippets.copy-code"]).toMatch(/^Copiar/);
  });

  for (const route of ["/es/docs/components/button/", "/es/docs/ai/", "/es/docs/get-started/"]) {
    it(`${route}: no button says Copy, and none has an English aria-label`, () => {
      const html = rendered().get(route);
      expect(html, route).toBeTruthy();
      const buttons = buttonsOf(html);
      expect(buttons.length, `copy buttons on ${route}`).toBeGreaterThan(0);
      for (const button of buttons) {
        expect(button, "visible text").not.toMatch(/>Copy<\/button>/);
        expect(button, "aria-label").not.toMatch(/aria-label="Copy\b/);
        // 2.5.3: the accessible name holds the visible word
        const visible = />([^<]+)<\/button>/.exec(button)[1];
        const name = /aria-label="([^"]*)"/.exec(button)?.[1] ?? visible;
        expect(name.toLowerCase(), button).toContain(visible.toLowerCase());
      }
    }, 120000); // the first one builds the whole site, which takes longer than 5 s on a loaded runner
  }

  it("leaves the English pages as they are", () => {
    const html = rendered().get("/docs/components/button/");
    expect(buttonsOf(html).some((b) => />Copy<\/button>/.test(b) && /aria-label="Copy the /.test(b))).toBe(true);
  });
});
