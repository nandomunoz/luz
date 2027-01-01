# Components to copy

The pieces a page is built from, as LUZ documents them. This file is the index: open the file of a piece only when the page needs it, `references/components/<id>.md`, and copy its block, changing its words, never its classes. A piece that is not here is the plain HTML element, with no class, and a class of your own in `@layer site` for its look (R5). A piece of catalog needs its stylesheet linked after core: the starter page links the ones of its kind, and the file of the piece names it.

## Layout

- `objects-page`: A page: the header, the main content in a centred column, the footer.
- `objects-shell`: An app: a sidebar and the main area. Only with four destinations or more.
- `objects-actions`: Two columns that stack on a phone, and a row of two or three actions.
- `objects-grid`: As many equal columns as fit, none narrower than 16rem.
- `objects-list`: A list of cards laid out as a grid.
- `objects-media`: An icon or a picture next to its text.

## Forms

- `text`: A text field: label, control, help text and error.
- `email`: An e-mail address.
- `number`: A number, with its unit in the label.
- `date`: A date.
- `textarea`: A text of several lines.
- `range`: A value on a scale, with its output.

## Choices

- `select`: One option of a list longer than five.
- `checkbox`: Several options of a short list, in a group.
- `radio`: One option of two to five, all visible.
- `switch`: A setting that takes effect at once.

## Groups of fields

- `fieldset`: Related fields under one legend.

## Actions

- `button`: The one main action of the view: primary. The others are secondary, outline or ghost.
- `button-link`: A link that looks like a button: it goes somewhere, it does not act.
- `button-icon-only`: A square button with only an icon, named by hidden text; aria-pressed when it is on or off.
- `dropdown`: A menu of actions behind one button.
- `copy`: Copies a text, and says it did.

## Content

- `card`: One item of a set: a title, a short text, an action.
- `table`: Rows and columns of data, with a horizontal scroll inside its wrapper.
- `table-sort`: A table the reader sorts by a column.
- `accordion`: Sections the reader opens one at a time: options that are rarely changed.
- `tabs`: Two to five views of the same thing, one at a time.
- `code-block`: A block of code or of generated text.
- `figure`: A picture, a chart or a code sample with its caption.
- `prose`: Running text written elsewhere (Markdown, a CMS).
- `tag`: A short label of a category.
- `badge`: A count or a status next to a name.

## Feedback

- `alert`: A message that stays: a result, a warning, an error of the whole form.
- `toast`: A short message after an action, that goes away. The module `@luz-ds/core/toast` shows it: `showToast(message)`.
- `progress`: How far a task has gone.
- `meter`: A measure within a known range.
- `modal`: A question that must be answered before going on. Rarely the right choice.

## Navigation

- `breadcrumb`: Where the page is in a tree of three levels or more.
- `pagination`: The pages of a long list.
- `skip-link`: The first link of every page, to the main content.

## Catalog: the parts of a page

- `site-header`: The header of a site: the name and its links.
- `navbar`: The links of the header, folded behind a button on a phone.
- `hero`: The top of a landing page: the headline, the benefit, one action.
- `section`: A section of a landing page with its title.
- `stat`: A figure and what it counts.
- `page-header`: The title and the lead of an inner page.
- `faq`: Questions and answers.
- `site-footer`: The footer of a site.

## Catalog: apps

- `sidebar`: The navigation of an app with four views or more.
- `app-bar`: The bar at the top of an app: the product and the account.
- `dashboard`: Panels of figures and data.
- `tool`: A page that is a tool: the settings and the result, side by side when both fit.
- `bar-list`: Named values compared as bars.

## By need

What a person needs, other names for it in brackets, the class or the element LUZ has for it, the stylesheet of catalog when it is a piece of catalog, and its page, under `https://luzds.com/docs/`. Look here before you write a piece of your own.

