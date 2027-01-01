---
"@luz-ds/tokens": patch
"@luz-ds/core": patch
"@luz-ds/catalog": patch
"@luz-ds/check": minor
---

A new version of LUZ says what it asks of your project. The README of each package lists what broke, or changed to the eye, in every release and not only the last, and `luz-check` warns with `load/versions` when tokens, core and catalog are not at one version, which it reads offline from the CDN addresses of a page, `node_modules` or `package.json`. The page "Upgrade LUZ" in Get started has the steps. Nothing to change, unless you run `luz-check --strict` in a project with mixed versions: move the three packages to one version.

The changelogs of 0.4.0 and 0.5.0 now mark two visible changes that shipped without a mark: a page that names no color mode can come out dark, and the light sidebar is no longer a dark panel.
