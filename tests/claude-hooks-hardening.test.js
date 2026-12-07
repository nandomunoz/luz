/**
 * The hooks of .claude/hooks/ fail closed and guard what they must (analysis 2026-12-07, #269):
 *
 *  - the two Bash hooks of the auditors exit 2 when their input does not parse (or is empty), not 0;
 *  - lint-on-edit does not run ESLint or stylelint on a `*.config.js` (they load it: running them on a file just written
 *    runs it);
 *  - no-tests-edit, which keeps the implementing agents out of tests/, also keeps them out of .claude/ and AGENTS.md.
 */
import { describe, expect, it } from "vitest";
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const hook = (name) => resolve(root, ".claude/hooks", name);
const run = (name, input, env = {}) =>
  spawnSync(process.execPath, [hook(name)], {
    input: typeof input === "string" ? input : JSON.stringify(input),
    cwd: root,
    env: { ...process.env, CLAUDE_PROJECT_DIR: root, ...env },
    encoding: "utf-8",
  });

describe("the Bash hooks of the auditors fail closed", () => {
  for (const name of ["injection-auditor-bash.js", "legal-auditor-bash.js"]) {
    it(`${name}: invalid JSON and an empty input exit 2, with a reason`, () => {
      for (const input of ["{not json", ""]) {
        const r = run(name, input);
        expect(r.status, JSON.stringify(input)).toBe(2);
        expect(r.stderr).toMatch(/Blocked/);
      }
    });

    it(`${name}: a valid input of another agent still passes`, () => {
      expect(run(name, { agent_type: "security-auditor", cwd: root, tool_input: { command: "rm -rf x" } }).status).toBe(0);
    });
  }
});

describe("lint-on-edit.js does not lint a config file", () => {
  // A project whose linters are stubs that fail: a file that is linted exits 2, one that is not exits 0
  const project = () => {
    const dir = mkdtempSync(join(tmpdir(), "luz-lint-hook-"));
    mkdirSync(join(dir, "node_modules/.bin"), { recursive: true });
    for (const tool of ["eslint", "stylelint"]) {
      writeFileSync(join(dir, "node_modules/.bin", tool), "#!/bin/sh\necho stub failure\nexit 1\n");
      chmodSync(join(dir, "node_modules/.bin", tool), 0o755);
    }
    return dir;
  };
  const edit = (dir, file) => run("lint-on-edit.js", { cwd: dir, tool_input: { file_path: join(dir, file) } }, { CLAUDE_PROJECT_DIR: dir });

  it("lints a source file (the stub fails, so the hook exits 2)", () => {
    const dir = project();
    try {
      expect(edit(dir, "scripts/x.js").status).toBe(2);
      expect(edit(dir, "packages/core/src/x.css").status).toBe(2);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("does not run a linter on eslint.config.js, playwright.config.js or any *.config.js", () => {
    const dir = project();
    try {
      for (const file of ["eslint.config.js", "playwright.config.js", "vitest.config.js", "stylelint.config.js"]) expect(edit(dir, file).status, file).toBe(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("no-tests-edit.js keeps the implementers out of .claude/ and AGENTS.md", () => {
  const edit = (agent_type, file_path) => run("no-tests-edit.js", { ...(agent_type ? { agent_type } : {}), cwd: root, tool_input: { file_path } });

  for (const agent of ["frontend-engineer", "ux-designer", "accessibility-engineer"]) {
    for (const file of [".claude/agents/security-auditor.md", ".claude/hooks/no-tests-edit.js", ".claude/settings.json", "AGENTS.md", resolve(root, ".claude/skills/x/SKILL.md")]) {
      it(`blocks ${agent} from ${file.replace(root + "/", "")}`, () => {
        const r = edit(agent, file);
        expect(r.status).toBe(2);
        expect(r.stderr).toMatch(/Blocked/);
      });
    }

    it(`allows ${agent} on a sibling that only starts with the name (.claudeish/x, AGENTS.mdx)`, () => {
      expect(edit(agent, ".claudeish/x").status).toBe(0);
      expect(edit(agent, "AGENTS.mdx").status).toBe(0);
    });
  }

  it("allows the orchestrator (no agent_type) and other agents", () => {
    expect(edit(undefined, "AGENTS.md").status).toBe(0);
    expect(edit("docs-writer", ".claude/agents/x.md").status).toBe(0);
  });
});
