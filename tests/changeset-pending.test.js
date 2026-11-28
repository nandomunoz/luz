/**
 * `scripts/changeset-pending.js` says whether a `.changeset/` folder holds a changeset waiting to be released.
 * Changesets CLI v3 makes `changeset version` exit 1 when there is none, so `smoke:consumer` asks first and,
 * with none, packs the manifests as they are (they are the release already).
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { pendingChangesets } from "../scripts/changeset-pending.js";

const dirs = [];
afterEach(() => {
  while (dirs.length) rmSync(dirs.pop(), { recursive: true, force: true });
});
const folder = (files) => {
  const root = mkdtempSync(join(tmpdir(), "luz-pending-"));
  dirs.push(root);
  mkdirSync(join(root, ".changeset"));
  for (const [name, text] of Object.entries(files)) writeFileSync(join(root, ".changeset", name), text);
  return root;
};

describe("pendingChangesets", () => {
  it("lists the changesets, not the README or the config", () => {
    const root = folder({ "README.md": "# Changesets", "config.json": "{}", "quiet-menu.md": "---\n\"@luz-ds/core\": patch\n---\n\nFix." });
    expect(pendingChangesets(root)).toEqual(["quiet-menu.md"]);
  });

  it("is empty when only the README and the config are there", () => {
    expect(pendingChangesets(folder({ "README.md": "x", "config.json": "{}" }))).toEqual([]);
  });

  it("is what smoke:consumer asks before it runs changeset version", () => {
    const smoke = readFileSync(new URL("../scripts/smoke-consumer.js", import.meta.url), "utf-8");
    expect(smoke).toMatch(/import \{ pendingChangesets \} from "\.\/changeset-pending\.js"/);
    expect(smoke).toMatch(/pendingChangesets\(root\)\.length/);
  });
});
