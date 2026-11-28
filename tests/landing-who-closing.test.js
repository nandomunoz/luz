/**
 * The closing line of "Who we are" on the home page ends at "That is why we built LUZ": the clause "and why
 * we wrote it down" is gone, in every language of the home (owner, 2026-11-28).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const catalog = (code) => JSON.parse(readFileSync(new URL(`../apps/landing/i18n/${code}.json`, import.meta.url), "utf-8"));

describe("who.closing", () => {
  it("ends at why we built LUZ, in English, Spanish and Arabic", () => {
    expect(catalog("en")["who.closing"]).toMatch(/That is why we built LUZ\.$/);
    expect(catalog("es")["who.closing"]).toMatch(/Por eso construimos LUZ\.$/);
    expect(catalog("ar")["who.closing"]).toMatch(/لهذا بنينا LUZ\.$/);
  });

  it("no longer says that we wrote it down, in any language", () => {
    expect(catalog("en")["who.closing"]).not.toMatch(/wrote it down/);
    expect(catalog("es")["who.closing"]).not.toMatch(/por escrito/);
    expect(catalog("ar")["who.closing"]).not.toMatch(/كتبناه/);
  });
});
