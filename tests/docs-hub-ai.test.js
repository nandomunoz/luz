/**
 * The home of the docs has an entry to Working with AI (analysis 2026-12-07, #266): AI is the main action of the home page,
 * so "Start here" has a card for it, in English and in the Spanish translation, after Get started.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { repo } from "./helpers/page-facts.js";

const read = (path) => readFileSync(`${repo}/${path}`, "utf-8");

describe("the docs hub: Start here", () => {
  for (const [lang, path, label] of [
    ["en", "apps/docs/pages/index.html", "Working with AI"],
    ["es", "apps/docs/i18n/es/pages/index.html", "Trabajar con IA"],
  ]) {
    it(`${lang}: has a card to /docs/ai/ named "${label}", right after Get started`, () => {
      const html = read(path);
      const cards = html.slice(html.indexOf('<ul class="docs-hub__cards">'), html.indexOf("</ul>", html.indexOf('<ul class="docs-hub__cards">')));
      const links = [...cards.matchAll(/<h3[^>]*><a href="([^"]+)">([^<]+)<\/a><\/h3>/g)].map((m) => ({ href: m[1], text: m[2] }));
      expect(links.map((l) => l.href)).toEqual(["/docs/get-started/", "/docs/ai/", "/docs/components/"]);
      expect(links[1].text).toBe(label);
    });
  }

  it("names the page by the title the AI page has", () => {
    expect(read("apps/docs/pages/ai/index.html")).toMatch(/^title: Working with AI$/m);
  });
});
