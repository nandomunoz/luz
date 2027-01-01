---
"@luz-ds/tokens": patch
"@luz-ds/core": patch
"@luz-ds/catalog": patch
"@luz-ds/check": minor
"@luz-ds/ai": minor
---

An agent, or a person, finds what LUZ already has before writing it again.

- New page in Get started, **Find a piece**: an index by need, in plain words and with the names of other systems ("a confirmation before deleting something", "a toast or snackbar"), which says the class or the element, its page and its stylesheet. The same index is in `llms.txt`, in the search of the site and in the references of the luz skill, which reads it before it writes a piece of its own.
- `luz-check` says how many stylesheets and lines it read, and names the files of the project with CSS that it did not read (`.scss`, `.vue`, `.astro` and others), also in the new `css` field of `--json`. They are not findings and never change the exit code.
- `luz-check` warns with the new rule `unused/stylesheet` when a component stylesheet of LUZ is loaded and nothing in the project uses it. It says so only when it could read every file. Switch it off with `"rules": { "unused/stylesheet": "off" }` in `luz-check.json`.
- `luz-check` reads the lines that import a LUZ stylesheet in a module or a component, and the unknown `--luz-*` names in a `style` attribute and a `<style>`, with a fallback or without one.
- `luz-check` warns again about a disabled `role="link"` on a `<div>` or a `<span>` that still has a `tabindex` or an `onclick`.
- Install LUZ, the READMEs and the skill propose the check as a tool of the project, with its script. An assistant asks first, and never installs it by itself. The READMEs and `llms.txt` also say to ask before running `npx @luz-ds/ai@latest upgrade`.
- A starter page of the skill links only the stylesheets of the catalog it uses, and no longer all the ones of its kind. A piece you add brings its own, and the check says when one is missing.

If you run `luz-check --strict`, the new warnings can make it fail: fix them, or switch the rule off.
