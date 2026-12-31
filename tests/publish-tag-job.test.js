/**
 * publish.yml: the job `tag` writes v<version> once npm has tokens, core and catalog (the tags stopped at v0.4.1, so
 * nobody could see the code of a release). It holds `contents: write`, so it checks out nothing, installs nothing and
 * runs no code of the repository.
 */
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const workflow = readFileSync(join(root, ".github/workflows/publish.yml"), "utf-8");
function job(id) {
  const lines = workflow.split("\n");
  const start = lines.findIndex((l) => l === `  ${id}:`);
  if (start < 0) return "";
  const end = lines.findIndex((l, i) => i > start && /^ {0,2}\S/.test(l));
  return lines.slice(start, end < 0 ? undefined : end).join("\n");
}
const tag = job("tag");

describe("publish.yml: the tag job", () => {
  it("runs after a publish that went well, only when the gate found a new version of the three packages", () => {
    expect(tag, "a job `tag`").not.toBe("");
    expect(tag).toMatch(/^ {4}needs: \[gate, publish\]$/m);
    expect(tag).toMatch(/^ {4}if: needs\.publish\.result == 'success' && needs\.gate\.outputs\.tag != ''$/m);
    expect(job("gate")).toMatch(/^ {6}tag: \$\{\{ steps\.registry\.outputs\.tag \}\}$/m);
  });

  it("has contents: write and nothing else, and a short timeout", () => {
    const block = /^ {4}permissions:\n((?: {6}.*\n?)+)/m.exec(tag)?.[1] ?? "";
    expect(block.trim()).toBe("contents: write");
    expect(tag).toMatch(/^ {4}timeout-minutes: [1-5]$/m);
  });

  it("checks out nothing, installs nothing and runs no code of the repository", () => {
    expect(tag).not.toMatch(/uses:|checkout|pnpm|npm |node |scripts\/|id-token|secrets\.|environment:|git push/);
  });

  it("takes the tag from the environment, never inside the script, and checks its form before it uses it", () => {
    const script = tag.slice(tag.indexOf("run: |"));
    expect(script).not.toContain("${{");
    expect(tag).toMatch(/^ {10}TAG: \$\{\{ needs\.gate\.outputs\.tag \}\}$/m);
    expect(script.indexOf("^v[0-9]+\\.[0-9]+\\.[0-9]+$")).toBeGreaterThan(-1);
    expect(script.indexOf("^v[0-9]+")).toBeLessThan(script.indexOf("gh api"));
  });

  it("leaves a tag that exists as it is, and writes a new one on the released commit", () => {
    expect(tag).toMatch(/git\/ref\/tags\/\$TAG"[\s\S]*exit 0[\s\S]*git\/refs" -f ref="refs\/tags\/\$TAG" -f sha="\$GITHUB_SHA"/);
    expect(tag).not.toMatch(/--force|force=|PATCH|DELETE/);
  });
});
