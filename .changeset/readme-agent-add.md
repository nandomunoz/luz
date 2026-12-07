---
"@luz-ds/tokens": patch
"@luz-ds/core": patch
"@luz-ds/catalog": patch
"@luz-ds/check": patch
"@luz-ds/ai": patch
---

The block "For AI agents" of every README tells an agent to add the accessibility reviewer with `npx @luz-ds/ai@latest add luz-agent-accessibility --for claude` (`--dry-run` shows it first, and it never overwrites a file that exists), instead of a redirect into `.claude/agents/`, which overwrote a file that was already there without a word.
