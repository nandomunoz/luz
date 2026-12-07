/**
 * Two things the home says that must be true (repo analysis 2026-12-07, ux-designer; issues #246 and #247).
 *
 * #246  a language that has docs of its own (a folder in apps/docs/i18n) does not say that the docs are in English, and a
 *       language that has none (Arabic) does: the button and the search of the home go to /<code>/docs/, whose pages are
 *       translated, or to the English ones.
 * #247  every command of the Install tab of the home (code#ai-commands) is a command that works when copied: it starts with
 *       npx @luz-ds/ai@latest (the bin luz-ai is not on a PATH) and the script runs it with exit 0 (a dry run when it writes).
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = join(root, "packages/ai/skills/luz/scripts/luz.mjs");
const tmp = [];
afterAll(() => tmp.forEach((d) => rmSync(d, { recursive: true, force: true })));

describe("the docs link of the home says what is at the other end", () => {
  const codes = readdirSync(join(root, "apps/landing/i18n")).filter((f) => f.endsWith(".json") && f !== "locales.json").map((f) => f.replace(".json", ""));
  const SAYS_ENGLISH = /ingl[eé]s|English|الإنجليزية/i;
  for (const code of codes.filter((c) => c !== "en")) {
    const catalog = JSON.parse(readFileSync(join(root, `apps/landing/i18n/${code}.json`), "utf-8"));
    const hasDocs = existsSync(join(root, `apps/docs/i18n/${code}`));
    for (const key of ["hero.docs", "search.title"]) {
      it(`${code} ${key}: ${hasDocs ? "does not say English, its docs are translated" : "says English, it has no docs of its own"}`, () => {
        expect(SAYS_ENGLISH.test(catalog[key]), catalog[key]).toBe(!hasDocs);
      });
    }
  }
});

describe("the commands of the Install tab of the home work when copied", () => {
  const html = readFileSync(join(root, "apps/landing/index.html"), "utf-8");
  const block = /<code id="ai-commands">([\s\S]*?)<\/code>/.exec(html)?.[1] ?? "";
  const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);

  it("has commands", () => {
    expect(lines.length).toBeGreaterThan(2);
  });
  for (const line of lines.filter((l) => !l.startsWith("npx @luz-ds/check"))) {
    it(`${line}: starts with npx @luz-ds/ai@latest and the script accepts it`, () => {
      expect(line.startsWith("npx @luz-ds/ai@latest ")).toBe(true);
      const args = line.slice("npx @luz-ds/ai@latest ".length).split(" ");
      if (["new", "add"].includes(args[0]) && !args.includes("--dry-run")) args.push("--dry-run");
      const cwd = mkdtempSync(join(tmpdir(), "luz-home-cmd-"));
      tmp.push(cwd);
      const r = spawnSync(process.execPath, [SCRIPT, ...args], { cwd, encoding: "utf-8" });
      expect(r.status, r.stderr + r.stdout).toBe(0);
    });
  }
  it("ends with the checker", () => {
    expect(lines.at(-1)).toBe("npx @luz-ds/check");
  });
});
