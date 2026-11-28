/**
 * LUZ Design System — Reminders before a release
 * Lists what only a person can check before a release is approved, as warnings that never block (VERSIONING.md,
 * "What blocks a release"; AGENTS.md section 8, a script before an agent):
 *
 * - the rows still open in dev/BROWSER-REVIEWS.md, and the CSS and JS of `packages/` and `apps/` changed since
 *   the date of the last closed row that no open row names (a change no Safari or Firefox review has seen);
 * - the translated docs pages not yet read (`reviewed: false`), per language;
 * - the screen readers a machine does not drive (Orca + Firefox by hand, VoiceOver + Safari, TalkBack + Chrome);
 * - the legal texts changed since the last release (licences, privacy, accessibility, humans.txt): run the
 *   `legal-auditor` agent on them.
 *
 * In GitHub Actions each reminder is a `::warning::` and the list goes to the step summary; elsewhere it prints
 * plain lines. It always exits 0. Needs the whole git history (`fetch-depth: 0`).
 *
 * Usage: node scripts/release-reminders.js      (Node 20 or later, no dependency)
 */

import { execFileSync } from "node:child_process";
import { appendFileSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SOURCE = /^(packages\/[^/]+\/src|apps)\/.+\.(css|js)$/;
const LEGAL = [/(^|\/)LICENSE[^/]*$/, /^apps\/docs\/(i18n\/[^/]+\/)?pages\/(privacy|accessibility)\.html$/, /^apps\/site\/humans\.txt$/, /^dev\/LICENSES\.md$/];

const section = (text, name) => {
  const start = text.search(new RegExp(`^## ${name}\\s*$`, "m"));
  return start === -1 ? "" : text.slice(start).split(/\n## /)[0];
};
const rows = (text) => text.split("\n").filter((l) => l.startsWith("|") && !/^\|\s*(-|Scope|Closed)/.test(l));

/**
 * The browser reviews: { since, open, unreviewed }.
 * @param {string} ledger the text of dev/BROWSER-REVIEWS.md
 * @param {(since: string) => string[]} changedSince the files changed since a date
 */
export function browserReminders(ledger, changedSince) {
  const open = rows(section(ledger, "Open"));
  const dates = rows(section(ledger, "Closed"))
    .map((l) => /^\|\s*(\d{4}-\d{2}-\d{2})/.exec(l)?.[1])
    .filter(Boolean)
    .sort();
  const since = dates.at(-1) ?? "";
  const named = open.join("\n");
  const unreviewed = (since ? changedSince(since) : []).filter((f) => SOURCE.test(f) && !named.includes(f));
  return { since, open: open.length, unreviewed };
}

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));

/** The translated docs pages nobody has read yet: { <language>: count }. */
export function translationReminders(root) {
  const base = join(root, "apps/docs/i18n");
  const counts = {};
  let langs = [];
  try {
    langs = readdirSync(base, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
  } catch {
    return counts;
  }
  for (const lang of langs) {
    let files = [];
    try {
      files = walk(join(base, lang, "pages")).filter((f) => f.endsWith(".html"));
    } catch {
      continue;
    }
    const unread = files.filter((f) => /^reviewed:\s*false\s*$/m.test(readFileSync(f, "utf-8").slice(0, 2000))).length;
    if (unread) counts[lang] = unread;
  }
  return counts;
}

/** The legal texts among the changed files. */
export const legalReminders = (changed) => changed.filter((f) => LEGAL.some((re) => re.test(f)));

/**
 * The last commit at a version of core other than the current one: the base of "since the last release".
 * @param {{ current: string, git: (args: string[]) => string }} options
 */
export function previousRelease({ current, git }) {
  const commits = git(["log", "--format=%H", "-G", '"version"', "--", "packages/core/package.json"]).split("\n").filter(Boolean);
  for (const commit of commits) {
    const { version } = JSON.parse(git(["show", `${commit}:packages/core/package.json`]));
    if (version !== current) return commit;
  }
  return undefined;
}

/** Every reminder of the repository at `root`: { browser, translations, legal }. */
export function reminders({ root = resolve(dirname(fileURLToPath(import.meta.url)), "..") } = {}) {
  const git = (args) => execFileSync("git", args, { cwd: root, encoding: "utf-8", maxBuffer: 64 * 1024 * 1024 });
  const files = (args) => [...new Set(git(args).split("\n").filter(Boolean))];
  const ledger = readFileSync(join(root, "dev/BROWSER-REVIEWS.md"), "utf-8");
  const browser = browserReminders(ledger, (since) => files(["log", `--since=${since}`, "--format=", "--name-only"]));
  const { version } = JSON.parse(readFileSync(join(root, "packages/core/package.json"), "utf-8"));
  const base = previousRelease({ current: version, git });
  const legal = legalReminders(base ? files(["diff", "--name-only", base, "HEAD"]) : []);
  return { browser, translations: translationReminders(root), legal, base };
}

/** Prints the reminders: `::warning::` lines and the step summary in GitHub Actions, plain lines elsewhere. */
export function report(found, { env = process.env, log = console.log } = {}) {
  const items = [];
  const { browser, translations, legal } = found;
  if (browser.open) items.push(["Browser review", `${browser.open} row(s) open in dev/BROWSER-REVIEWS.md`]);
  if (browser.unreviewed.length)
    items.push([
      "Browser review",
      `${browser.unreviewed.length} CSS or JS file(s) changed since the last closed review (${browser.since}) and named by no open row: ${browser.unreviewed.join(", ")}`,
    ]);
  const langs = Object.entries(translations);
  if (langs.length)
    items.push(["Translations", `docs pages not yet read by a person: ${langs.map(([l, n]) => `${l} ${n}`).join(", ")}`]);
  items.push([
    "Screen readers",
    "by hand: Orca + Firefox, and VoiceOver + Safari and TalkBack + Chrome on a device when one is at hand; the accessibility statement names only what was tested",
  ]);
  if (legal.length) items.push(["Legal review", `legal texts changed since the last release, run legal-auditor: ${legal.join(", ")}`]);

  const ci = env.GITHUB_ACTIONS === "true";
  log("Reminders before the release (they never block it):");
  for (const [title, text] of items) log(ci ? `::warning title=${title}::${text}` : `- ${title}: ${text}`);
  if (ci && env.GITHUB_STEP_SUMMARY) {
    const md = ["## Reminders before the release", "", "What only a person can check. None of it blocks the release.", "", ...items.map(([t, x]) => `- **${t}**: ${x}`), ""];
    appendFileSync(env.GITHUB_STEP_SUMMARY, md.join("\n"));
  }
  return items;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    report(reminders());
  } catch (error) {
    // A reminder never blocks a release, not even a broken one
    console.log(`::warning title=Reminders::could not list the reminders: ${error.message}`);
  }
}
