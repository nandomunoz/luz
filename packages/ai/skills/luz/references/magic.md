# Magic, step by step

`/luz magic <description>` builds a prototype from one description, with no question. The rules of the Magic section of SKILL.md hold at every step; this is the order to work in, and an example.

## 1. Decide

Decide each answer from the description, and write it down:

- **The kind**, by what the visitor does on the page:

  | The page | Kind |
  | --- | --- |
  | Presents a thing and leads to a step that happens later (buy, book, sign up) | landing |
  | Presents one tool to visitors, who use it right there, with the text that explains it around it | landing, with an integrated service: the hero is the tool |
  | Is the tool itself, used again and again: settings and a result, a dashboard, a back office | app |
  | Is posts or articles | blog |
  | Is the documentation of something | docs |

  If none fits, take landing, the simplest, and say so in the report.
- **The stack**: plain HTML, unless the description names Astro.
- **The name**: the one it gives, or a short one that fits.
- **The language**: the one the description is written in; one only.
- **The look**: LUZ's default, Vejer. Oslo only if the description names it: `--theme oslo`, and `--tone granate` if it names that tone (`references/themes.md`).
- **For an app**, what `references/kinds/app.md` would have asked: no navigation under four views; one view to start with; the data made in the browser, or sample data marked as sample; and the words of the empty, loading and error states.

## 2. Write a short spec

Five lines, in the message of your decisions, before you write any file, and a sixth with the direction of `references/design.md` (composition, voice of the type, density). Say first which reading of the description you took when it could be read two ways. It is not a question: it makes you decide before you write.

1. The main action, and the verb on its button.
2. What the person gets from it, and where it shows.
3. The views (one, for a prototype, unless the description needs more).
4. The empty, loading and error states, in words.
5. What is left out of this prototype.

## 3. Keep it small

Build the least that shows the description: one view, one main action, the fields that change the result most, defaults that give a result at once. Add only after every point of `references/done.md` passes. A prototype has one script, `app.js`, and a second only past about 300 lines; never more than five files of JavaScript. Leave the rest for the list of what is left out.

## 4. Write the page

Show the page full: an app or a tool gets a few rows of sample data, with a line on the page that says "Sample data" (in the page's language), so the person sees what it looks like in use; write its empty state too. No sample price, review, address or real name.

Work in small steps: one block of the page, `shot`, a line on what you see, fix it, then the next block. A landing with an integrated service starts from `assets/examples/landing-service/`: copy its two files over the starter page (`index.html.tpl` as `index.html`), then change every word. Run `magic` with the flags you decided. Then read `references/design.md`, take the recipe of the page, and fill the starter with the blocks of `references/components.md`: remove what the recipe does not use (a sidebar under four views, sample cards, an account menu with no accounts). For an app with a script, follow "JavaScript" in `references/kinds/app.md`.

## 5. Check

Run the check after each step that writes HTML or CSS, and fix every finding (R6).

## 6. Look

Run `shot --target <folder>`. Give it --target and nothing else: its pictures go to a new temporary folder. Open them if you can see images, and go through `references/done.md`: its criteria and its score. When `shot` says the first primary action is below the first screen at 1440 px, Layout is 0: move the result up (a shorter lead, the tool recipe, two fields a row). Fix every point at 0, then run the check and `shot` again.

## 7. Review

If your assistant lists a helper called `luz-agent-ux` (the agent of luz-ai, which only reads), give it the page and the file list, and apply what it marks high priority, within R5 and R9. If it lists none, go through the design list of `references/reviewers.md` yourself. Then the other lists of `references/reviewers.md`.

## 8. Report

What you decided, the spec, the files, what the check found, the score of `references/done.md`, what you left out, and what neither you nor the check could verify. It is a prototype: say what the person should do to make it theirs.

## Example

The description: "a responsive web page to generate fake QA data by country and category, in batches, with export, for GitHub Pages".

The message of decisions:

> Kind: app, a tool of one view (settings and a result), so no sidebar. Stack: plain HTML. Name: Fake data. Language: English. Folder: ./fake-data. The check runs with npx, which downloads the checker once.
>
> 1. Main action: the data is made as the settings change, so there is no button; "Download CSV" is the primary action.
> 2. The person gets a table of rows, on the right on a wide screen and first on a phone.
> 3. One view.
> 4. Empty: "Choose at least one field." Error: "The batch is too large: 1,000 rows at most."
> 5. Left out: more than three countries, formats other than CSV and JSON, saving settings.

The files:

```
fake-data/
  index.html   the tool recipe: settings (country, category, rows; more in a details) and the result table
  app.js       makes the rows from the settings, fills the table, copies and downloads
```

The report gives the decisions, the files, "the check found nothing", what `shot` measured (no sideways scroll, the download button in the first screen at 1440 px), the score (for example 16 of 18: the phone at 1, three buttons in a row; type at 1, the lead is two lines too long), with the reason of each 1, what was left out, and that nobody tried it with a screen reader.
