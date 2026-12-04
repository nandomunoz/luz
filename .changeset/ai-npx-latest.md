---
"@luz-ds/ai": patch
---

Every command the README, the luz skill and its help, the `luz-money` skill and the text luz-ai writes into a project's `AGENTS.md` tell a person or an assistant to run says `npx @luz-ds/ai@latest`. npx keeps the copy it fetched the first time and runs it again for a name with no version, so a person who tried luz-ai before got an old one: the pieces of 0.2, without `luz-money`, and `money` was "not a command". The README says why, once.
