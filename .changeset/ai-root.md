---
"@luz-ds/ai": patch
---

When `LUZ_AI_ROOT` names a folder, `luz-ai` reads and writes only inside it: the folder it runs from, `--dir`, `--target` of `new`, `magic` and `shot`, `--out`, the paths of `lint`, and every file of the project it reads below them (a skill folder, a reference, a copy compared by `doctor`) must resolve inside it by their real path, or it stops with exit 2; `shot` with no `--out` puts its pictures inside it. Unset, nothing changes. The eval lab sets it to the folder of a run.
