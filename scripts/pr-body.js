/**
 * LUZ Design System — Draft of a pull request's description
 * Writes from git what a description must say and an agent should not have to type (AGENTS.md section 8):
 * the commits of the branch (oldest first), the files it touches grouped by area, whether its first commit is
 * a red `test:` commit when it changes `packages/`, `apps/` or `scripts/` (PRINCIPLES.md SR-9), the changesets
 * it adds, and the reminders of what only a person checks, which never block. "Why" is left as a gap to fill.
 *
 * Usage: node scripts/pr-body.js [--base <ref>]      (default origin/main; Node 20 or later, no dependency)
 *   gh pr create --body-file <(node scripts/pr-body.js)
 */

import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const AREAS = [
  [/^packages\/(tokens|core|catalog|check|ai)\//, (m) => m[1]],
  [/^apps\/docs\//, () => "docs site"],
  [/^apps\//, () => "site"],
  [/^tests\//, () => "tests"],
  [/^\.github\//, () => "CI"],
  [/^scripts\//, () => "scripts"],
  [/^\.changeset\//, () => "changesets"],
  [/^\.claude\//, () => "agents"],
];

/** The part of the repository a file is in. */
export function areaOf(file) {
  for (const [re, name] of AREAS) {
    const m = re.exec(file);
    if (m) return name(m);
  }
  return "docs";
}

const NEEDS_RED = /^(packages|apps|scripts)\//;

/** The draft, in Markdown. */
export function draft({ commits, files }) {
  const title = commits.at(-1)?.subject ?? "";
  const byArea = new Map();
  for (const f of files) byArea.set(areaOf(f), [...(byArea.get(areaOf(f)) ?? []), f]);
  const changesets = files.filter((f) => /^\.changeset\/(?!README|config).+\.md$/.test(f));
  const needsRed = files.some((f) => NEEDS_RED.test(f));
  const first = commits[0];
  const red = !needsRed ? "not needed (no change to packages/, apps/ or scripts/)" : first?.subject.startsWith("test:") ? `yes (\`${first.hash}\`)` : "**missing**";
  const touchesPackages = files.some((f) => /^packages\/[^/]+\/src\//.test(f));
  const out = [
    `# ${title}`,
    "",
    "## Why",
    "",
    "<!-- TODO: the problem this solves, in one or two sentences -->",
    "",
    "## What",
    "",
    ...commits.map((c) => `- \`${c.hash}\` ${c.subject}`),
    "",
    "Files:",
    "",
    ...[...byArea].map(([area, list]) => `- **${area}**: ${list.map((f) => `\`${f}\``).join(", ")}`),
    "",
    "## Checks",
    "",
    `- Red commit first: ${red}`,
    `- Changesets: ${changesets.length ? changesets.map((f) => `\`${f}\``).join(", ") : touchesPackages ? "**none** (a change to a package needs one)" : "none"}`,
    "",
    "## Reminders (never block)",
    "",
    "- Screen reader by hand (Orca + Firefox, or `pnpm sr:local`), if the change touches what a reader says",
    "- Safari and Firefox: a row in dev/BROWSER-REVIEWS.md for CSS, HTML or JS they have not seen",
    "",
  ];
  return out.join("\n");
}

export function parseArgs(argv) {
  const options = { base: "origin/main" };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--base") options.base = argv[++i];
    else throw new Error(`pr-body: unknown argument ${argv[i]}`);
  }
  return options;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { base } = parseArgs(process.argv.slice(2));
  const git = (args) => execFileSync("git", args, { encoding: "utf-8" });
  const commits = git(["log", "--reverse", "--format=%h%x09%s", `${base}..HEAD`])
    .split("\n")
    .filter(Boolean)
    .map((l) => ({ hash: l.split("\t")[0], subject: l.split("\t").slice(1).join("\t") }));
  const files = git(["diff", "--name-only", `${base}...HEAD`]).split("\n").filter(Boolean);
  process.stdout.write(draft({ commits, files }));
}
