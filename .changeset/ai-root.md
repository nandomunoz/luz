---
"@luz-ds/ai": patch
---

When `LUZ_AI_ROOT` names a folder, `luz-ai` reads and writes only inside it: the folder it runs from, `--dir`, `--target` of `new`, `magic` and `shot`, `--out` and the paths of `lint` must resolve inside it by their real path, or it stops with exit 2 and touches nothing. Unset, nothing changes. The eval lab sets it to the folder of a run.
