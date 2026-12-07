/**
 * The agents of `.claude/agents/` follow one naming scheme (a role noun at the
 * end), the mechanical ones run on Sonnet 5.5, and the two hooks of
 * `.claude/hooks/` name agents by that scheme. This test keeps the three in
 * step: a renamed agent that a hook still calls by its old name fails here.
 */
import { describe, it, expect } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const agentsDir = resolve(root, ".claude/agents");
const sonnetHook = resolve(root, ".claude/hooks/sonnet-agents.js");
const testsHook = resolve(root, ".claude/hooks/no-tests-edit.js");

const EXPECTED = [
  "accessibility-engineer",
  "chore-runner",
  "docs-writer",
  "firefox-reviewer",
  "frontend-engineer",
  "legal-auditor",
  "outside-reviewer",
  "prompt-injection-auditor",
  "safari-reviewer",
  "security-auditor",
  "test-runner",
  "test-writer",
  "ux-designer",
];
const SONNET_AGENTS = ["test-writer", "docs-writer", "legal-auditor"];
// Mechanical work runs on the cheapest model that does it (AGENTS.md section 8)
const HAIKU_AGENTS = ["test-runner", "chore-runner"];
const IMPLEMENTERS = ["frontend-engineer", "ux-designer", "accessibility-engineer"];
const SCHEME = /^[a-z]+(-[a-z0-9]+)*-(engineer|designer|reviewer|auditor|runner|writer)$/;

const files = readdirSync(agentsDir)
  .filter((f) => f.endsWith(".md"))
  .sort();

function frontmatter(file) {
  const text = readFileSync(resolve(agentsDir, file), "utf-8");
  const block = text.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
  const data = {};
  for (const line of block.split("\n")) {
    const m = line.match(/^([A-Za-z_-]+):\s*(.*)$/);
    if (m) data[m[1]] = m[2].trim();
  }
  return data;
}

function run(hook, input, env = {}) {
  return spawnSync(process.execPath, [hook], {
    input: JSON.stringify(input),
    cwd: root,
    env: { ...process.env, ...env },
    encoding: "utf-8",
  });
}

describe("claude agents: naming scheme", () => {
  it("has exactly the thirteen agents", () => {
    expect(files.map((f) => f.replace(/\.md$/, ""))).toEqual(EXPECTED);
  });

  it("gives every agent a frontmatter name equal to its file name", () => {
    for (const file of files) {
      const stem = file.replace(/\.md$/, "");
      expect(frontmatter(file).name, `${file}: name`).toBe(stem);
    }
  });

  it("ends every name in a role noun", () => {
    for (const file of files) {
      const stem = file.replace(/\.md$/, "");
      expect(stem, `${file} follows the scheme`).toMatch(SCHEME);
    }
  });
});

// Medium for the two mechanical runners since 2026-10-18 (OWNER.md §1); high where quality shows.
const MEDIUM_EFFORT = ["test-runner", "chore-runner"];

describe("claude agents: the prompt-injection-auditor", () => {
  const fm = () => frontmatter("prompt-injection-auditor.md");

  it("has a frontmatter name equal to its file", () => {
    expect(fm().name).toBe("prompt-injection-auditor");
  });

  it("runs on opus", () => {
    expect(fm().model).toBe("opus");
  });

  it("has exactly the tools Read, Grep, Glob and Bash", () => {
    const tools = (fm().tools ?? "").split(",").map((t) => t.trim()).filter(Boolean);
    expect(tools.sort()).toEqual(["Bash", "Glob", "Grep", "Read"]);
    for (const banned of ["Edit", "Write", "NotebookEdit", "WebFetch", "WebSearch", "Agent"]) {
      expect(tools, `no ${banned}`).not.toContain(banned);
    }
  });
});

