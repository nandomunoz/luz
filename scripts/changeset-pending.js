/**
 * LUZ Design System — Is a changeset pending?
 * The changesets waiting in `.changeset/` (every `.md` but the README). Changesets CLI v3 makes
 * `changeset version` exit 1 when there is none, so `smoke:consumer` asks this first.
 */
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

/** The file names of the pending changesets of the repository at `root`. */
export function pendingChangesets(root) {
  const dir = join(root, ".changeset");
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".md") && f !== "README.md")
    .sort();
}
