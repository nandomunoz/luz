# button-icon-only

A square button with only an icon, named by hidden text; aria-pressed when it is on or off.

```html
<button class="luz-btn luz-btn--ghost luz-btn--icon" type="button">
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14"/></svg>
  <span class="u-sr-only">Add</span>
</button>

<!-- On or off: your script changes aria-pressed, never the name -->
<button class="luz-btn luz-btn--ghost luz-btn--icon" type="button" aria-pressed="true">
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 4l2.5 5.1 5.5 .8-4 3.9 1 5.6-5-2.7-5 2.7 1-5.6-4-3.9 5.5-.8z"/></svg>
  <span class="u-sr-only">Favourite</span>
</button>
```
