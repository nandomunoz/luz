# Designing the page

Read this before you fill in a page (step 6, and Magic). The check says the markup is valid LUZ; it never says the page is good. A page is good when the person finds what they came for at once, sees the one thing to do, and gets a visible answer when they do it. Build the page from a recipe below and the markup of `references/components.md`, then judge it with `references/done.md`.

## The rules

Each one can be checked on the page or in its HTML.

1. **What the person comes to get goes first and gets the most room.** What they set up goes beside it, or folded. A result, an answer or the product is never more than one screen below the top.
2. **One primary action per view** (`luz-btn luz-btn--primary`, or a bare `button` with no `type`). Every other action is `luz-btn--secondary`, `luz-btn--outline` or `luz-btn--ghost`.
3. **Forms are short.** Two short fields side by side on a wide screen (`o-grid o-grid--split`). More than seven controls are grouped in `fieldset`s, and the ones rarely changed are folded in a `details`. The default values already give a result.
4. **Labels have one to three words.** The explanation goes in the help text (`luz-field__helper`) or out of the form; a technical detail in brackets never goes in a label.
5. **Navigation fits the page.** No sidebar under four real destinations, and no menu button for links that fit in a row. A page of one view has a header with its name and no navigation.
6. **Tables never break an identifier.** A table sits in its `luz-table-wrap` and scrolls sideways inside it; an id, a code or a number stays on one line (put it in `<code>`, and in your own CSS give that column `white-space: nowrap`).
7. **A phone gets the task, not a long scroll.** Never more than three full-width buttons in a row; actions that belong together share a row (`o-row`). The result is one tap away: it comes first, or a link at the top jumps to it.
8. **Every action answers where the person looks.** The button says what happened (`Copied`), a count changes, a `role="status"` line says what was made. Never silence, and never only a line far from the action.
9. **What can update by itself does.** When the result follows from the settings in the browser at once, there is no "Generate" button: it changes as the settings change.
10. **One rhythm.** Spacing comes from the layout objects (`o-stack`, `o-row`, `o-grid`) and the `--luz-space-*` steps, never a margin typed on one element. Related things sit close, unrelated things apart.

## Recipes

Pick the recipe of the page, then copy the blocks it names from `references/components.md`. When none fits, use the simplest (a page with one column, `objects-page`) and say so in the report.

### Tool: settings and a result

For a generator, a converter, a calculator, a formatter: the person sets a few things and takes a result away.

```
Wide (72rem and up)                 Phone
+-------------+-------------------+  +----------------+
| Settings    | Result            |  | Name, one line |
| (stays put) | actions on top    |  | Settings, short|
| More [v]    | table or output   |  | [See result]   |
+-------------+-------------------+  | Result         |
                                     +----------------+
```

```html
<main id="main-content" class="o-container o-stack" tabindex="-1">
  <h1>…</h1>
  <p>…one sentence: what it makes…</p>
  <div class="luz-tool">
    <form class="luz-tool__settings o-stack" aria-labelledby="settings-title">
      <h2 id="settings-title">Settings</h2>
      <div class="o-grid o-grid--split">…two short fields, from components.md…</div>
      <details>
        <summary>More options</summary>
        <fieldset class="luz-fieldset">…the options rarely changed…</fieldset>
      </details>
      <!-- no button when the result follows the settings at once (rule 9) -->
      <button class="luz-btn luz-btn--primary">…verb…</button>
    </form>
    <section class="luz-tool__result o-stack" id="result" aria-labelledby="result-title">
      <div class="o-row">
        <h2 id="result-title">Result</h2>
        <button class="luz-btn luz-btn--secondary" type="button">Copy</button>
        <button class="luz-btn luz-btn--ghost" type="button">Download</button>
      </div>
      <p role="status">…what was made: 20 rows, CSV…</p>
      <div class="luz-table-wrap" role="region" aria-label="…what the rows are…" tabindex="0">
        <table class="luz-table">…</table>
      </div>
    </section>
  </div>
</main>
```

