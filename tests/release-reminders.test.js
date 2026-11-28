/**
 * `scripts/release-reminders.js` lists, before a release is approved, what only a person can check, as warnings
 * that never block (VERSIONING.md, "What blocks a release"): the rows still open in dev/BROWSER-REVIEWS.md, the
 * CSS and JS changed since the last closed review that no open row names, the translations nobody has read, the
 * screen readers a machine does not drive, and the legal review when a legal text changed since the last release.
 * It runs in the Release workflow as its own job, after the gate, and the publish job does not wait for it.
 */
import { afterEach, describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  browserReminders,
  legalReminders,
  previousRelease,
  reminders,
  report,
  translationReminders,
} from "../scripts/release-reminders.js";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dirs = [];
afterEach(() => {
  while (dirs.length) rmSync(dirs.pop(), { recursive: true, force: true });
});
function tree(files) {
  const root = mkdtempSync(join(tmpdir(), "luz-reminders-"));
  dirs.push(root);
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}

const LEDGER = `# Ledger

## Open

| Scope | Files | What to look at | Browser |
|---|---|---|---|
| The tabs | \`packages/core/src/components/tabs.css\` | the scroll | Safari |

## Closed

| Closed | Scope | Result |
|---|---|---|
| 2026-11-28 | Something | Safari OK, Firefox OK |
| 2026-11-12 | Older | Safari OK, Firefox OK |
`;

describe("browserReminders", () => {
  it("counts the open rows and lists the CSS and JS changed since the last closed review that no open row names", () => {
    const changed = ["packages/core/src/components/tabs.css", "packages/catalog/src/components/marquee.css", "apps/landing/landing.js", "README.md", "tests/a.spec.js"];
    const out = browserReminders(LEDGER, () => changed);
    expect(out.since).toBe("2026-11-28");
    expect(out.open).toBe(1);
    expect(out.unreviewed).toEqual(["packages/catalog/src/components/marquee.css", "apps/landing/landing.js"]);
  });

  it("asks git for the files changed since the date of the last closed row", () => {
    const asked = [];
    browserReminders(LEDGER, (since) => (asked.push(since), []));
    expect(asked).toEqual(["2026-11-28"]);
  });
});

describe("translationReminders", () => {
  it("counts the translated docs pages not yet read, per language", () => {
    const root = tree({
      "apps/docs/i18n/es/pages/a.html": "<!-- luz:page\ntitle: A\nreviewed: false\n-->",
      "apps/docs/i18n/es/pages/b/c.html": "<!-- luz:page\ntitle: C\nreviewed: true\nreviewer: someone\n-->",
      "apps/docs/i18n/ar/pages/a.html": "<!-- luz:page\ntitle: A\nreviewed: false\n-->",
      "apps/docs/i18n/ar/strings.json": "{}",
    });
    expect(translationReminders(root)).toEqual({ ar: 1, es: 1 });
  });
});

describe("legalReminders", () => {
  it("names the legal texts changed since the last release", () => {
    const changed = ["apps/docs/pages/privacy.html", "packages/core/LICENSE", "apps/docs/pages/components/button.html", "apps/site/humans.txt"];
    expect(legalReminders(changed)).toEqual(["apps/docs/pages/privacy.html", "packages/core/LICENSE", "apps/site/humans.txt"]);
  });
});

describe("previousRelease", () => {
  it("is the last commit at a version other than the current one of core", () => {
    const versions = { c3: "0.5.0", c2: "0.5.0", c1: "0.4.1" };
    const git = (args) => {
      if (args[0] === "log") return "c3\nc2\nc1\n";
      if (args[0] === "show") return JSON.stringify({ version: versions[args[1].split(":")[0]] });
      throw new Error(args.join(" "));
    };
    expect(previousRelease({ current: "0.5.0", git })).toBe("c1");
  });

  it("is undefined when there is no earlier version", () => {
    const git = (args) => (args[0] === "log" ? "c1\n" : JSON.stringify({ version: "0.5.0" }));
    expect(previousRelease({ current: "0.5.0", git })).toBeUndefined();
  });
});

describe("report", () => {
  const found = {
    browser: { since: "2026-11-28", open: 1, unreviewed: ["apps/landing/landing.js"] },
    translations: { es: 3 },
    legal: ["apps/docs/pages/privacy.html"],
  };

  it("writes a warning per reminder in GitHub Actions and the list to the step summary", () => {
    const root = tree({});
    const summary = join(root, "summary.md");
    const lines = [];
    report(found, { env: { GITHUB_ACTIONS: "true", GITHUB_STEP_SUMMARY: summary }, log: (l) => lines.push(l) });
    const warnings = lines.filter((l) => l.startsWith("::warning"));
    expect(warnings.length).toBeGreaterThanOrEqual(5);
    expect(lines.join("\n")).toMatch(/screen reader/i);
    expect(lines.join("\n")).toContain("apps/landing/landing.js");
    expect(lines.join("\n")).toContain("privacy.html");
    expect(readFileSync(summary, "utf-8")).toMatch(/^## Reminders before the release/m);
  });

  it("prints plain lines outside GitHub Actions", () => {
    const lines = [];
    report(found, { env: {}, log: (l) => lines.push(l) });
    expect(lines.some((l) => l.startsWith("::"))).toBe(false);
    expect(lines.join("\n")).toMatch(/never block/i);
  });
});

describe("reminders on this repository", () => {
  it("runs on the real tree with git and returns every part", () => {
    const out = reminders({ root: repo });
    expect(out.browser.since).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(typeof out.browser.open).toBe("number");
    expect(out.translations).toBeTypeOf("object");
    expect(Array.isArray(out.legal)).toBe(true);
  });
});

describe("publish.yml runs the reminders", () => {
  const workflow = readFileSync(join(repo, ".github/workflows/publish.yml"), "utf-8");
  const lines = workflow.split("\n");
  const start = lines.indexOf("  reminders:");
  const end = lines.findIndex((l, i) => i > start && /^ {2}\S/.test(l));
  const job = lines.slice(start, end < 0 ? undefined : end).join("\n");

  it("has a job `reminders` after the gate, only when a version is unpublished, read-only, with the whole history", () => {
    expect(start, "a job `reminders`").toBeGreaterThan(-1);
    expect(job).toMatch(/^ {4}needs: \[version, gate\]$/m);
    expect(job).toContain("needs.gate.outputs.unpublished == 'true'");
    expect(job).toMatch(/^ {4}permissions:\n {6}contents: read$/m);
    expect(job).toMatch(/fetch-depth: 0/);
    expect(job).toMatch(/run: node scripts\/release-reminders\.js\s*$/m);
    expect(job).not.toMatch(/environment:|id-token|pnpm install/);
  });

  it("is not a need of publish, so a reminder never holds the release", () => {
    const publishNeeds = /^ {2}publish:\n(?:.*\n)*? {4}needs:\s*(.+)$/m.exec(workflow)?.[1] ?? "";
    expect(publishNeeds).not.toContain("reminders");
  });
});
