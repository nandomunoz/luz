---
"@luz-ds/core": patch
"@luz-ds/check": patch
---

No change in the packages: PRINCIPLES.md changes (owner, 2026-12-31). The size ceilings of core's CSS (`luz.min.css` and `luz.conditional.min.css`, 11.5 kB gzipped) are warnings now, with the same numbers: they had begun to decide where a component lives (`.luz-tool` went to catalog because core had no room). A component goes to core or catalog by what it is for, and a release that goes over the ceiling says why in its changeset. The other ceilings still fail. The text of the red lines says how they really work: no exception in code, and only the owner amends one, with a date and a changeset.
