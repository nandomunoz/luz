/**
 * The first round of /luz asks what step 5 and `site new` need (analysis 2026-12-07, #265): step 5 says the folder was
 * asked in the first round, and `site new` requires --name, so step 2 asks for the name of the site and the folder to write
 * it in (a folder that does not exist yet, R9).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { repo } from "./helpers/page-facts.js";

const skill = readFileSync(`${repo}/packages/ai/skills/luz/SKILL.md`, "utf-8");
const step = (n) => {
  const start = skill.indexOf(`\n${n}. **`);
  const end = skill.indexOf(`\n${n + 1}. **`, start);
  return skill.slice(start, end);
};

describe("SKILL.md: the first round", () => {
  it("asks for the name of the site", () => {
    expect(step(2)).toMatch(/the name of the site/i);
  });

  it("asks for the folder it is written in, one that does not exist yet", () => {
    expect(step(2)).toMatch(/folder[^\n]*(does not exist|new)/i);
  });

  it("does not leave step 5 pointing at a question step 2 never asks", () => {
    expect(step(5)).toMatch(/first round/);
    expect(step(2)).toMatch(/folder/i);
  });
});