- sections that open and close, such as rarely used options (collapse, disclosure): `.luz-accordion`, components/accordion/
- a message that stays on the page, such as an error, a warning or a result (callout, message box): `.luz-alert`, components/alert/
- the initials or the photo of a person (profile picture, initials): `.luz-avatar`, components/avatar/
- a tinted block from edge to edge: `.luz-band`, components/band/
- a trail that says where the page is in the site (trail): `.luz-breadcrumb`, components/breadcrumb/
- a button, or a link that looks like one: `.luz-btn`, components/button/
- a button for deleting or another action with no way back: `.luz-btn--danger`, components/button/#variants
- an icon-only button, as in a toolbar, also one that stays pressed: `.luz-btn--icon`, components/button/#variants
- a box for one item, such as a product or a plan: `.luz-card`, components/card/
- a block of code or of text to copy: `.luz-code-block`, components/code/
- a word of code inside a sentence: `.luz-code-inline`, components/code/#variants
- a button for dark mode (dark mode, mode switcher, light and dark): `<luz-theme-mode>`, components/theme-mode/
- a button that copies a text to the clipboard (clipboard): `.luz-copy-btn`, components/copy-button/
- a menu of actions behind a button (menu): `.luz-dropdown`, components/dropdown/
- a picture or a chart with its caption (caption): `.luz-figure`, components/figure/
- the name of a button that shows only an icon: `.u-sr-only`, components/icons/#markup
- an icon beside a text: `.luz-btn`, components/icons/#markup
- a picture that keeps its proportions, such as 1:1 or 16:9 (aspect ratio): `.luz-image`, components/image/
- a date, an author and a reading time in one line: `.luz-meta`, components/meta/
- a list of facts, each with its label, as names and values: `.luz-meta--facts`, components/meta/#variants
- a gauge, a measure inside a known range: `.luz-meter`, components/meter/
- a confirmation before deleting something (dialog, popup): `.luz-modal`, components/modal/
- a dialog, modal or popup over the page (dialog, popup): `.luz-modal`, components/modal/
- the numbered pages of a long list (page numbers): `.luz-pagination`, components/pagination/
- a video or audio player: `.luz-player`, components/player/
- a progress bar for an upload or a task (loader, loading bar): `.luz-progress`, components/progress/
- styles for text that comes from Markdown or a CMS (markdown, rich text, typography): `.luz-prose`, components/prose/
- a link that jumps to the main content from the keyboard (skip to content): `.luz-skip-link`, components/skip-link/
- a table of data (data table, data grid): `.luz-table`, components/table/
- a column of amounts or other figures, aligned to compare them (data table, data grid): `.luz-table__numeric`, components/table/#variants
- a table that scrolls sideways on a phone (data table, data grid): `.luz-table-wrap`, components/table/#markup
- rows the reader can sort by a column (data table, data grid): `.luz-table`, components/table/#sorting
- tabs, a few views of the same thing: `.luz-tabs`, components/tabs/
- a label, chip or pill for a category or a status (chip, pill, label, status): `.luz-tag`, components/tag/
- a badge, a small count beside a name (chip, pill, label, status): `.luz-badge`, components/tag/#variants
- a toast or snackbar, a short message after an action (snackbar, notification): `.luz-toast`, components/toast/
- a toast that a script opens and closes (snackbar, notification): `.luz-toast`, components/toast/#markup
- a hint that shows on hover and focus (hint): `.luz-tooltip`, components/tooltip/
- a text field (input, text, password, textarea): `.luz-field`, components/form-inputs/#text
- a text field of several lines (input, text, password, textarea): `.luz-input--textarea`, components/form-inputs/#textarea
- a password field (input, text, password, textarea): `.luz-field`, components/form-inputs/#password
- a search field (input, text, password, textarea): `.luz-field`, components/form-inputs/#search
- a field for an e-mail, a phone number or a web address (email, tel, telephone, url, address): `.luz-field`, components/form-addresses/#email
- a date picker or a time picker (date, time, datetime, month, week): `.luz-field`, components/form-dates/#date
- a file field, to upload or choose a file (number, range, slider, file, upload, file input, color picker): `<input type="file">`, components/form-other/#file
- a slider (number, range, slider, file, upload, file input, color picker): `<input type="range">`, components/form-other/#range
- a field for a number or an amount (number, range, slider, file, upload, file input, color picker): `<input type="number">`, components/form-other/#number
- a color picker (number, range, slider, file, upload, file input, color picker): `<input type="color">`, components/form-other/#color
- a checkbox, or a group of them (checkbox, radio, switch, toggle, select): `.luz-check-item`, components/form-choice/#checkbox
- a select all box, which can be mixed (checkbox, radio, switch, toggle, select): `.luz-check-item`, components/form-choice/#checkbox
- one option out of a few, as radio buttons (checkbox, radio, switch, toggle, select): `.luz-check-group`, components/form-choice/#radio
- a switch that turns a setting on and off (checkbox, radio, switch, toggle, select): `.luz-toggle`, components/form-choice/#switch
- a select, a list of options that opens (checkbox, radio, switch, toggle, select): `.luz-select`, components/form-choice/#select
- the result of a calculation beside its fields (output, gauge): `.luz-output`, components/form-values/#output
- a label, a help text and an error for a field (label, hint, helper, error, fieldset, legend): `.luz-field`, components/form-field-parts/#label
- a group of fields with one title (label, hint, helper, error, fieldset, legend): `<fieldset>`, components/form-field-parts/#fieldset
- a grid that fills itself with as many columns as fit (grid, flex, columns, stack, container, auto-fit): `.o-grid--auto`, components/layout/#objects-grid
- a row of things that wraps (grid, flex, columns, stack, container, auto-fit): `.o-row`, components/layout/#objects-reference
- things one under the other with the same gap (grid, flex, columns, stack, container, auto-fit): `.o-stack`, components/layout/#objects-reference
- a centered column for the content of a page (grid, flex, columns, stack, container, auto-fit): `.o-container`, components/layout/#objects-reference
- two columns that become one on a phone (grid, flex, columns, stack, container, auto-fit): `.o-grid--split`, components/layout/#objects-actions
- an icon or a picture beside its text (grid, flex, columns, stack, container, auto-fit): `.o-media`, components/layout/#objects-reference
- a row of buttons at the end of a form or a dialog (grid, flex, columns, stack, container, auto-fit): `.o-actions`, components/layout/#objects-actions
- a header that stays at the top while the page scrolls (grid, flex, columns, stack, container, auto-fit): `.o-sticky`, components/layout/#objects-reference
- text only for a screen reader, visually hidden (visually hidden, sr-only, screen reader only, ellipsis): `.u-sr-only`, components/utilities/
- a long text cut with an ellipsis (visually hidden, sr-only, screen reader only, ellipsis): `.u-truncate`, components/utilities/
- the top bar of an app, with the account menu (top bar, app bar, account menu, user menu): `.luz-app-bar`, `components/app-bar.css`, catalog/app-bar/
- the header of a site, with its name and its links (top bar, header, publication): `.luz-site-header`, `components/site-header.css`, catalog/site-header/
- the front page header of a newspaper (newspaper, front page, top): `.luz-masthead`, `components/masthead.css`, catalog/masthead/
- a language switch (language, translation, locale, i18n, hreflang): `<luz-lang-switch>`, `components/lang-switch.css`, catalog/lang-switch/
- a navigation bar that folds behind a menu button on a phone (nav bar, navigation bar): `.luz-navbar`, `components/navbar.css`, catalog/navbar/
- a side menu that becomes a drawer on a phone (drawer, side navigation): `.luz-sidebar`, `components/sidebar.css`, catalog/sidebar/
- a menu of links inside the header (dropdown menu, navigation menu, mega menu, nested navigation): `<luz-submenu>`, `components/submenu.css`, catalog/submenu/
- a bar of links at the bottom of a phone screen (bottom navigation, bottom bar, mobile navigation, app navigation, thumb zone): `.luz-tabbar`, `components/tabbar.css`, catalog/tabbar/
- the title, the author and the date of an article: `.luz-article-header`, `components/article-header.css`, catalog/article-header/
- a title and one sentence at the top of an inner page: `.luz-page-header`, `components/page-header.css`, catalog/page-header/
- the top of a landing page, with its title and its main action (jumbotron, splash, intro): `.luz-hero`, `components/hero.css`, catalog/hero/
- the footer of a site (footer): `.luz-site-footer`, `components/site-footer.css`, catalog/site-footer/
- a section of a landing page, with its title and room around it (rhythm, page background, gradient): `.luz-section`, `components/section.css`, catalog/section/
- a page with the settings on one side and the result on the other (generator, converter, calculator, settings and result, two columns, sidebar layout): `.luz-tool`, `components/tool.css`, catalog/tool/
- frequently asked questions (frequently asked questions, questions and answers, help center, expandable answers): `<luz-faq>`, `components/faq.css`, catalog/faq/
- a big figure with its label, a KPI (KPI, metric, big number): `.luz-stat`, `components/stat.css`, catalog/stat/
- a table of contents for a long article: `.luz-toc`, `components/article.css`, catalog/toc/
- a command in a terminal window, with a copy button: `.luz-terminal`, `components/terminal.css`, catalog/terminal/
- dated events in order, a history (history, events, roadmap): `<luz-timeline>`, `components/timeline.css`, catalog/timeline/
- the list of posts of a blog (blog, posts, articles, archive, search results, cards): `.luz-post-list`, `components/post-list.css`, catalog/post-list/
- a YouTube video or a map that loads only when it is asked for (video, iframe, third-party player, facade, lite embed, privacy, consent): `<luz-embed>`, `components/embed.css`, catalog/embed/
- links to social networks, with their icons (social media, profiles, follow, RSS feed): `.luz-social`, `components/social.css`, catalog/social/
- a row of logos of customers or sponsors (logo cloud, logo wall, built with, customers, sponsors, partners): `<luz-showcase>`, `components/showcase.css`, catalog/showcase/
- a line of logos or phrases that moves (ticker, scrolling text, news ticker, logo wall): `<luz-marquee>`, `components/marquee.css`, catalog/marquee/
- a segmented control, or filters as chips (segmented control, filter chips, radio group, toggle group, option picker, pills, view switch): `.luz-choice`, `components/choice.css`, catalog/choice/
- a dashboard, panels of figures and charts (panels, widgets, overview, cards grid): `.luz-dashboard`, `components/dashboard.css`, catalog/dashboard/
- a line chart, an area chart or a sparkline (line chart, area chart, sparkline, svg, data visualization, trend): `<luz-chart>`, `components/chart.css`, catalog/chart/
- a few values compared as horizontal bars: `.luz-bar-list`, `components/bar-list.css`, catalog/bar-list/
- a few values compared as columns, a bar chart (bar chart): `.luz-column-chart`, `components/column-chart.css`, catalog/column-chart/
- the parts of a total in one bar: `.luz-stacked-bar`, `components/stacked-bar.css`, catalog/stacked-bar/
- a calendar or a grid colored by how much: `.luz-heat-map`, `components/heat-map.css`, catalog/heat-map/
- a percentage of a goal, or a donut of shares (donut chart, pie chart): `.luz-ring`, `components/ring.css`, catalog/ring/
- colors that change with the time of day (time of day, dawn, sunset, hour, clock, automatic dark mode): `<luz-theme-time>`, `components/theme-time.css`, catalog/theme-time/
- a notice at the top of every page, such as a sale or planned maintenance (notice, announcement bar, top bar, maintenance message): `<luz-announcement>`, `components/announcement.css`, catalog/announcement/
- a cookie banner (cookie banner, GDPR, ePrivacy, privacy, tracking consent): `<luz-cookie-consent>`, `components/cookie-consent.css`, catalog/cookie-consent/
- a search for the whole site: `<luz-search>`, `components/search.css`, catalog/search/
- a fade from one page to the next (view transition, cross-document, fade, navigation, animation, reduced motion): `components/page-transition.css`, catalog/page-transition/
- what to do beside what not to do (dos and donts, good and bad, guidance, guideline, comparison): `.luz-do-dont`, `components/do-dont.css`, catalog/do-dont/
- a live example with its code under it (preview, code sample, demo, specimen, frame, width): `.luz-example`, `components/example.css`, catalog/example/
- when a page was last updated, and a link to edit it (last updated, edit this page, report a problem, small print): `.luz-page-footer`, `components/page-footer.css`, catalog/page-footer/
- the title and the summary of a documentation page (title, lead, eyebrow, chips, page top): `.luz-doc-header`, `components/doc-header.css`, catalog/doc-header/
- links to the previous and the next page (previous, next, page links, sequence): `.luz-pager`, `components/pager.css`, catalog/pager/
- an "on this page" list that follows the scroll (on this page, sticky, scroll spy, toc, section list): `.luz-page-rail`, `components/page-rail.css`, catalog/page-rail/
- the three columns of a documentation site (three columns, documentation page, page grid, measure, line length): `.luz-docs-layout`, `components/docs-layout.css`, catalog/docs-layout/

