# Models: commercial

One card per model, the same fields in each. **Income potential** is an indication (low, medium or high), not a forecast, never an amount. **Signals in the repo** use the words of `luz-ai money scan` (`kinds`, `dependencies`, `funding`, `files`) or say what the person answers. The fees are in [platforms.md](platforms.md).

For a product that is not open source, or the commercial side of one that is. What is scarce now that code is cheap to write: own data, the whole workflow (integrations, security, operations), knowledge of a sector, trust, a measurable result, distribution, compliance and support. A thin interface over a third party's API, with no data or integration of its own, is easy to copy: say so.

### Subscription software (per seat or in tiers)

- **What it is**: access to hosted software for a monthly or yearly fee, per user or per plan.
- **Fits**: a product used all the time that solves a recurring problem of companies or professionals.
- **Needs**: hosting, accounts, recurring billing, support, backups.
- **Effort**: high; a service to run every day.
- **Income potential**: medium to high; recurring.
- **Risks**: churn, support costs, one channel of acquisition.
- **Signals in the repo**: kind `web-app`, accounts and roles in the code; `dependencies.payments` says it may already charge. A `library` or `cli` does not fit.
- **First step**: a plans table and the billing webhook that turns an account on or off.

### Free plan or free trial

- **What it is**: two ways in: a free plan forever, with limits, or full access for a limited time.
- **Fits**: a free plan when a free user costs almost nothing and spreads the word; a trial when the value shows in days and each user costs.
- **Needs**: measurable limits (projects, seats, usage) and a clear moment to pay.
- **Effort**: medium.
- **Income potential**: none by itself; it shapes the conversion of a subscription or of usage pricing.
- **Risks**: a free plan too generous; support for users who never pay.
- **Signals in the repo**: limits or quotas in the code, feature flags, usage metrics. Each user costing expensive compute (AI, video) argues for a trial.
- **First step**: one file of limits per plan, read at one point of the code.

### Usage-based pricing

- **What it is**: a price per unit used (requests, minutes, GB, documents), with or without a base fee.
- **Fits**: infrastructure, APIs, AI products, anything with a variable cost per customer.
- **Needs**: exact metering, usage billing, alerts and spending caps.
- **Effort**: high.
- **Income potential**: medium to high; recurring and variable.
- **Risks**: unpredictable income, surprise bills and disputes, abuse.
- **Signals in the repo**: kind `api` or `web-app`, counters per API key, job queues, a paid external API (`dependencies.paidApis`); `dependencies.payments` says it may already charge.
- **First step**: a table of usage events (customer, metric, quantity, date) sent to the gateway's usage billing.

### Pay-once licence

- **What it is**: one payment for a version or for use forever, sometimes with paid upgrades.
- **Fits**: desktop or self-hosted apps with no server cost for the seller.
- **Needs**: delivery of binaries or code, licence keys, an upgrade policy.
- **Effort**: medium.
- **Income potential**: low to medium; once.
- **Risks**: no recurring income to pay for maintenance; a "lifetime" deal with server costs ends in losses.
- **Signals in the repo**: kind `cli` or a desktop app that runs on the customer's machine, with no backend of its own. `dependencies.paidApis` counts against it; `dependencies.payments` says it may already charge.
- **First step**: an offline licence check (a signature with a public key) and a one-time product at a merchant of record.

### Enterprise plan (SSO, SLA, self-hosted licence)

- **What it is**: a top tier with what corporate buyers ask for: SSO, audit logs, an SLA, an invoice and a contract, self-hosting.
- **Fits**: a product whose customers are already medium or large companies.
- **Needs**: security documentation, a contract, support with response times.
- **Effort**: high; long sales and contractual promises.
- **Income potential**: high; recurring (yearly contracts).
- **Risks**: a few customers carry the income; the SLA binds.
- **Signals in the repo**: issues asking for SSO, audit logs or self-hosting; `SECURITY.md`.
- **First step**: an enterprise page with a contact form, and `SECURITY.md` with the disclosure process.

### API as a product

- **What it is**: the product is a paid API (data, conversion, AI, verification), per plan or per use.
- **Fits**: someone with data, a model or a process hard to reproduce.
- **Needs**: keys, limits, documentation, a status page, versioning.
- **Effort**: medium to high; availability is the product.
- **Income potential**: medium; recurring.
- **Risks**: easy to copy without own data; abuse; dependence on a third-party source.
- **Signals in the repo**: kind `api`, an SDK, no interface; a `library` that wraps an expensive computation.
- **First step**: a published `openapi.yaml` and API keys with a quota per plan.

### Extensions, plugins and apps in a store

- **What it is**: selling inside another platform's ecosystem; the store charges and keeps a commission.
- **Fits**: someone who knows a platform well and a gap its users have.
- **Needs**: a developer account, the store's review, its policies and its billing.
- **Effort**: medium; the store brings the audience.
- **Income potential**: low to high, by store; recurring if a subscription.
- **Risks**: changes of commission or policy, removal, total dependence on the platform; the platform may ship the feature itself.
- **Signals in the repo**: kind `extension`.
- **First step**: the store's manifest and its billing API. The Chrome Web Store and the VS Code Marketplace have no billing of their own, so a licence goes through a gateway of your own.

### Templates, themes, UI kits and components

- **What it is**: ready code or design sold with a commercial licence, usually once.
- **Fits**: authors of a framework, design system or library with an audience.
- **Needs**: visible quality, a clear licence (seats, projects), delivery (a zip, a private repository, a private registry).
- **Effort**: medium.
- **Income potential**: medium; once, with peaks at each launch.
- **Risks**: copying, support, eating into the free part.
- **Signals in the repo**: kinds `ui` or `library`, docs and examples, requests for more examples.
- **First step**: a commercial licence text from a lawyer (never drafted by you) and access to a private repository after payment.

