---
"@luz-ds/ai": patch
---

The luz skill gives the same advice as the docs about the CSS of a project: write it outside any layer, where it wins over all of LUZ. It used to ask for `@layer site`. The starter pages no longer declare layers. A site that has `@layer luz, site;` keeps working as it is. The stacks reference links the tested starters for Astro, Vue and React, and the page that says which scripts an app starts after a render.
