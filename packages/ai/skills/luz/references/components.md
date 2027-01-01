# Components to copy

The pieces a page is built from, as LUZ documents them. This file is the index: open the file of a piece only when the page needs it, `references/components/<id>.md`, and copy its block, changing its words, never its classes. A piece that is not here is the plain HTML element, with no class, and a class of your own in the project's own CSS, outside any layer, for its look (R5). A piece of catalog needs its stylesheet linked after core: the starter page links the ones of its kind, and the file of the piece names it.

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

## Tokens

A site's own CSS reads these names, outside any layer, and never a value typed again. The values are LUZ's: never redefine one in a page.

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
