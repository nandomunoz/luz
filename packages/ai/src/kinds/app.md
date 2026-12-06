## The kind of site: an app

An app is a web application: dashboard, back office, tool. Ask:

1. The navigation: a sidebar (from four views up), a header only (fewer views), or both. A tool of one view has no navigation.
2. The first views by name: dashboard, list, detail, form, settings.
3. What the data comes from (an API, a store) and who renders it (server or client).
4. The empty, loading and error states of each view: their text.
5. Whether it needs JavaScript to work at all (a tool that computes in the browser), or only to enhance what the server sends.

If the page has a form, prices, comments, accounts or a script from another origin, ask the person what a lawyer should review (the list is in `references/reviewers.md`, "Legal pages"); write no legal text yourself.

A tool of one view (settings and a result) is an app with no sidebar: read the tool recipe in `references/design.md`, and remove the sidebar, its toggle and the dashboard from the starter.

Start from this skeleton. `luz-nav-toggle` needs `{{nav-toggle-css}}`. A menu is a `luz-dropdown` with a `popover`; `luz-btn` is never a `summary`. Numbers are cards; tables, forms, dialogs, tabs and alerts are core's. Data views (bar list, column chart, stacked bar, heat map, line chart) each draw a native table or list that stays in the page; the author supplies the data. A line chart is `<luz-chart>`. A stacked bar part is sized by `style="--v: 62"`, a column or heat map cell by `--v: 0.8` (0 to 1): the one `style` allowed.

```html
<body>
 <a class="luz-skip-link" href="#main-content">Skip to content</a>
 <div class="o-shell">
  <!-- the sidebar, from four views up: under four, remove it and the toggle below -->
  <nav class="luz-sidebar" id="app-nav" aria-label="Main" popover>
   <a class="luz-sidebar__brand" href="./"><span class="luz-sidebar__brand-name">…</span></a>
   <div class="luz-sidebar__section">
    <a class="luz-sidebar__link" href="./" aria-current="page">…</a>
   </div>
  </nav>
  <div class="o-main">
   <header class="luz-app-bar o-sticky">
    <div class="o-row">
     <button class="luz-nav-toggle" type="button" popovertarget="app-nav" aria-label="Menu"><span class="luz-nav-toggle__bar"></span><span class="luz-nav-toggle__bar"></span><span class="luz-nav-toggle__bar"></span></button>
     <p class="luz-app-bar__product">…</p>
     <!-- the account menu: remove it when there are no accounts -->
     <div class="o-row luz-app-bar__actions">
      <div class="luz-dropdown">
       <button class="luz-btn luz-btn--ghost luz-app-bar__account" type="button" popovertarget="account-menu"><span class="luz-app-bar__account-name">…</span></button>
       <div class="luz-dropdown__menu" id="account-menu" popover>
        <ul class="luz-dropdown__list"><li><a class="luz-dropdown__item" href="logout/">Sign out</a></li></ul>
       </div>
      </div>
     </div>
    </div>
   </header>
   <main class="luz-dashboard" id="main-content" tabindex="-1">
    <div class="luz-dashboard__head"><h1 class="luz-dashboard__title">…</h1></div>
    <ul class="o-grid o-grid--auto">
     <li class="luz-card luz-dashboard__panel"><h2 class="luz-card__title">…</h2><p class="luz-card__body">…</p></li>
     <li class="luz-card luz-dashboard__panel luz-dashboard__panel--wide">
      <h2 class="luz-card__title">…</h2>
      <div class="luz-table-wrap" role="region" aria-label="…" tabindex="0">
       <table class="luz-table">
        <thead><tr><th scope="col">…</th><th scope="col">…</th></tr></thead>
        <tbody><tr><td data-label="…">…</td><td data-label="…">…</td></tr></tbody>
       </table>
      </div>
     </li>
    </ul>
   </main>
  </div>
 </div>
</body>
```

### JavaScript

An app that needs a script to work (it computes or fetches in the browser) has one module, `app.js`, linked with `<script type="module" src="app.js"></script>` after LUZ's scripts, with relative paths so it works from any folder (GitHub Pages too). Keep the state in one object and draw the page from it. Build new elements with `createElement` and `textContent`, never `innerHTML` with data. Use LUZ's elements as they are: a `button` acts, a `form` sends, a `details` folds, a `dialog` asks. The page keeps its heading, its text and its form without the script, and says in a `<noscript>` what does not work without it and why. A second module only past about 300 lines.
