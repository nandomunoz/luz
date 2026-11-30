# Components to copy

The markup of the pieces a page is built from, as LUZ documents them. Copy a block and change its words, never its classes. A piece that is not here is written as the plain HTML element, with no class: LUZ styles it (R5). A piece of catalog needs its stylesheet linked after core: the starter page links the ones of its kind, and the line under each block names the file.

## Layout

### objects-page

A page: the header, the main content in a centred column, the footer.

```html
<body>
  <a class="luz-skip-link" href="#main-content">Skip to main content</a>
  <div class="o-page">
    <header class="o-sticky">
      <div class="o-container o-container--inline o-row">…</div>
    </header>
    <main id="main-content" class="o-container o-stack" tabindex="-1">…</main>
    <footer>
      <div class="o-container o-container--inline o-row">…</div>
    </footer>
  </div>
</body>
```

### objects-shell

An app: a sidebar and the main area. Only with four destinations or more.

Needs `components/sidebar.css` of catalog.

```html
<body class="o-shell">
  <nav class="luz-sidebar" aria-label="Main">…</nav>
  <main class="o-main" id="main-content">
    <div class="o-container">…</div>
  </main>
  <footer>…</footer>
</body>
```

### objects-actions

Two columns that stack on a phone, and a row of two or three actions.

```html
<section class="o-grid o-grid--split">
  <div class="o-stack">
    <h1>…</h1>
    <div class="o-actions">
      <a class="luz-btn luz-btn--primary" href="/register/">Register now</a>
      <a class="luz-btn luz-btn--outline" href="/programme/">See the programme</a>
    </div>
  </div>
  <div class="luz-image">…</div>
</section>

<!-- two columns only when each gets 24 rem -->
<section class="o-grid o-grid--split hero">…</section>
<style>.hero { --luz-grid-min: 24rem; }</style>
```

### objects-grid

As many equal columns as fit, none narrower than 16rem.

```html
<!-- as many columns as fit, each at least 16 rem -->
<div class="o-grid o-grid--auto">…cards…</div>

<!-- at least 12 rem: set the property in your own CSS -->
<div class="o-grid o-grid--auto gallery">…</div>
<style>.gallery { --luz-grid-min: 12rem; }</style>

<!-- three columns above 768 px, one below -->
<div class="o-grid o-grid--3">…</div>
```

### objects-list

A list of cards laid out as a grid.

```html
<ul class="o-grid o-grid--auto">
  <li class="luz-card">…</li>
  <li class="luz-card">…</li>
</ul>
```

### objects-media

An icon or a picture next to its text.

```html
<div class="o-media">
  <span class="luz-avatar luz-avatar--md" aria-hidden="true">AB</span>
  <div class="o-media__body">
    <p>Ana Belén</p>
  </div>
</div>
```

## Forms

### text

A text field: label, control, help text and error.

```html
<div class="luz-field">
  <label class="luz-field__label" for="name">Project name</label>
  <input class="luz-input" id="name" type="text" aria-describedby="name-hint">
  <div class="luz-field__helper" id="name-hint">Shown on the dashboard.</div>
</div>
```

### email

An e-mail address.

```html
<div class="luz-field">
  <label class="luz-field__label" for="email">Email</label>
  <input class="luz-input" id="email" type="email" autocomplete="email" required aria-describedby="email-hint">
  <div class="luz-field__helper" id="email-hint">We send your receipt here.</div>
</div>
```

### number

A number, with its unit in the label.

```html
<div class="luz-field">
  <label class="luz-field__label" for="number">Quantity</label>
  <input class="luz-input" id="number" type="number" min="1" max="10" step="1" value="1" aria-describedby="number-hint">
  <div class="luz-field__helper" id="number-hint">From 1 to 10.</div>
</div>
```

### date

A date.

```html
<div class="luz-field">
  <label class="luz-field__label" for="date">Start date</label>
  <input class="luz-input" id="date" type="date" min="2026-01-01" max="2026-12-31" aria-describedby="date-hint">
  <div class="luz-field__helper" id="date-hint">Pick a day in 2026.</div>
</div>
```

### textarea

A text of several lines.

```html
<div class="luz-field">
  <label class="luz-field__label" for="textarea">Message</label>
  <textarea class="luz-input luz-input--textarea" id="textarea" rows="4" maxlength="500" aria-describedby="textarea-hint"></textarea>
  <div class="luz-field__helper" id="textarea-hint">Up to 500 characters.</div>
</div>
```

### range

