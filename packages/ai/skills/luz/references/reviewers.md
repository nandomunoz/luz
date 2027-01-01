# What to review, and who does it

Go through each list on the page the check cannot see. If you have a helper for a review, give it the list and the files; if you have none, do it yourself, in this order. The check never replaces a list: it reads source files, not names, labels or the language of a page.

## Structure and accessibility

- Every page has `lang`, one `h1`, landmarks (`header`, `main`, `footer`, and `nav` when there is navigation) and a skip link that reaches `main`.
- Native elements do the job (`button`, `a`, `dialog`, `details`, `form`, `table`). ARIA only where no element does it.
- Every image has `alt` text that says what it shows, or `alt=""` when it is decoration.
- Every control has a visible label. The current page has `aria-current="page"` in the navigation.
- The page works without JavaScript. A tool that cannot (it computes in the browser) keeps its heading, text and form readable without it, and says in a `<noscript>` what does not work and why. A state class such as `is-active` is set by LUZ's scripts and never typed.

## Design

The points of `references/done.md`, with the page in front of you or its HTML:

- The result or the product is the first thing the eye finds, and the setup comes second.
- One primary action per view, named by its verb; the other actions are secondary, outline or ghost.
- Labels of one to three words; more than seven controls are grouped or folded; the defaults give a result.
- No sidebar under four destinations; no sideways scroll at 390 px; the result one tap away on a phone.
- Every action answers where the person acted; empty, loading and error states have words.

## Style

- Colours, spacing, type and radii come from tokens (`var(--luz-…)`), never from literal values. No `style` attribute.
- The project's own CSS goes outside any layer: it wins over every layer of LUZ. A project that already has layers keeps them, after `luz`. A `display` of its own also wins over `hidden`: leave that state out with `:not([hidden])`.
- No other CSS framework.

## Content

- No "…" is left in the page: `site new` printed how many there were.
- The title, the description and the names are the person's, not placeholders.

- The starter page loads LUZ from a CDN. Tell the person that this sends their visitors' IP addresses to it, and that installing from npm and serving the files themselves avoids it.

## Legal pages (the person decides, a lawyer confirms)

- Who publishes the site: a name, an address and a way to contact them, in the footer or a page linked from it. Some countries require it for a business: ask the person to check.
- A form or any data you collect: who is responsible, what for and who receives it, next to the form. Ask the person to check what the law of their country requires.
- Anything the page stores in the browser or loads from another origin: say what it is, and ask the person whether it needs a notice or consent. Do not write a cookie banner, a privacy policy or a legal notice on your own.
- Say that none of this is legal advice and that you did not check it.

## What nobody here can verify

Say it to the person: whether the labels and the alt text are right, the contrast of their own colours, and how a screen reader reads the page.
