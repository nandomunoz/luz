/**
 * The home page's names and navigation (analysis 2026-12-07: #262, #263, #264).
 *
 *  - #263: the drawer's "On this page" has one link for each h2 section of the page, in the order of the page, and the
 *    link to #ai is named after its section, not "What is inside".
 *  - #262: a `pre[role=region]` has a name of its own (axe landmark-unique), and the manifesto's language switch is inside
 *    a landmark (axe region).
 *  - #264: the skill has one name in the three languages ("the /luz skill"), the title says "assistant", not "model", and
 *    the stat that counts the targets of `init` counts compatible assistants.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { repo } from "./helpers/page-facts.js";

const read = (path) => readFileSync(`${repo}/${path}`, "utf-8");
const template = read("apps/landing/index.html");
const catalog = (code) => JSON.parse(read(`apps/landing/i18n/${code}.json`));
const LANGS = ["en", "es", "ar"];

describe("the drawer's 'On this page' list (#263)", () => {
  const nav = template.slice(template.indexOf('id="page-nav"'), template.indexOf("luz:include site-links"));
  const links = [...nav.matchAll(/<a class="luz-sidebar__link" href="#([\w-]+)">\{\{t:([\w.-]+)\}\}<\/a>/g)].map((m) => ({ id: m[1], key: m[2] }));
  const main = template.slice(template.indexOf("<main"), template.indexOf("</main>"));
  const sections = [...main.matchAll(/<section [^>]*\bid="([\w-]+)"[^>]*aria-labelledby="([\w-]+)"/g)]
    .filter((m) => new RegExp(`<h2[^>]*id="${m[2]}"`).test(main))
    .map((m) => m[1]);

  it("has one link for each h2 section of the page, in the order of the page", () => {
    expect(sections).toEqual(["who", "ai", "tokens", "core", "catalog", "faq", "users"]);
    expect(links.map((l) => l.id)).toEqual(sections);
  });

  it("names the link to #ai after its section, never 'What is inside'", () => {
    expect(links.find((l) => l.id === "ai").key).not.toBe("inside.eyebrow");
    for (const code of LANGS) {
      const c = catalog(code);
      for (const { key } of links) expect(c[key], `${code}: ${key}`).toBeTruthy();
      expect(c[links.find((l) => l.id === "ai").key], code).toMatch(/\/luz/);
    }
  });
});

describe("a region has a name of its own (#262)", () => {
  it("gives every pre[role=region] of the home a different name once the English catalog is applied", () => {
    const en = catalog("en");
    const names = [...template.matchAll(/<pre\b[^>]*role="region"[^>]*aria-label="([^"]*)"/g)].map((m) =>
      m[1].replace(/\{\{t:([\w.-]+)\}\}/g, (_, key) => en[key] ?? `MISSING ${key}`),
    );
    expect(names.length).toBeGreaterThan(6);
    expect(names.filter((n, i) => names.indexOf(n) !== i), "names used twice").toEqual([]);
  });

  it("puts the language switch of the manifesto in a landmark", () => {
    const page = read("apps/site/manifesto/index.html");
    const fieldset = page.indexOf('<fieldset class="langs"');
    expect(fieldset).toBeGreaterThan(-1);
    const before = page.slice(0, fieldset);
    const insideHeader = before.lastIndexOf("<header") > before.lastIndexOf("</header>");
    const insideMain = before.lastIndexOf("<main") > before.lastIndexOf("</main>");
    const insideNav = before.lastIndexOf("<nav") > before.lastIndexOf("</nav>");
    expect(insideHeader || insideMain || insideNav).toBe(true);
  });
});

describe("the skill has one name (#264)", () => {
  const OLD = /AI Skill|LUZ skill|skill de LUZ|Skill de IA|مهارة LUZ|مهارة الذكاء الاصطناعي في LUZ/;
  const KEYS = ["inside.l4.eyebrow", "inside.l4.title", "inside.l4.panel", "inside.l4.install.title", "inside.l4.tabs"];

  for (const code of LANGS) {
    it(`${code}: the five texts of the section call it /luz and none keeps an older name`, () => {
      const c = catalog(code);
      for (const key of KEYS) expect(c[key], `${code}: ${key}`).not.toMatch(OLD);
      for (const key of KEYS.filter((k) => k !== "inside.l4.title")) expect(c[key], `${code}: ${key}`).toContain("/luz");
    });

    it(`${code}: the title says assistant, not model`, () => {
      expect(catalog(code)["inside.l4.title"]).not.toMatch(/\bmodel\b|modelo|نموذج/i);
    });
  }

  it("counts compatible assistants, not ways to install it", () => {
    expect(catalog("en")["level.ai.stat.targets"]).toMatch(/assistants/);
    expect(catalog("es")["level.ai.stat.targets"]).toMatch(/asistentes/);
    expect(catalog("ar")["level.ai.stat.targets"]).toMatch(/مساعد/);
  });
});
