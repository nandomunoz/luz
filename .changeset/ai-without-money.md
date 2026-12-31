---
"@luz-ds/ai": minor
---

**Breaking:** the skill `luz-money` and the command `luz-ai money scan` leave the package: ways to earn money from a project are not what a design system is for. 0.3.4 is the last version that has them. A copy already in a project keeps working and is never deleted: `init`, `doctor`, `list` and `lint` do not complain about it, and to take it out you delete its folder. To add it to another project, run `npx @luz-ds/ai@0.3.4 add luz-money`. A copy that asks for its scan is told the version that has it (`npx @luz-ds/ai@0.3.4 money scan --json`). A `luz` skill updated with `init --force` over one of 0.3.4 may keep the folder `assets/skills/luz-money` inside it: it is ignored.
