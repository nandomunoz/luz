#!/usr/bin/env node
/*
 * PreToolUse on Edit|Write|NotebookEdit: frontend-engineer, ux-designer and accessibility-engineer
 * implement; they do not write the tests their change must pass (tests are
 * test-writer's: TDD, the red test comes first, from someone else), and they do
 * not edit what governs the agents themselves: .claude/ (agents, hooks, skills,
 * settings) and AGENTS.md. Those are the owner's, or the orchestrator's with the owner.
 */
import path from 'node:path';

const IMPLEMENTERS = new Set(['frontend-engineer', 'ux-designer', 'accessibility-engineer']);
const FOLDERS = ['tests', '.claude'];
const FILES = ['AGENTS.md'];

let raw = '';
process.stdin.on('data', (c) => (raw += c));
process.stdin.on('end', () => {
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    process.exit(0);
  }
  if (!IMPLEMENTERS.has(input.agent_type)) process.exit(0);
  const file = input.tool_input?.file_path ?? input.tool_input?.notebook_path;
  if (!file) process.exit(0);
  const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
  const rel = path.relative(root, path.resolve(input.cwd || root, file));
  if (FOLDERS.some((dir) => rel === dir || rel.startsWith(`${dir}${path.sep}`))) {
    const what = rel.startsWith('tests')
      ? 'tests/. Hand the test to test-writer and report what it must check.'
      : '.claude/. The agents, hooks, skills and settings are the owner\'s: report what should change.';
    process.stderr.write(`Blocked: ${input.agent_type} does not edit ${what}\n`);
    process.exit(2);
  }
  if (FILES.includes(rel)) {
    process.stderr.write(`Blocked: ${input.agent_type} does not edit ${rel}, the instructions of the repository: report what should change.\n`);
    process.exit(2);
  }
});
