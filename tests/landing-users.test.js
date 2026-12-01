/**
 * The sites "Built with LUZ" on the home page: the <luz-showcase> inside <luz-marquee> (apps/landing/index.html)
 * lists each site twice, the copy aria-hidden with its links out of the tab order; each link has a mark in the
 * page's sprite, a visible name and a title from the catalogs of the three languages (users.<site>).
 * MockData (https://nandomunoz.com/mockdata/, owner, 2026-12-01) is the tenth.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const repo = fileURLToPath(new URL("../", import.meta.url));
const html = readFileSync(`${repo}apps/landing/index.html`, "utf-8");
const CODES = ["en", "es", "ar"];
const catalog = (code) => JSON.parse(readFileSync(`${repo}apps/landing/i18n/${code}.json`, "utf-8"));

const showcases = [...html.matchAll(/<luz-showcase\b([^>]*)>([\s\S]*?)<\/luz-showcase>/g)];
const links = (body) => [...body.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)];
const MOCKDATA = "https://nandomunoz.com/mockdata/";

describe("the showcase of the home: MockData", () => {
  it("has the two lists, the second aria-hidden", () => {
    expect(showcases).toHaveLength(2);
    expect(showcases[0][1]).not.toContain("aria-hidden");
    expect(showcases[1][1]).toContain('aria-hidden="true"');
  });

  it("links MockData once in each list, with a mark, its name and a title key", () => {
    for (const [index, [, , body]] of showcases.entries()) {
      const found = links(body).filter(([, attrs]) => attrs.includes(`href="${MOCKDATA}"`));
      expect(found, `list ${index + 1}`).toHaveLength(1);
      const [, attrs, inner] = found[0];
      expect(attrs).toContain('title="{{t:users.mockdata}}"');
      expect(attrs).toMatch(/class="landing-users__link landing-users__link--\w+"/);
      expect(inner).toMatch(/<svg aria-hidden="true"><use href="#u\d+"\/><\/svg>/);
      expect(inner).toContain(">MockData</span>");
      expect(inner).toMatch(/<span lang="en" dir="ltr">/);
      expect(attrs.includes('tabindex="-1"'), `the copy has no tab stop, the first has`).toBe(index === 1);
    }
  });

  it("uses a mark that the sprite defines once, which no other site uses", () => {
    const id = /href="https:\/\/nandomunoz\.com\/mockdata\/"[^>]*><svg aria-hidden="true"><use href="#(u\d+)"/.exec(html)?.[1];
    expect(id).toBeTruthy();
    expect(html.match(new RegExp(`<symbol id="${id}"`, "g"))).toHaveLength(1);
    const users = [...html.matchAll(/landing-users__link[^>]*><svg aria-hidden="true"><use href="#(u\d+)"/g)].map((m) => m[1]);
    expect(users.filter((u) => u === id)).toHaveLength(2);
  });

  it("has its title in every catalog: the name and one line", () => {
    for (const code of CODES) {
      const title = catalog(code)["users.mockdata"];
      expect(title, code).toMatch(/^MockData: .{10,}/);
    }
  });
});

describe("the hero button 'Get started with AI'", () => {
  it("goes to the page of the skill of the language, /ai/ (luzds.com/ai/ in English)", () => {
    const button = /<a class="luz-btn luz-btn--primary luz-btn--lg landing-hero__ai" href="([^"]*)"/.exec(html);
    expect(button?.[1]).toBe("{{home}}ai/");
  });
});