A value on a scale, with its output.

```html
<div class="luz-field">
  <label class="luz-field__label" for="volume">Volume <output class="luz-output" id="volume-out" for="volume">50</output></label>
  <input class="luz-input" id="volume" type="range" min="0" max="100" value="50">
</div>
```

## Choices

### select

One option of a list longer than five.

```html
<div class="luz-field">
  <label class="luz-field__label" for="country">Country</label>
  <select class="luz-select" id="country" name="country">
    <option value="">Select a country</option>
    <option value="de">Germany</option>
    <option value="es">Spain</option>
  </select>
</div>
```

### checkbox

Several options of a short list, in a group.

```html
<div class="luz-check-group" role="group" aria-labelledby="notify-label">
  <div class="luz-check-item"><input type="checkbox" id="notify-email" checked><label for="notify-email">Email</label></div>
  <div class="luz-check-item"><input type="checkbox" id="notify-push"><label for="notify-push">Push</label></div>
</div>
```

### radio

One option of two to five, all visible.

```html
<fieldset class="luz-fieldset">
  <legend>Plan</legend>
  <div class="luz-check-group">
    <div class="luz-check-item"><input type="radio" name="plan" id="plan-free" checked><label for="plan-free">Free</label></div>
    <div class="luz-check-item"><input type="radio" name="plan" id="plan-team"><label for="plan-team">Team</label></div>
  </div>
</fieldset>
```

### switch

A setting that takes effect at once.

```html
<label class="luz-toggle">
  <input class="luz-toggle__input" type="checkbox" role="switch">
  <span class="luz-toggle__track" aria-hidden="true"><span class="luz-toggle__thumb"></span></span>
  <span class="luz-toggle__label">Weekly digest</span>
</label>
```

## Groups of fields

### fieldset

Related fields under one legend.

```html
<fieldset class="luz-fieldset">
  <legend>Shipping address</legend>
  <div class="luz-field">
    <label class="luz-field__label" for="street">Street</label>
    <input class="luz-input" id="street" type="text">
  </div>
  <div class="luz-field">
    <label class="luz-field__label" for="city">City</label>
    <input class="luz-input" id="city" type="text">
  </div>
</fieldset>
```

## Actions

### button

The one main action of the view: primary. The others are secondary, outline or ghost.

```html
<button class="luz-btn luz-btn--primary" type="button">Save changes</button>
```

### button-link

A link that looks like a button: it goes somewhere, it does not act.

```html
<a class="luz-btn luz-btn--outline" href="/pricing/">See the plans</a>
```

### dropdown

A menu of actions behind one button.

```html
<div class="luz-dropdown">
  <button class="luz-btn luz-btn--secondary" type="button" popovertarget="project-actions">Actions</button>
  <div class="luz-dropdown__menu" id="project-actions" popover>
    <ul class="luz-dropdown__list">
      <li><a class="luz-dropdown__item" href="/project/edit/">Edit</a></li>
      <li><button class="luz-dropdown__item" type="button">Duplicate</button></li>
      <li><hr class="luz-dropdown__separator"></li>
      <li><button class="luz-dropdown__item luz-dropdown__item--danger" type="button">Delete project</button></li>
    </ul>
  </div>
</div>
```

### copy

Copies a text, and says it did.

```html
<code class="luz-code-inline">npm install @luz-ds/core</code>
<button class="luz-copy-btn" type="button" data-copy="npm install @luz-ds/core" aria-label="Copy the install command">Copy</button>
```

## Content

### card

One item of a set: a title, a short text, an action.

```html
<article class="luz-card">
  <h3 class="luz-card__title">Database</h3>
  <p class="luz-card__body">48 active connections.</p>
</article>
```

### table

Rows and columns of data, with a horizontal scroll inside its wrapper.

```html
<div class="luz-table-wrap" role="region" aria-label="Invoices" tabindex="0">
  <table class="luz-table">
    <caption>Invoices</caption>
    <thead>
      <tr><th scope="col">Number</th><th scope="col">Date</th><th scope="col">Amount (€)</th></tr>
    </thead>
    <tbody>
      <tr><td data-label="Number">INV-0042</td><td data-label="Date">1 Oct 2026</td><td data-label="Amount (€)">120.00</td></tr>
    </tbody>
  </table>
</div>
```

### table-sort

A table the reader sorts by a column.