## Tokens

A site's own CSS reads these names, in the layer `site`, and never a value typed again. The values are LUZ's: never redefine one in a page.

- Space (gaps, padding, margins): `--luz-space-3xs`, `--luz-space-2xs`, `--luz-space-xs`, `--luz-space-sm`, `--luz-space-md`, `--luz-space-lg`, `--luz-space-xl`, `--luz-space-2xl`, `--luz-space-3xl`, `--luz-space-4xl`
- Type sizes: `--luz-text-xs`, `--luz-text-sm`, `--luz-text-md`, `--luz-text-base`, `--luz-text-lg`, `--luz-text-xl`, `--luz-text-2xl`, `--luz-text-3xl`, `--luz-text-4xl`
- Fonts: `--luz-font-sans`, `--luz-font-serif`, `--luz-font-mono`, `--luz-font-heading`, `--luz-font-body`, `--luz-font-ui`
- Text colours: `--luz-text-body`, `--luz-text-primary`, `--luz-text-secondary`, `--luz-text-muted`, `--luz-text-disabled`, `--luz-text-on-fill`
- Surfaces and lines: `--luz-surface-page`, `--luz-surface`, `--luz-surface-hover`, `--luz-surface-pressed`, `--luz-surface-muted`, `--luz-surface-strong`, `--luz-surface-media`, `--luz-divider`, `--luz-outline`, `--luz-input-bg`, `--luz-input-border`
- Brand: `--luz-brand-primary`, `--luz-brand-hover`, `--luz-brand-active`, `--luz-brand-subtle`, `--luz-brand-fill`, `--luz-brand-fill-hover`, `--luz-brand-fill-active`
- States: `--luz-color-success`, `--luz-color-success-bg`, `--luz-color-danger`, `--luz-color-danger-bg`, `--luz-color-danger-fill`, `--luz-color-warning`, `--luz-color-warning-accent`, `--luz-color-warning-bg`, `--luz-color-info`, `--luz-color-info-bg`, `--luz-color-teal`, `--luz-color-teal-bg`, `--luz-color-purple`, `--luz-color-purple-bg`, `--luz-color-code`
- Radius, shadow and focus: `--luz-radius-none`, `--luz-radius-sm`, `--luz-radius-md`, `--luz-radius-full`, `--luz-shadow-sm`, `--luz-shadow-md`, `--luz-shadow-lg`, `--luz-shadow-icon`, `--luz-focus-ring`
- Sizes of controls: `--luz-control-sm`, `--luz-control-md`, `--luz-control-lg`, `--luz-control-xl`
- Motion: `--luz-duration-instant`, `--luz-duration-fast`, `--luz-duration-base`, `--luz-duration-slow`, `--luz-duration-slower`, `--luz-duration-lazy`, `--luz-easing-standard`, `--luz-easing-enter`, `--luz-easing-exit`, `--luz-easing-spring`, `--luz-easing-linear`
- Charts: `--luz-chart-1`, `--luz-chart-2`, `--luz-chart-3`, `--luz-chart-4`, `--luz-chart-5`, `--luz-chart-6`, `--luz-chart-track`, `--luz-chart-grid`
