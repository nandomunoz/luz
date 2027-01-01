# What hurts when something is built with LUZ

The register of friction: one line for each thing that got in the way of a real project. The next piece of work on LUZ comes from here before it comes from an idea.

## How to use it

- **Add a line when you hit it**, not at the end: you, or the agent that is building with LUZ or fixing it.
- **What hurt** is one sentence: what the person wanted to do and what stopped them. Not the fix.
- **Kind of project** is what it is made with ("a Vue app", "an Astro site"), never its name, its owner or an address: this file is public.
- **LUZ version** is the one the project had installed.
- **State** is `Open`, `PR #n`, `Fixed in x.y.z` or `Won't do: reason`. Change it in the pull request that fixes it, and never delete a line.
- A line that repeats an older one adds its kind of project to it: two projects weigh more than one.

## The register

| Date | What hurt | Kind of project | LUZ version | State |
| --- | --- | --- | --- | --- |
| 2026-12-31 | The docs linked the oslo theme before npm had it (404), so it was copied by hand and the copy fell behind | An Astro site, a Vite app | 0.6.1 | PR #319 |
| 2026-12-31 | No tried guide for a project with Vite, Vue, React or TypeScript, so an agent left out all of LUZ's JavaScript | Vue apps, a React app, Astro sites | 0.3.0 to 0.6.1 | PR #323 |
| 2026-12-31 | A project with its own design had to undo the frame of `figure`, the color of headings and the margins, and no page says how to use only the tokens or a few pieces | A Vue app, a React app, an Astro site, plain HTML pages | 0.3.0 to 0.6.1 | PR #324 |
| 2026-12-31 | Nothing says whether an upgrade affects a project, so none was upgraded | A React app, an Astro site | 0.3.0, 0.4.1 | PR #320 |
| 2026-12-31 | Changing one brand color means a whole theme in three modes, and a field border below 3:1 went unnoticed | Vue apps, a React app, Astro sites | 0.3.0 to 0.6.1 | PR #322 |
| 2026-12-31 | The color mode cannot be pasted inline, start in dark or go without Auto, and its button moves the page as it loads | Vue apps, a React app, an Astro site, a Vite app | 0.3.0 to 0.6.1 | PR #316 |
| 2026-12-31 | No TypeScript types: each project writes its own declarations, for the CSS imports too | Vue apps, a React app, an Astro site, a Vite app | 0.3.0 to 0.6.1 | Open |
| 2026-12-31 | An agent rebuilt pieces LUZ already has (a dialog, a file field, a column of amounts) because it did not find them | Vue apps, a React app, plain HTML pages | 0.3.0 to 0.6.1 | PR #325 |
| 2026-12-31 | Pieces an application needs were made by hand: an icon-only button, a toast that opens and closes, a mixed checkbox. Left out on purpose until a second, different project needs one: an app bar with tabs, a sidebar with folding groups and icons, a narrow bar of icons, an empty state and a list with actions, a skeleton and a busy button, a drop zone for files, a preset for apps (sans, denser) | Vue apps, an Astro site, a Vite app | 0.6.1 | PR #321 |
| 2026-12-31 | Small defects: a long button label overflows on a phone, a theme's font does not reach the buttons, the active link of the sidebar needs a class besides `aria-current` | Found reading the code of LUZ | 0.6.1 | Open |
| 2026-12-31 | The process of LUZ weighed more than what projects ask for: a size ceiling decided where a piece lives, and AGENTS.md was longer than an assistant reads | LUZ itself | 0.6.1 | PR #314 |
| 2026-12-31 | The rule documents contradicted each other and the packages (supported versions, peer ranges, known issues) | LUZ itself | 0.6.1 | PR #313 |