```html
<table class="luz-table" id="routes">
  <caption>Parcels per route</caption>
  <thead>
    <tr>
      <!-- With a link: it sorts on the server without JavaScript -->
      <th scope="col" data-luz-sort><a href="?sort=route#routes">Route</a></th>
      <!-- Plain text: the script makes it a button -->
      <th scope="col" class="luz-table__numeric" data-luz-sort>Parcels</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td data-label="Route">Sevilla to Madrid</td>
      <td class="luz-table__numeric" data-label="Parcels" data-sort-value="1204">1,204</td>
    </tr>
  </tbody>
</table>
```

### accordion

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

### tabs

Two to five views of the same thing, one at a time.

```html
<nav class="luz-tabs" aria-label="Project">
  <a class="luz-tab" href="#project-summary">Summary</a>
  <a class="luz-tab" href="#project-settings">Settings</a>
</nav>
<div class="luz-tabpanel" id="project-summary">…</div>
<div class="luz-tabpanel" id="project-settings">…</div>
```

### code-block

A block of code or of generated text.

```html
<pre class="luz-code-block" data-lang="css" tabindex="0" role="region" aria-label="Panel styles"><code>.panel {
  color: var(--luz-text-primary);
}</code></pre>
```

### figure

A picture, a chart or a code sample with its caption.

```html
<figure class="luz-figure">
  <div class="luz-figure__media">
    <img src="requests.png" width="640" height="192" alt="Bar chart: requests rise every day, from 1,200 on Monday to 3,400 on Saturday.">
  </div>
  <figcaption class="luz-figure__caption">Requests per day, last six days.</figcaption>
</figure>
```

### prose

Running text written elsewhere (Markdown, a CMS).

```html
<div class="luz-prose">
  <!-- What the editor or the Markdown writes, as it is -->
  <p>Since March 2016, a group of volunteers has read the tide gauge…</p>
  <h2 id="method">How the readings were taken</h2>
  <p>…</p>
  <ul class="wp-block-list">
    <li>…</li>
  </ul>
  <figure>
    <img src="gauge.jpg" width="1200" height="800" alt="The tide gauge in the port, a post marked in centimetres">
    <figcaption>The gauge at low tide.</figcaption>
  </figure>
</div>
```

### tag

A short label of a category.

```html
<span class="luz-tag luz-tag--green luz-tag--dot">Running</span>
```

### badge

A count or a status next to a name.

```html
<a href="/inbox/">Inbox <span class="luz-badge luz-badge--primary">3</span><span class="u-sr-only"> unread</span></a>
```

## Feedback

### alert

A message that stays: a result, a warning, an error of the whole form.

```html
<div class="luz-alert luz-alert--warning">
  <div class="luz-alert__icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20">…</svg></div>
  <div>
    <div class="luz-alert__title">Warning</div>
    <div class="luz-alert__body">Storage is almost full.</div>
  </div>
</div>
```

### toast

A short message after an action, that goes away.

```html
<div role="status">
  <div class="luz-toast">
    <div class="luz-toast__content">
      <div class="luz-toast__kind">Saved</div>
      <div class="luz-toast__msg">Draft saved.</div>
    </div>
    <button class="luz-toast__close" type="button" aria-label="Dismiss notification">×</button>
  </div>
</div>
```

### progress

How far a task has gone.

```html
<label for="upload">Uploading report.pdf</label>
<progress class="luz-progress" id="upload" value="25" max="100">25%</progress>
```

### meter

A measure within a known range.

```html
<label for="storage">Storage used, 6 of 10 GB</label>
<meter class="luz-meter" id="storage" value="6" min="0" max="10">6 of 10 GB</meter>
```

### modal

A question that must be answered before going on. Rarely the right choice.

```html
<button class="luz-btn luz-btn--primary" type="button" commandfor="rename" command="show-modal">Rename project</button>

<dialog class="luz-modal" id="rename" aria-labelledby="rename-title">
  <div class="luz-modal__header">
    <button class="luz-modal__close" type="button" commandfor="rename" command="close" aria-label="Close dialog">×</button>
    <h2 class="luz-modal__title" id="rename-title">Rename project</h2>
  </div>
  <form method="dialog">
    <div class="luz-modal__body">
      <div class="luz-field">
        <label class="luz-field__label" for="rename-name">New name</label>
        <input class="luz-input" id="rename-name" type="text" autofocus>
      </div>
    </div>
    <div class="luz-modal__footer">
      <button class="luz-btn luz-btn--ghost" type="button" commandfor="rename" command="close">Cancel</button>
      <button class="luz-btn luz-btn--primary" value="rename">Rename project</button>
    </div>
  </form>
</dialog>
```