`luz-tool` is a pattern of catalog: link `components/tool.css` after core (the app and landing starters link it). The settings and the result sit side by side when both fit and stack below about 640px, with no CSS of yours. Give the table wrapper a name of its own: two regions named "Result" confuse a screen reader.

The settings and the result are the page: no sidebar, no dashboard of cards, no hero.

### Dashboard: figures and data

For a back office or a summary. Four figures at most in the first row (cards with the figure and what it counts), then the one table or chart that matters most, wide. Filters sit in one row above the data they filter. Use the app starter: `luz-dashboard`, `o-grid o-grid--auto` for the figures, `luz-dashboard__panel--wide` for the table.

### List and detail

For orders, messages, records. On a wide screen the list on one side and the item on the other (`o-grid o-grid--split`); on a phone the list, and the item on its own page or below. The list says how many there are and has one search field above it. An empty list says what to do to fill it.

### Long form

For a sign-up, a request, settings. One column, as narrow as the longest field needs. `fieldset`s of three to six fields, each with a `legend`; the optional part folded in a `details`. One primary button at the end, named by what it does (`Send request`), and the errors next to their fields and in an alert above the form after a failed send.

### Landing page

For a product, an event, a person, leading to a step that happens later. The hero says what it is, the benefit, and has one primary button; then three to five sections in reading order, each with a title that says what follows; the footer. Use the landing starter (`luz-hero`, `luz-section`, `luz-site-footer`).

### Landing page with an integrated service

For one tool presented to visitors (a converter in a page that also explains it). The hero is the tool itself: the headline, one sentence, then the settings and the result side by side, laid out by `luz-tool`, in place of the picture. Nothing else comes between the headline and the tool, so the result is in the first screen at 1440 px. The sections that explain it come below. Actions go in an `o-row`: a button straight inside an `o-stack` takes the whole width.

```html
<section class="luz-hero" aria-labelledby="hero-title">
  <div class="luz-hero__copy">
    <h1 class="luz-hero__title" id="hero-title">…what it does…</h1>
    <p class="luz-hero__lead">…one sentence…</p>
  </div>
  <div class="luz-tool">
    <form class="luz-tool__settings o-stack" aria-labelledby="settings-title">…two fields a row, from components.md…</form>
    <section class="luz-tool__result o-stack" aria-labelledby="result-title">
      <div class="o-row"><h2 id="result-title">…</h2><button class="luz-btn luz-btn--primary" type="button">…verb…</button></div>
      <p role="status">…the result…</p>
    </section>
  </div>
</section>
```

### Article and documentation

For a post, a page of docs. One column of running text, about 45 to 75 characters a line, the title and its lead first, headings that say what follows. Use the blog or docs starter; the table of contents is for a page with four sections or more.

## What not to ship

Seen in real runs of `/luz magic`. Each row is a page that passed the check and was still bad.

| Bad | Good |
| --- | --- |
| Every card the same weight, small titles, setup and result equal | The result large and first; the settings smaller, beside it |
| One narrow column on a wide screen, half of it empty | The tool recipe: `luz-tool`, settings and result side by side |
| A "Generate" button at the end of a long form, and six more buttons that look like it | One primary button; copy and download as secondary and ghost, next to the result |
| Seven fields one under the other, each with help text, and some forty checkboxes in view | Two fields a row, groups in `fieldset`, the rare ones folded in `details`, defaults that work |
| A label of eight words with a technical note in brackets | A label of one to three words; the note in the help text |
| A UUID broken over four lines in a cell | The id on one line, the table scrolling inside its wrapper |
| A full sidebar, and a menu button on a phone, for three anchors of one page | A header with the name, and no navigation |
| Seven full-width buttons stacked on a phone, three screens before any data | Actions in one row next to the result; the result one tap away |
| Copy and download that answer with a line of text far away | The button says `Copied`, and a status line says what was made |
| Paragraphs touching the next label, blocks with no space between them | `o-stack` and `o-grid` space every block by the same steps |
