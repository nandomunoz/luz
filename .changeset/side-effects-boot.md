---
"@luz-ds/core": patch
"@luz-ds/catalog": patch
"@luz-ds/check": patch
---

`sideEffects` lists the boot scripts (`theme-boot.js` of core, `theme-time-boot.js` of catalog) and their `.min.js`: they run when they load, so a bundler that reads the field no longer drops an import of them and the colour mode is kept. `@luz-ds/check` takes the new snapshot of the manifests.