## Navigation

### breadcrumb

Where the page is in a tree of three levels or more.

```html
<nav aria-label="Breadcrumb">
  <ol class="luz-breadcrumb">
    <li><a class="luz-breadcrumb__item" href="/">Home</a></li>
    <li><a class="luz-breadcrumb__item" href="/settings/">Settings</a></li>
    <li><span class="luz-breadcrumb__item" aria-current="page">Billing</span></li>
  </ol>
</nav>
```

### pagination

The pages of a long list.

```html
<nav aria-label="Pagination">
  <ul class="luz-pagination">
    <li><a class="luz-pagination__link" href="/blog/?page=1" rel="prev">Previous</a></li>
    <li><a class="luz-pagination__link" href="/blog/?page=1" aria-label="Page 1">1</a></li>
    <li><a class="luz-pagination__link" href="/blog/?page=2" aria-label="Page 2" aria-current="page">2</a></li>
    <li><a class="luz-pagination__link" href="/blog/?page=3" aria-label="Page 3">3</a></li>
    <li><a class="luz-pagination__link" href="/blog/?page=3" rel="next">Next</a></li>
  </ul>
</nav>
```

### skip-link

The first link of every page, to the main content.

```html
<body>
  <a class="luz-skip-link" href="#main-content">Skip to main content</a>
  <header class="o-sticky">…</header>
  <main id="main-content" tabindex="-1">…</main>
</body>
```

## Catalog: the parts of a page

### site-header

The header of a site: the name and its links.

Needs `components/navbar.css` and `components/sidebar.css` and `components/site-header.css` of catalog.

```html
<header class="luz-site-header o-sticky">
  <div class="o-container o-container--inline o-row">
    <button class="luz-nav-toggle" type="button" popovertarget="site-nav" aria-label="Menu">
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M4 12h16M4 18h16"/></g></svg>
    </button>
    <a class="luz-site-header__brand" href="/">Acme Summit</a>
    <nav class="luz-navbar" id="site-nav" aria-label="Main" popover>
      <ul class="luz-navbar__list">
        <li><a class="luz-navbar__link" href="/programme/" aria-current="page">Programme</a></li>
        <li><a class="luz-navbar__link" href="/speakers/">Speakers</a></li>
        <li><a class="luz-navbar__link" href="/tickets/">Tickets</a></li>
      </ul>
    </nav>
    <div class="o-row luz-site-header__actions">
      <a class="luz-btn luz-btn--ghost" href="/account/">Log in</a>
    </div>
  </div>
</header>
```

### navbar

The links of the header, folded behind a button on a phone.

Needs `components/navbar.css` and `components/sidebar.css` of catalog.

```html
<header class="o-sticky">
  <div class="o-container o-container--inline o-row">
    <button class="luz-nav-toggle" type="button" popovertarget="site-nav" aria-label="Menu">
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M4 12h16M4 18h16"/></g></svg>
    </button>
    <a href="/">Acme</a>
    <nav class="luz-navbar" id="site-nav" aria-label="Main" popover>
      <ul class="luz-navbar__list">
        <li><a class="luz-navbar__link" href="/products/" aria-current="page">Products</a></li>
        <li><a class="luz-navbar__link" href="/pricing/">Pricing</a></li>
        <li><a class="luz-navbar__link" href="/support/">Support</a></li>
      </ul>
    </nav>
  </div>
</header>
```

### hero

The top of a landing page: the headline, the benefit, one action.

Needs `components/hero.css` of catalog.

```html
<section class="luz-hero o-grid o-grid--split" aria-labelledby="hero-title">
  <div class="luz-hero__copy">
    <p class="luz-hero__eyebrow">12 and 13 May 2027 · Seville</p>
    <h1 class="luz-hero__title" id="hero-title">Acme Summit 2027</h1>
    <p class="luz-hero__lead">Two days of talks and workshops for retail teams.</p>
    <div class="o-actions">
      <a class="luz-btn luz-btn--primary" href="#register">Register</a>
      <a class="luz-btn luz-btn--outline" href="#programme">See the programme</a>
    </div>
  </div>
  <div class="luz-hero__media">
    <div class="luz-image luz-image--4x3">
      <img src="/img/venue-1280.jpg" width="1280" height="960" alt="The main hall, full, before the opening talk" fetchpriority="high" decoding="async">
    </div>
  </div>
</section>
```

### section

A section of a landing page with its title.

