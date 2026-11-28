/**
 * `scripts/dependabot-triage.js` reads a Dependabot pull request (its title and body, given by the workflow as
 * environment variables) and says, with no agent reading it (AGENTS.md section 8), what each update is: a
 * patch, a minor or a major, and whether it is one of the updates that must move together with another
 * (changesets/action v2 needs @changesets/cli v3). A major or a pair is a warning that asks a person to read the
 * release notes; the rest is listed. It never fails the check: the verdict is the CI of the pull request.
 */
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { bump, parseUpdates, report, triage } from "../scripts/dependabot-triage.js";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const GROUP = `Bumps the dev-dependencies group with 3 updates:

| Package | From | To |
| --- | --- | --- |
| [@changesets/cli](https://github.com/changesets/changesets) | \`2.31.1\` | \`3.0.3\` |
| [vite](https://github.com/vitejs/vite) | \`6.4.5\` | \`6.4.6\` |
| [rollup](https://github.com/rollup/rollup) | \`4.63.5\` | \`4.68.7\` |

Updates \`vite\` from 6.4.5 to 6.4.6
`;

describe("parseUpdates", () => {
  it("reads the table of a grouped pull request", () => {
    expect(parseUpdates("chore(deps-dev): bump the dev-dependencies group with 3 updates", GROUP)).toEqual([
      { name: "@changesets/cli", from: "2.31.1", to: "3.0.3" },
      { name: "vite", from: "6.4.5", to: "6.4.6" },
      { name: "rollup", from: "4.63.5", to: "4.68.7" },
    ]);
  });

  it("reads the title of a single update", () => {
    expect(parseUpdates("chore(deps): bump changesets/action from 1.9.0 to 2.1.2", "Bumps ...")).toEqual([
      { name: "changesets/action", from: "1.9.0", to: "2.1.2" },
    ]);
  });
});

describe("bump", () => {
  it("tells a major, a minor and a patch, and a 0.x minor is a major", () => {
    expect(bump("2.31.1", "3.0.3")).toBe("major");
    expect(bump("4.63.5", "4.68.7")).toBe("minor");
    expect(bump("6.4.5", "6.4.6")).toBe("patch");
    expect(bump("0.25.12", "0.28.2")).toBe("major");
    expect(bump("v1.9.0", "v2.1.2")).toBe("major");
  });
});

describe("triage", () => {
  it("warns on a major and on an update that must move with another", () => {
    const out = triage([
      { name: "changesets/action", from: "1.9.0", to: "2.1.2" },
      { name: "vite", from: "6.4.5", to: "6.4.6" },
    ]);
    expect(out[0]).toMatchObject({ name: "changesets/action", bump: "major", warn: true });
    expect(out[0].note).toMatch(/@changesets\/cli/);
    expect(out[1]).toMatchObject({ name: "vite", bump: "patch", warn: false });
  });
});

describe("report", () => {
  it("writes a warning per major or pair and a table to the summary, and never fails", () => {
    const lines = [];
    const rows = triage(parseUpdates("chore(deps-dev): bump the dev-dependencies group with 3 updates", GROUP));
    const code = report(rows, { env: { GITHUB_ACTIONS: "true" }, log: (l) => lines.push(l) });
    expect(code).toBe(0);
    const text = lines.join("\n");
    expect(text).toMatch(/::warning title=Major update::@changesets\/cli 2\.31\.1 → 3\.0\.3/);
    expect(text).not.toMatch(/::warning[^\n]*vite/);
    expect(text).toContain("| vite | 6.4.5 | 6.4.6 | patch |");
  });
});

describe("the workflow", () => {
  const workflow = readFileSync(join(repo, ".github/workflows/dependabot-triage.yml"), "utf-8");

  it("runs on a pull request of Dependabot only, read-only, and passes the title and body as environment", () => {
    expect(workflow).toMatch(/^on:\n {2}pull_request:/m);
    expect(workflow).not.toMatch(/pull_request_target/);
    expect(workflow).toContain("github.event.pull_request.user.login == 'dependabot[bot]'");
    expect(workflow).toMatch(/^permissions:\n {2}contents: read$/m);
    expect(workflow).toMatch(/PR_TITLE: \$\{\{ github\.event\.pull_request\.title \}\}/);
    expect(workflow).toMatch(/PR_BODY: \$\{\{ github\.event\.pull_request\.body \}\}/);
    expect(workflow).toMatch(/run: node scripts\/dependabot-triage\.js\s*$/m);
    expect(workflow).toMatch(/timeout-minutes: [1-5]\b/);
  });

  it("never puts the title or body inside a run line, where they would be a shell injection", () => {
    for (const line of workflow.split("\n").filter((l) => /run:/.test(l))) expect(line).not.toMatch(/github\.event/);
  });

  it("pins every action by a 40-hex SHA with its version", () => {
    const uses = [...workflow.matchAll(/uses:\s*(\S+)(.*)$/gm)];
    expect(uses.length).toBeGreaterThan(0);
    for (const [, ref, rest] of uses) {
      expect(ref).toMatch(/@[0-9a-f]{40}$/);
      expect(rest).toMatch(/^\s+# v\d+\.\d+\.\d+/);
    }
  });
});
