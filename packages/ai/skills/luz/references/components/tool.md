# tool

A page that is a tool: the settings and the result, side by side when both fit.

Needs `components/tool.css` of catalog.

```html
<div class="luz-tool">
  <form class="luz-tool__settings o-stack" aria-labelledby="settings-title">
    <h2 id="settings-title">Settings</h2>
    <div class="o-grid o-grid--split">
      <div class="luz-field">
        <label class="luz-field__label" for="country">Country</label>
        <select class="luz-select" id="country">…</select>
      </div>
      <div class="luz-field">
        <label class="luz-field__label" for="rows">Rows</label>
        <input class="luz-input" id="rows" type="number" value="20" min="1" max="1000">
      </div>
    </div>
    <details>
      <summary>More options</summary>
      <fieldset class="luz-fieldset">…</fieldset>
    </details>
  </form>
  <section class="luz-tool__result o-stack" aria-labelledby="result-title">
    <div class="o-row">
      <h2 id="result-title">Result</h2>
      <button class="luz-btn luz-btn--primary" type="button">Download CSV</button>
      <button class="luz-btn luz-btn--ghost" type="button">Copy</button>
    </div>
    <p role="status">20 rows for Spain</p>
    <div class="luz-table-wrap" role="region" aria-label="Rows made" tabindex="0">
      <table class="luz-table">…</table>
    </div>
  </section>
</div>
```