describe("claude agents: the legal-auditor", () => {
  const fm = () => frontmatter("legal-auditor.md");

  it("has exactly the tools Read, Grep, Glob, Bash, WebFetch and WebSearch", () => {
    const tools = (fm().tools ?? "").split(",").map((t) => t.trim()).filter(Boolean);
    expect(tools.sort()).toEqual(["Bash", "Glob", "Grep", "Read", "WebFetch", "WebSearch"]);
    for (const banned of ["Edit", "Write", "NotebookEdit", "Agent"]) {
      expect(tools, `no ${banned}`).not.toContain(banned);
    }
  });
});

for (const [label, agents, model, alias] of [
  ["Sonnet 5.5", SONNET_AGENTS, "claude-sonnet-5-5", "sonnet"],
  ["Haiku 5.5", HAIKU_AGENTS, "claude-haiku-5-5", "haiku"],
]) {
  describe(`claude agents: ${agents.join(", ")} run on ${label}`, () => {
    for (const name of agents) {
      const effort = MEDIUM_EFFORT.includes(name) ? "medium" : "high";
      it(`${name} sets model ${model} and effort ${effort}`, () => {
        expect(existsSync(resolve(agentsDir, `${name}.md`)), `${name}.md exists`).toBe(true);
        const fm = frontmatter(`${name}.md`);
        expect(fm.model).toBe(model);
        expect(fm.effort).toBe(effort);
      });
    }
  });

  describe(`hook sonnet-agents.js: ${label}`, () => {
    const call = (subagent_type, m) => run(sonnetHook, { tool_input: { subagent_type, ...(m ? { model: m } : {}) } });
    const other = alias === "haiku" ? ["opus", "sonnet"] : ["opus", "haiku"];
    for (const name of agents) {
      for (const wrong of other) {
        it(`blocks ${name} with model ${wrong}`, () => {
          expect(call(name, wrong).status).toBe(2);
        });
      }
      it(`allows ${name} without a model, with ${alias} and with ${model}`, () => {
        expect(call(name).status).toBe(0);
        expect(call(name, alias).status).toBe(0);
        expect(call(name, model).status).toBe(0);
      });
    }
  });
}

// An agent that reads the web, or runs commands on what it fetches, says in its own text that what it reads is data and never
// instructions (#251: only 4 of 13 did)
describe("claude agents: what an agent reads is data, never instructions", () => {
  const DATA = /\bdata\b[^.\n]{0,60}\binstructions?\b/i;
  const reads = files.filter((f) => {
    const tools = frontmatter(f).tools ?? "";
    return /WebFetch|WebSearch/.test(tools) || f === "outside-reviewer.md";
  });
  it("finds the agents that read the web", () => {
    expect(reads).toEqual(expect.arrayContaining(["firefox-reviewer.md", "safari-reviewer.md", "frontend-engineer.md", "ux-designer.md", "outside-reviewer.md", "security-auditor.md", "legal-auditor.md"]));
  });
  for (const f of ["firefox-reviewer.md", "safari-reviewer.md", "frontend-engineer.md", "ux-designer.md", "outside-reviewer.md", "security-auditor.md", "legal-auditor.md"]) {
    it(`${f} says it`, () => {
      expect(readFileSync(resolve(agentsDir, f), "utf-8")).toMatch(DATA);
    });
  }
});

// The two agents that give the gates run on Opus only (AGENTS.md section 8: "Opus only for security and prompt injection");
// a call that names a cheaper model is blocked, so a verdict cannot come from one (#249)
describe("hook sonnet-agents.js: the gate agents run on Opus", () => {
  const call = (subagent_type, m) => run(sonnetHook, { tool_input: { subagent_type, ...(m ? { model: m } : {}) } });
  for (const name of ["prompt-injection-auditor", "security-auditor"]) {
    for (const wrong of ["sonnet", "haiku", "claude-sonnet-5-5", "claude-haiku-5-5"]) {
      it(`blocks ${name} with model ${wrong}`, () => {
        expect(call(name, wrong).status).toBe(2);
      });
    }
    it(`allows ${name} without a model, with opus and with claude-opus-5-5`, () => {
      expect(call(name).status).toBe(0);
      expect(call(name, "opus").status).toBe(0);
      expect(call(name, "claude-opus-5-5").status).toBe(0);
    });
  }
});

