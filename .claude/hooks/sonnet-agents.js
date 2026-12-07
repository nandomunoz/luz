#!/usr/bin/env node
/*
 * PreToolUse on Agent: each agent runs on the model of its frontmatter, the
 * cheapest that does its job (AGENTS.md section 8): the mechanical ones on
 * Haiku 5.5, the writers and the legal review on Sonnet 5.5, and the two that
 * give the gates (security and prompt injection) on Opus 5.5. A call that
 * overrides `model` with another one is blocked, so a session on Opus cannot
 * spend Opus (or Sonnet, for the mechanical ones) on them by mistake.
 */
const SONNET_ONLY = new Set(['test-writer', 'docs-writer', 'legal-auditor']);
const HAIKU_ONLY = new Set(['test-runner', 'chore-runner']);
const OPUS_ONLY = new Set(['prompt-injection-auditor', 'security-auditor']);
const SONNET = /^(sonnet|claude-sonnet-5-5)$/;
const HAIKU = /^(haiku|claude-haiku-5-5)$/;
const OPUS = /^(opus|claude-opus-5-5)$/;

let raw = '';
process.stdin.on('data', (c) => (raw += c));
process.stdin.on('end', () => {
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    process.exit(0);
  }
  const { subagent_type: type, model } = input.tool_input ?? {};
  const [allowed, name] = HAIKU_ONLY.has(type) ? [HAIKU, 'Haiku 5.5'] : SONNET_ONLY.has(type) ? [SONNET, 'Sonnet 5.5'] : OPUS_ONLY.has(type) ? [OPUS, 'Opus 5.5'] : [];
  if (allowed && model && !allowed.test(model)) {
    process.stderr.write(`Blocked: ${type} runs on ${name} only. Call it without "model" (its frontmatter sets it).\n`);
    process.exit(2);
  }
});
