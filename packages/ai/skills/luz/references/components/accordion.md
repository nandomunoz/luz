# accordion

Sections the reader opens one at a time: options that are rarely changed.

```html
<div class="luz-accordion">
  <details name="faq" open>
    <summary><span>What is a design token?</span><svg class="luz-accordion__end" data-luz-flip aria-hidden="true">…</svg><svg class="luz-accordion__down" aria-hidden="true">…</svg></summary>
    <p>A named value that components read.</p>
  </details>
  <details name="faq">
    <summary><span>Does it need JavaScript?</span><svg class="luz-accordion__end" data-luz-flip aria-hidden="true">…</svg><svg class="luz-accordion__down" aria-hidden="true">…</svg></summary>
    <p>No.</p>
  </details>
</div>
```