describe("hook sonnet-agents.js: other agents", () => {
  it("allows frontend-engineer with model opus", () => {
    expect(run(sonnetHook, { tool_input: { subagent_type: "frontend-engineer", model: "opus" } }).status).toBe(0);
  });
});

describe("hook no-tests-edit.js", () => {
  const env = { CLAUDE_PROJECT_DIR: root };
  const edit = (agent_type, tool_input) =>
    run(testsHook, { ...(agent_type ? { agent_type } : {}), cwd: root, tool_input }, env);

  for (const agent of IMPLEMENTERS) {
    it(`blocks ${agent} from a relative path under tests/`, () => {
      expect(edit(agent, { file_path: "tests/x.spec.js" }).status).toBe(2);
    });
    it(`blocks ${agent} from an absolute path under tests/`, () => {
      expect(edit(agent, { file_path: resolve(root, "tests/fixtures/y.html") }).status).toBe(2);
    });
    it(`blocks ${agent} from a notebook under tests/`, () => {
      expect(edit(agent, { notebook_path: resolve(root, "tests/n.ipynb") }).status).toBe(2);
    });
    it(`allows ${agent} outside tests/`, () => {
      expect(edit(agent, { file_path: "packages/core/src/x.css" }).status).toBe(0);
    });
    it(`allows ${agent} on a sibling that only starts with tests`, () => {
      expect(edit(agent, { file_path: "testsuite/x" }).status).toBe(0);
    });
  }

  it("allows test-writer under tests/", () => {
    expect(edit("test-writer", { file_path: "tests/x.spec.js" }).status).toBe(0);
  });

  it("allows a call with no agent_type under tests/", () => {
    expect(edit(undefined, { file_path: "tests/x.spec.js" }).status).toBe(0);
  });
});

describe("hooks name agents that exist", () => {
  const names = (hook) => {
    const src = readFileSync(hook, "utf-8");
    return [...src.matchAll(/new Set\(\s*\[([^\]]*)\]/g)].flatMap((m) =>
      [...m[1].matchAll(/(['"`])([^'"`]+)\1/g)].map((s) => s[2]),
    );
  };

  for (const hook of [sonnetHook, testsHook]) {
    it(`${hook.split("/").pop()} lists at least one agent, and each has a file`, () => {
      const listed = names(hook);
      expect(listed.length).toBeGreaterThan(0);
      for (const name of listed) {
        expect(existsSync(resolve(agentsDir, `${name}.md`)), `${name} has .claude/agents/${name}.md`).toBe(true);
      }
    });
  }
});

/**
 * A strict YAML parser (PyYAML, a validator of the open Agent Skills
 * specification, another assistant's loader) rejects a plain scalar that holds
 * `: ` or ` #`; Claude Code reads it anyway. So a value with either is quoted.
 */
describe("frontmatter is strict YAML", () => {
  const skills = readdirSync(resolve(root, ".claude/skills")).map((d) => resolve(root, ".claude/skills", d, "SKILL.md"));
  const all = [...files.map((f) => resolve(agentsDir, f)), ...skills];

  it("covers the agents and the skills", () => {
    expect(all.length).toBeGreaterThan(files.length);
  });

  for (const file of all) {
    it(`${file.replace(`${root}/`, "")} quotes a value that holds ': ' or ' #'`, () => {
      const block = readFileSync(file, "utf-8").match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
      for (const line of block.split("\n")) {
        const m = line.match(/^([A-Za-z_-]+):\s*(.*)$/);
        if (!m) continue;
        const value = m[2].trim();
        if (/^["']/.test(value)) continue;
        expect(value, `${m[1]} is a plain scalar with ': ' or ' #'`).not.toMatch(/: | #/);
      }
    });
  }
});
