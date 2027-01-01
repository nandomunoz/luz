# Starters

Three small projects that use LUZ the way a person would write them. The docs show their files: [With a bundler or framework](https://luzds.com/docs/get-started/bundler/).

| Folder | What it is |
| --- | --- |
| `astro` | A layout that loads LUZ, the color mode and one page |
| `vue` | Vue, Vite and TypeScript: a form, tabs, a dialog and the color mode |
| `react` | The same app in React |

To start from one, copy its folder and run `npm install`, then `npm run dev`. They follow `main`, so a piece that is not on npm yet may be missing until the next release.

`pnpm check:examples` installs the packages of this commit in a copy of each, checks the types, builds it and looks at the page in Chromium. `.github/workflows/examples.yml` runs it. Each folder has its own `package-lock.json`, outside the pnpm workspace: after you change a `package.json`, run `npm install --package-lock-only --ignore-scripts` in that folder.