Needs `components/glow.css` and `components/main.css` and `components/section.css` of catalog.

```html
<body class="o-page luz-glow">
  <a class="luz-skip-link" href="#main-content">Skip to content</a>
  <!-- the header -->
  <main id="main-content" class="o-container o-stack luz-main" tabindex="-1">
    <!-- the hero -->
    <section class="o-stack luz-section" aria-labelledby="programme-title">
      <h2 id="programme-title">Programme</h2>
      <p>Twelve talks and six workshops over two days.</p>
    </section>
    <section class="o-stack luz-section luz-band" aria-labelledby="last-seats-title">
      <h2 id="last-seats-title">Registration closes on 30 April</h2>
      <div class="o-actions">
        <a class="luz-btn luz-btn--primary" href="#register">Register now</a>
      </div>
    </section>
  </main>
  <!-- the footer -->
</body>
```

### stat

A figure and what it counts.

Needs `components/section.css` and `components/stat.css` of catalog.

```html
<ul class="o-grid o-grid--3">
  <li>
    <div class="luz-stat">
      <p class="luz-stat__value">4,000+</p>
      <p class="luz-stat__label">teams on the platform</p>
    </div>
  </li>
  <!-- one li for each stat; a card is a li.luz-card -->
</ul>
```

### page-header

The title and the lead of an inner page.

Needs `components/page-header.css` of catalog.

```html
<div class="luz-page-header">
  <h1 class="luz-page-header__title">About the Review</h1>
  <p class="luz-page-header__lead">An independent paper for Vejer and the coast, paid for by its readers.</p>
</div>
```

### faq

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

### site-footer

The footer of a site.

Needs `components/site-footer.css` of catalog.

```html
<footer class="luz-site-footer">
  <div class="o-container o-container--inline o-row">
    <p>Acme Inc. · MIT licence</p>
    <nav class="o-actions" aria-label="Links">
      <a class="luz-btn luz-btn--ghost luz-btn--sm" href="/status/">Service status</a>
      <a class="luz-btn luz-btn--ghost luz-btn--sm" href="/accessibility/">Accessibility statement</a>
    </nav>
  </div>
</footer>
```

## Catalog: apps

### sidebar

The navigation of an app with four views or more.

Needs `components/sidebar.css` of catalog.

```html
<header>
  <button class="luz-nav-toggle" type="button" popovertarget="site-nav" aria-label="Menu">
    <span class="luz-nav-toggle__bar"></span>
    <span class="luz-nav-toggle__bar"></span>
    <span class="luz-nav-toggle__bar"></span>
  </button>
</header>

<nav class="luz-sidebar" id="site-nav" popover aria-label="Main">
  <div class="luz-sidebar__section">
    <div class="luz-sidebar__section-label">Account</div>
    <a class="luz-sidebar__link is-active" href="/profile/" aria-current="page">Profile</a>
    <a class="luz-sidebar__link" href="/billing/">Billing</a>
  </div>
</nav>
```

### app-bar

The bar at the top of an app: the product and the account.

Needs `components/app-bar.css` and `components/dashboard.css` and `components/sidebar.css` of catalog.

```html
<div class="o-shell">
  <nav class="luz-sidebar" id="app-nav" aria-label="Main" popover>…</nav>
  <div class="o-main">
    <header class="luz-app-bar o-sticky">
      <div class="o-row">
        <button class="luz-nav-toggle" type="button" popovertarget="app-nav" aria-label="Menu">
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M4 12h16M4 18h16"/></g></svg>
        </button>
        <p class="luz-app-bar__product">Bodega</p>
        <div class="o-row luz-app-bar__actions">
          <luz-search>…</luz-search>
          <div class="luz-dropdown">
            <button class="luz-btn luz-btn--ghost luz-app-bar__account" type="button" popovertarget="account-menu"><span class="luz-avatar luz-avatar--sm">AM</span> <span class="luz-app-bar__account-name">Ana Martín</span></button>
            <div class="luz-dropdown__menu" id="account-menu" popover>
              <ul class="luz-dropdown__list">
                <li><a class="luz-dropdown__item" href="/account/">Account settings</a></li>
                <li><a class="luz-dropdown__item" href="/logout/">Sign out</a></li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </header>
    <main class="luz-dashboard" id="main-content" tabindex="-1">…</main>
  </div>
</div>
```

### dashboard

Panels of figures and data.

Needs `components/dashboard.css` of catalog.