### Courses and books

- **What it is**: packaged training (video, text, exercises), paid once or for access.
- **Fits**: someone with authority on a subject and a mailing list.
- **Needs**: content, a delivery platform, a refund policy.
- **Effort**: high to make, low after.
- **Income potential**: medium; once, at launches.
- **Risks**: it ages with the technology; no audience, no sales.
- **Signals in the repo**: long docs, tutorials, repeated questions in issues, talks by the author.
- **First step**: a waiting-list page with an email form, before making anything.

### Paid newsletter, community or membership

- **What it is**: a subscription to regular content or to a private space (forum, chat, sessions).
- **Fits**: someone who publishes regularly and has loyal readers.
- **Needs**: a steady rhythm, a platform that charges, moderation.
- **Effort**: high and continuous; the product is the author's time.
- **Income potential**: low to medium; recurring.
- **Risks**: burnout, churn, dependence on the platform.
- **Signals in the repo**: an active blog or changelog, a busy forum or chat, an existing mailing list.
- **First step**: a free subscription form and one paid tier on a publishing platform.

### Advertising

- **What it is**: payment per impression or click of ads on the site or the docs.
- **Fits**: sites with much traffic from a precise audience.
- **Needs**: a minimum of traffic, a visible slot, a privacy policy and consent if the ad tracks.
- **Effort**: low.
- **Income potential**: low; recurring, in proportion to traffic.
- **Risks**: page weight, privacy, ad blockers, the image of the product.
- **Signals in the repo**: a docs site with analytics and much traffic. Principles of privacy or lightness count against it.
- **First step**: a publisher application to an ethical developer ad network, and one ad slot in the docs template.

### Affiliate links and sponsored content

- **What it is**: a commission on referred sales, or a fixed payment for a mention in a newsletter, the README or the docs.
- **Fits**: projects whose audience already follows their recommendations (hosting, domains, services).
- **Needs**: a measurable audience, and advertising marked as such.
- **Effort**: low (affiliate) to medium (selling sponsorships).
- **Income potential**: low to medium.
- **Risks**: lost trust; the legal duty to mark advertising.
- **Signals in the repo**: deployment guides that name providers, a newsletter with subscribers.
- **First step**: a sponsor or advertise page with audience figures and prices the person sets.

### Two-sided marketplace

- **What it is**: connecting buyers and sellers and keeping a commission per transaction.
- **Fits**: products with a third-party ecosystem (plugins, templates, professionals).
- **Needs**: enough people on both sides, split payments, dispute handling, the reporting duties of a platform operator.
- **Effort**: high.
- **Income potential**: medium to high; recurring.
- **Risks**: the cold start, disintermediation, fraud, reporting duties (DAC7 in the EU).
- **Signals in the repo**: a plugin or theme system with outside authors, a directory of extensions.
- **First step**: a public directory of third-party extensions; split payments come later.

### Selling data or access to data

- **What it is**: licensing a dataset, or paid access to aggregated data through an API.
- **Fits**: someone who produces their own data, not personal, with value to others.
- **Needs**: ownership of the data, a legal basis, real anonymisation.
- **Effort**: medium.
- **Income potential**: low to medium.
- **Risks**: data protection law if any data is personal, the terms of the sources, harm to reputation. Selling users' data without a legal basis is not an option.
- **Signals in the repo**: scrapers, versioned datasets, telemetry. User data or restrictive data licences count against it.
- **First step**: `DATA-LICENSE.md` and an inventory of fields that marks the personal ones.

### Services: consulting, custom work, productised services, training

- **What it is**: selling time or a closed result: consulting by the hour, custom development, fixed packages (an audit, a migration), support with response times, training for companies.
- **Fits**: authors with recognised knowledge and a few high-value users. It fits open source too.
- **Needs**: availability, a contract, invoicing to companies.
- **Effort**: low to start, high to sustain; it does not scale without hiring.
- **Income potential**: medium to high; once or recurring.
- **Risks**: it takes time from the product; a few customers; unpaid invoices.
- **Signals in the repo**: issues from companies asking for integration help, one expert maintainer, software hard to deploy.
- **First step**: a services page with two or three fixed packages, each with a scope and a price the person sets.

### Managed services

- **What it is**: running the customer's tool or infrastructure for a fee: installation, upgrades, backups, monitoring.
- **Fits**: someone who knows software that is hard to run and is used by companies with no technical team.
- **Needs**: operating procedures, secure access to other people's systems, a contract with a scope and times.
- **Effort**: high and continuous; on call.
- **Income potential**: medium; recurring.
- **Risks**: responsibility for other people's systems; it grows with hours, not with customers.
- **Signals in the repo**: a long deployment guide, `docker-compose.yml`, backup and upgrade scripts, repeated installation issues.
- **First step**: `SUPPORT.md` or a page that says what the service includes and what it does not.

### Mass-market consumer app

- **What it is**: a product for the general public paid by ads, in-app purchases or a cheap subscription.
- **Fits**: teams with a budget for acquisition; rarely one person.
- **Needs**: a large volume of users, app stores, analytics, support at scale.
- **Effort**: high.
- **Income potential**: low per user; it depends on volume.
- **Risks**: acquisition costs more than the income; store commissions and rules.
- **Signals in the repo**: a mobile app or a game with no business customers. For one person or a small team, list it under "does not fit", with the reason.
- **First step**: none until the demand is checked (see the roadmap of [report.md](report.md)).
