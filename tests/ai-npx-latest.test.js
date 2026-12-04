/**
 * `npx @luz-ds/ai init --target claude --all` has to give anyone the current package (owner, 2026-12-04). npx keeps the copy it
 * fetched the first time and runs it again for a name with no version, so a person who tried luz-ai before got an old one: the
 * 12 pieces of 0.2 and not luz-money, and `money` was "not a command". `@latest` asks for the current one. Every command a text
 * tells a person or an assistant to run says it, wherever that text is: the README, the skill, its help, the docs and their
 * translation, the home and the issue template. A version that is written (`@0.3.1`) or `@latest` is fine; a bare name is not.
 */
import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const walk = (dir, keep) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? walk(p, keep) : keep(p) ? [p] : [];
});
const FILES = [
  ...walk(join(root, "packages/ai/skills/luz"), (p) => /\.(md|mjs|json|tpl)$/.test(p)),
  ...walk(join(root, "apps/docs/pages/ai"), (p) => p.endsWith(".html")),
  ...walk(join(root, "apps/docs/i18n"), (p) => p.endsWith(".html") && p.includes("/pages/ai/")),
  ...walk(join(root, "apps/landing"), (p) => p.endsWith(".html") || p.endsWith(".json")),
  ...walk(join(root, ".github/ISSUE_TEMPLATE"), () => true),
  join(root, "packages/ai/README.md"),
  join(root, "scripts/docs-site/ai-page.js"),
  join(root, "scripts/docs-site/cli-demo.js"),
];
const COMMANDS = "init|list|add|remove|new|agents|skills|doctor|lint|shot|agent|skill|money|facts|magic";
const BARE = new RegExp(`npx (?:--yes |-y )?@luz-ds/ai (?:${COMMANDS})\\b`, "g");

describe("npx @luz-ds/ai with no version", () => {
  it("is in no text that tells a person or an assistant to run it, and the files it looks in are not an empty list", () => {
    expect(FILES.length).toBeGreaterThan(40);
    const found = FILES.flatMap((f) => readFileSync(f, "utf-8").split("\n").flatMap((line, i) => [...line.matchAll(BARE)].map((m) => `${relative(root, f)}:${i + 1}: ${m[0]}`)));
    expect(found).toEqual([]);
  });

  it("is what the guard sees: a bare name, with --yes or not, and not a version or latest", () => {
    for (const bare of ["npx @luz-ds/ai init", "npx --yes @luz-ds/ai money scan", "npx -y @luz-ds/ai list"]) expect(bare.match(BARE), bare).not.toBeNull();
    for (const ok of ["npx @luz-ds/ai@latest init", "npx @luz-ds/ai@0.3.1 init --target claude", "npx --yes @luz-ds/ai@latest money scan", "npx @luz-ds/ai"]) expect(ok.match(BARE), ok).toBeNull();
  });

  it("is told to a person who has an old copy: the README says why @latest, once", () => {
    const readme = readFileSync(join(root, "packages/ai/README.md"), "utf-8");
    expect(readme).toMatch(/npx keeps the copy it fetched the first time/);
    expect(readme).toContain("npx @luz-ds/ai@latest init --target claude --all");
  });
});
