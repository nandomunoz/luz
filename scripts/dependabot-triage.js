/**
 * LUZ Design System — Triage of a Dependabot pull request
 * Says what each update of a Dependabot pull request is, with no agent reading it (AGENTS.md section 8): a
 * patch, a minor or a major (a minor of a 0.x version is a major), and whether it must move together with
 * another update (PAIRS). A major or a pair is a `::warning::` that asks a person to read the release notes;
 * every update is a row of the table in the step summary. It always exits 0: the verdict is the CI of the
 * pull request, and the merge is a person's.
 *
 * Reads the title and body from PR_TITLE and PR_BODY (the workflow passes them as environment, never inside
 * a shell line).
 *
 * Usage: PR_TITLE=… PR_BODY=… node scripts/dependabot-triage.js      (Node 20 or later, no dependency)
 */

import { appendFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** Updates that must move together: a major of one needs the other. */
export const PAIRS = {
  "changesets/action": "v2 needs @changesets/cli v3: merge it with the @changesets/cli major, and check publish.yml (job version)",
  "@changesets/cli": "v3 goes with changesets/action v2: merge them together, and check publish.yml (job version)",
};

/** The updates of a Dependabot pull request: [{ name, from, to }]. */
export function parseUpdates(title, body = "") {
  const rows = [...body.matchAll(/^\|\s*\[([^\]]+)\]\([^)]*\)\s*\|\s*`([^`]+)`\s*\|\s*`([^`]+)`\s*\|/gm)];
  if (rows.length) return rows.map(([, name, from, to]) => ({ name, from, to }));
  const one = /bump (\S+) from (\S+) to (\S+)/i.exec(title);
  return one ? [{ name: one[1], from: one[2], to: one[3] }] : [];
}

const parts = (v) => v.replace(/^v/, "").split(/[.+-]/).map(Number);

/** "major", "minor" or "patch"; a change of the first non-zero part is a major. */
export function bump(from, to) {
  const [a, b] = [parts(from), parts(to)];
  if (a[0] !== b[0]) return "major";
  if (a[0] === 0 && a[1] !== b[1]) return "major";
  if (a[1] !== b[1]) return "minor";
  return "patch";
}

/** Each update with its bump, whether it is a warning, and why. */
export const triage = (updates) =>
  updates.map((u) => {
    const kind = bump(u.from, u.to);
    const pair = kind === "major" ? PAIRS[u.name] : undefined;
    return { ...u, bump: kind, warn: kind === "major", note: pair ?? (kind === "major" ? "read the release notes for breaking changes" : "") };
  });

/** Prints the warnings and the table (step summary in GitHub Actions). Returns 0. */
export function report(rows, { env = process.env, log = console.log } = {}) {
  const ci = env.GITHUB_ACTIONS === "true";
  for (const r of rows.filter((x) => x.warn)) {
    const text = `${r.name} ${r.from} → ${r.to}: ${r.note}`;
    log(ci ? `::warning title=Major update::${text}` : `! ${text}`);
  }
  const table = ["| Package | From | To | Bump | Note |", "|---|---|---|---|---|", ...rows.map((r) => `| ${r.name} | ${r.from} | ${r.to} | ${r.bump} | ${r.note} |`)];
  log(table.join("\n"));
  if (ci && env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, ["## Dependabot triage", "", ...table, ""].join("\n"));
  if (!rows.length) log("No update found in the title or the body.");
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  report(triage(parseUpdates(process.env.PR_TITLE ?? "", process.env.PR_BODY ?? "")));
}