```html
<main class="luz-dashboard" id="main-content" tabindex="-1">
  <div class="luz-dashboard__head">
    <h1 class="luz-dashboard__title">Overview</h1>
    <div class="o-actions">
      <a class="luz-btn luz-btn--primary" href="/reports/new/">New report</a>
      <a class="luz-btn luz-btn--secondary" href="/export/">Export data</a>
    </div>
  </div>
  <ul class="o-grid o-grid--auto">
    <li class="luz-card luz-dashboard__panel luz-dashboard__panel--wide">
      <h2 class="luz-card__title">Sales this month</h2>
      <p class="luz-card__body">…</p>
    </li>
    <li class="luz-card luz-dashboard__panel">
      <h2 class="luz-card__title">Stock alerts</h2>
      <p class="luz-card__body">…</p>
    </li>
  </ul>
</main>
```

### tool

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

### bar-list

Named values compared as bars.

Needs `components/bar-list.css` of catalog.

```html
<figure class="luz-bar-list">
  <ul class="luz-bar-list__rows">
    <li class="luz-bar-list__row">
      <span class="luz-bar-list__name">Sevilla to Madrid</span>
      <span class="luz-bar-list__figure">1,204</span>
      <meter class="luz-bar-list__meter" max="1500" value="1204" aria-hidden="true">1,204 of 1,500</meter>
    </li>
  </ul>
  <figcaption>Parcels per route, this week</figcaption>
</figure>
```

## Tokens

A site's own CSS reads these names, in the layer `site`, and never a value typed again. The values are LUZ's: never redefine one in a page.

- Space (gaps, padding, margins): `--luz-space-3xs`, `--luz-space-2xs`, `--luz-space-xs`, `--luz-space-sm`, `--luz-space-md`, `--luz-space-lg`, `--luz-space-xl`, `--luz-space-2xl`, `--luz-space-3xl`, `--luz-space-4xl`
- Type sizes: `--luz-text-xs`, `--luz-text-sm`, `--luz-text-md`, `--luz-text-base`, `--luz-text-lg`, `--luz-text-xl`, `--luz-text-2xl`, `--luz-text-3xl`, `--luz-text-4xl`
- Fonts: `--luz-font-sans`, `--luz-font-serif`, `--luz-font-mono`, `--luz-font-heading`, `--luz-font-body`
- Text colours: `--luz-text-body`, `--luz-text-primary`, `--luz-text-secondary`, `--luz-text-muted`, `--luz-text-disabled`, `--luz-text-on-fill`
- Surfaces and lines: `--luz-surface-page`, `--luz-surface`, `--luz-surface-hover`, `--luz-surface-pressed`, `--luz-surface-muted`, `--luz-surface-strong`, `--luz-surface-media`, `--luz-divider`, `--luz-outline`, `--luz-input-bg`, `--luz-input-border`
- Brand: `--luz-brand-primary`, `--luz-brand-hover`, `--luz-brand-active`, `--luz-brand-subtle`, `--luz-brand-fill`, `--luz-brand-fill-hover`, `--luz-brand-fill-active`
- States: `--luz-color-success`, `--luz-color-success-bg`, `--luz-color-danger`, `--luz-color-danger-bg`, `--luz-color-danger-fill`, `--luz-color-warning`, `--luz-color-warning-accent`, `--luz-color-warning-bg`, `--luz-color-info`, `--luz-color-info-bg`, `--luz-color-teal`, `--luz-color-teal-bg`, `--luz-color-purple`, `--luz-color-purple-bg`, `--luz-color-code`
- Radius, shadow and focus: `--luz-radius-none`, `--luz-radius-sm`, `--luz-radius-md`, `--luz-radius-full`, `--luz-shadow-sm`, `--luz-shadow-md`, `--luz-shadow-lg`, `--luz-shadow-icon`, `--luz-focus-ring`
- Sizes of controls: `--luz-control-sm`, `--luz-control-md`, `--luz-control-lg`, `--luz-control-xl`
- Motion: `--luz-duration-instant`, `--luz-duration-fast`, `--luz-duration-base`, `--luz-duration-slow`, `--luz-duration-slower`, `--luz-duration-lazy`, `--luz-easing-standard`, `--luz-easing-enter`, `--luz-easing-exit`, `--luz-easing-spring`, `--luz-easing-linear`
- Charts: `--luz-chart-1`, `--luz-chart-2`, `--luz-chart-3`, `--luz-chart-4`, `--luz-chart-5`, `--luz-chart-6`, `--luz-chart-track`, `--luz-chart-grid`
