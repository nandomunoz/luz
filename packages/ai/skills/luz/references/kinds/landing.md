## The kind of site: a landing page

A landing page presents one thing (a product, an event, a person) and leads the visitor to one action. Ask:

1. The type, which decides the hero. A landing with an integrated service starts from the sample page that works, `assets/examples/landing-service/` (its `index.html.tpl`, written as `index.html`, and `app.js`): copy both into the site and change every word. A standard landing leads to a step that happens later (buy, book, request a quote, sign up): the hero is a headline, the benefit and one button. A landing with an integrated service is the product used in the page (a converter, a calculator): the hero is the tool, and the button says its verb. If the person cannot say, ask: can a visitor get the real result on this page, in under a minute, with no account and no payment? Yes is an integrated service.
2. The sections, in reading order. Offer: hero, features, stats, programme, speakers, pricing, testimonials, call to action, sign-up form, footer; the hero and the footer are recommended.
3. The one main action: what the button says and where it goes.
4. The header: the name only, or the name with links and the colour mode switcher.
5. Any form, and where its data goes. LUZ styles the form; it does not send it.

If the page has a form, prices, comments, accounts or a script from another origin, ask the person what a lawyer should review (the list is in `references/reviewers.md`, "Legal pages"); write no legal text yourself.

Write nothing the person did not give you: no review, rating, client logo, usage counter, price or privacy claim. Where a landing page would show social proof, show facts the page can prove: figures about the product itself, its limits, and what it does with the visitor's data, said first ("When there is no social proof" in `references/design.md`). A mock-up may carry sample content only when it is marked as sample. What must be found or cited (the title, the headline, the offer) is text in the HTML, never painted by a script.

Start from this skeleton. `luz-nav-toggle` needs `components/sidebar.css`.

The skeleton of the page is `assets/templates/landing.html.tpl`: `site new --kind landing` writes it, and you fill it in.
