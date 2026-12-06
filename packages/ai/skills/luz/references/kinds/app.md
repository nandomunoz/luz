## The kind of site: an app

An app is a web application: dashboard, back office, tool. Ask:

1. The navigation: a sidebar (from four views up), a header only (fewer views), or both. A tool of one view has no navigation.
2. The first views by name: dashboard, list, detail, form, settings.
3. What the data comes from (an API, a store) and who renders it (server or client).
4. The empty, loading and error states of each view: their text.
5. Whether it needs JavaScript to work at all (a tool that computes in the browser), or only to enhance what the server sends.

If the page has a form, prices, comments, accounts or a script from another origin, ask the person what a lawyer should review (the list is in `references/reviewers.md`, "Legal pages"); write no legal text yourself.

A tool of one view (settings and a result) is an app with no sidebar: read the tool recipe in `references/design.md`, and remove the sidebar, its toggle and the dashboard from the starter.

Start from this skeleton. `luz-nav-toggle` needs `components/sidebar.css`. A menu is a `luz-dropdown` with a `popover`; `luz-btn` is never a `summary`. Numbers are cards; tables, forms, dialogs, tabs and alerts are core's. Data views (bar list, column chart, stacked bar, heat map, line chart) each draw a native table or list that stays in the page; the author supplies the data. A line chart is `<luz-chart>`. A stacked bar part is sized by `style="--v: 62"`, a column or heat map cell by `--v: 0.8` (0 to 1): the one `style` allowed.

The skeleton of the page is `assets/templates/app.html.tpl`: `site new --kind app` writes it, and you fill it in.

### JavaScript

An app that needs a script to work (it computes or fetches in the browser) has one module, `app.js`, linked with `<script type="module" src="app.js"></script>` after LUZ's scripts, with relative paths so it works from any folder (GitHub Pages too). Keep the state in one object and draw the page from it. Build new elements with `createElement` and `textContent`, never `innerHTML` with data. Use LUZ's elements as they are: a `button` acts, a `form` sends, a `details` folds, a `dialog` asks. The page keeps its heading, its text and its form without the script, and says in a `<noscript>` what does not work without it and why. A second module only past about 300 lines.
