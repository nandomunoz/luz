---
"@luz-ds/ai": minor
---

New command: `npx @luz-ds/ai@latest upgrade`. It reads the versions of tokens, core, catalog and check in a project (`node_modules`, the lockfile, `package.json` or the CDN addresses of the pages), says when the three packages are not at one version, and lists what changes up to the latest: first what breaks or changes to the eye in the pieces the project uses, then the rest, then the commands to run. It only reads and asks nothing to the network: the changes come from the changelogs, inside the package. `--json` gives the same as one object. `doctor` now warns when the packages are old or at different versions, and points to it.
