# faq

Questions and answers.

Needs `components/faq.css` of catalog.

```html
<luz-faq>
  <h2 class="luz-faq__title">Questions about renting a bike</h2>
  <p class="luz-faq__lead">What to know before you pick up your bike.</p>
  <nav class="luz-faq__nav" aria-label="In this FAQ">
    <ul>
      <li><a href="#booking">Booking and pickup</a></li>
      <li><a href="#road">On the road</a></li>
    </ul>
  </nav>
  <section class="luz-faq__group" aria-labelledby="booking">
    <h3 class="luz-faq__group-title" id="booking">Booking and pickup</h3>
    <details class="luz-faq__item">
      <summary class="luz-faq__question">Can I cancel a booking?</summary>
      <div class="luz-faq__answer" id="faq-cancel">
        <p>Yes, free of charge until 24 hours before pickup.</p>
      </div>
    </details>
    <details class="luz-faq__item">
      <summary class="luz-faq__question">What do I need to bring?</summary>
      <div class="luz-faq__answer" id="faq-bring">
        <p>Bring a photo ID and the confirmation e-mail.</p>
      </div>
    </details>
  </section>
  <section class="luz-faq__group" aria-labelledby="road">
    <h3 class="luz-faq__group-title" id="road">On the road</h3>
    …
  </section>
  <p class="luz-faq__more">Not here? <a href="/contact/">Write to the shop</a></p>
</luz-faq>
```
