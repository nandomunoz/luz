---
"@luz-ds/ai": minor
---

How to work with LUZ, by default. The luz skill has a new reference, `references/working.md`, with nine ways of working (W1 to W9) that its steps cite: the simplest thing first, a check after every step, a stop after three rounds on the same finding, one section at a time, a reviewer who is not the writer, and done means seen working. Every `init` now also writes a short LUZ section in `AGENTS.md` with the same in five points, so an assistant works that way when nobody types `/luz`; an `AGENTS.md` that exists is never touched, and the section is printed to add by hand unless the file already has it. `doctor` warns when a project has the skill and no section.
