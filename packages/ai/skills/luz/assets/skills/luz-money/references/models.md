# Models

One card per model, the same fields in each. **Income** is low, medium or high, never an amount. **Signals in the repo** are what the scan (`luz-ai money scan`) or the files show for or against a model. A case is named only with its primary source; the fees are in [platforms.md](platforms.md).

## Open source

These hang on the code being open. Most can be combined: one recurring (sponsors, hosted, open core) with one occasional (a grant, consulting).

### Individual donations and sponsorship

- **What it is**: voluntary payments, monthly or once, from users to the maintainer or the project.
- **Fits**: projects with many individual users and a visible maintainer.
- **Needs**: an account on a platform, a way to receive income in the person's country, a public profile.
- **Effort**: low; a file and a profile.
- **Income**: low; recurring or once.
- **Risks**: unpredictable; donors may expect attention; the tax treatment of a gift with nothing in return is unclear.
- **Signals in the repo**: many stars and dependents, one author with most commits, no `.github/FUNDING.yml`. The licence does not matter.
- **First step**: `.github/FUNDING.yml` with the valid keys; suggest the `funding` field of `package.json`.

### Corporate sponsorship in tiers

- **What it is**: companies pay a monthly fee for visibility (a logo in the README, the site or the docs), in tiers.
- **Fits**: projects with a developer audience and a docs site with traffic.
- **Needs**: measured traffic, a sponsor page with tiers and what each gets, a way to invoice companies.
- **Effort**: medium; sponsors have to be found and renewed.
- **Income**: medium; recurring.
- **Risks**: a few sponsors carry everything; a logo is an advertising service (an invoice and its tax); a sponsor may seem to steer the roadmap.
- **Signals in the repo**: a docs site of its own, `SPONSORS.md` or `BACKERS.md`, company dependents, high downloads.
- **First step**: `SPONSORS.md` or a sponsor page with tiers, and a logo section in the README.
- **Case**: Vue.js lists tiers from 5 to 2,000 USD a month, paid through GitHub Sponsors or Open Collective (vuejs.org/sponsor).

### Paid support and consulting

- **What it is**: hours, support contracts with response times, training or custom work on the project.
- **Fits**: projects used in production by companies, with a hard integration.
- **Needs**: availability, a standard contract, a way to invoice.
- **Effort**: high; it sells time and does not scale.
- **Income**: medium to high; once (consulting) or recurring (a contract).
- **Risks**: it takes time from maintenance; it stops when the person stops; response times one person cannot keep.
- **Signals in the repo**: issues opened by company employees, repeated integration questions, no `SUPPORT.md`.
- **First step**: `SUPPORT.md` that keeps community help and paid help apart, with a contact.
- **Case**: commercial support for curl is sold through wolfSSL, where its author works (curl.se/support.html).

### Open core

- **What it is**: an open core and extra features (enterprise, scale, administration) under a commercial licence.
- **Fits**: infrastructure and tools with a natural line between one person's use and a company's.
- **Needs**: the rights to all the paid code, a stable line between editions, licence keys and private distribution.
- **Effort**: high; two products and a sales relationship.
- **Income**: high; recurring.
- **Risks**: the community resents what is left out; a fork may rebuild the paid part; pull requests that compete with the paid edition get refused.
- **Signals in the repo**: plugins or extensions, issues asking for SSO, audit logs or multi-tenancy, company users. A small library with no "company" surface fits badly.
- **First step**: a separate folder or private repository (`ee/`) with its own licence.
- **Case**: Sidekiq sells Pro and Enterprise editions over an LGPL edition (sidekiq.org).

### Hosted service of the project

- **What it is**: the author runs the software as a service for a subscription; the code stays open to self-host.
- **Fits**: whole applications that are costly to run (analytics, databases, a CMS).
- **Needs**: infrastructure, billing, support, data protection, operations every day.
- **Effort**: high.
- **Income**: high; recurring.
- **Risks**: a bigger provider can host the same code (why some moved to AGPL or to source-available licences); fixed costs; responsibility for customer data.
- **Signals in the repo**: `Dockerfile`, `docker-compose.yml`, a self-hosting guide, a database. A library, a stylesheet or components do not fit.
- **First step**: check the licence (AGPL if network reciprocity matters) and link a pricing page from the README.
- **Case**: Plausible Analytics reported 1 million USD of annual recurring revenue in June 2022, after moving from MIT to AGPL in 2020 (plausible.io/blog/open-source-saas).

### Dual licence (copyleft and commercial)

- **What it is**: the same code under a free copyleft licence and under a commercial licence for whoever cannot comply.
- **Fits**: libraries and engines embedded in proprietary products.
- **Needs**: the rights to all the code (a CLA that grants relicensing), a commercial licence text, a way to sign contracts.
- **Effort**: medium; the cost is legal and commercial.
- **Income**: medium to high.
- **Risks**: copyleft lowers adoption; a CLA slows contributions; it sells nothing when users comply easily.
- **Signals in the repo**: GPL or AGPL, a CLA, few outside authors. With MIT or Apache there is nothing to sell: say so.
- **First step**: the copyleft licence, `LICENSE-COMMERCIAL.md` with a contact, and the CLA in `CONTRIBUTING.md` (see [license-change.md](license-change.md)).
- **Case**: Qt is offered under LGPL or GPL and under a commercial licence (qt.io/licensing).

### Source-available or delayed open source (BUSL, FSL, SSPL)

- **What it is**: public code under a licence that forbids competing or sets conditions the OSI does not accept. It is not open source. BUSL and FSL turn into an open licence after a delay.
- **Fits**: companies that live from their hosted service and fear a reseller.
- **Needs**: the rights to all the code; accepting that it stops being open source.
- **Effort**: medium; the change is legal, the cost in community is high.
- **Income**: none by itself; it protects another model.
- **Risks**: forks (OpenTofu, Valkey); exclusion from distributions and from funds that require an OSI licence; lost trust.
- **Signals in the repo**: a hosted service of its own and a CLA. Many contributors without a CLA rule it out.
- **First step**: nothing in the licence before the authors are listed with `git shortlog -sne` (see [license-change.md](license-change.md)).

### Paid extras around the code

- **What it is**: products that are not the code: pro components or templates, courses, books, advanced docs, videos.
- **Fits**: frameworks, design systems and tools with many users who build on them.
- **Needs**: an audience, a finished product, a shop that handles taxes, a licence for the extra.
- **Effort**: medium to high; a second product to keep.
- **Income**: medium to high; once (or recurring as a subscription).
- **Risks**: copying; content ages with each major version; tax on digital sales to consumers.
- **Signals in the repo**: a permissive licence, long docs, examples or templates in the repository, issues asking for "an example of X".
- **First step**: a payment link (a merchant of record) from the README and the docs site.
- **Case**: Adam Wathan wrote on 2 August 2020 that Tailwind UI, paid components over the MIT Tailwind CSS, was about to pass 2 million USD (adamwathan.me).

### Sponsorware and early access

- **What it is**: a new project stays private for sponsors until it reaches a number of them; then it opens.
- **Fits**: authors with an audience who ship small tools often.
- **Needs**: an audience, a private repository, automatic access for sponsors.
- **Effort**: medium; it needs new things to ship.
- **Income**: medium; recurring while there is something new.
- **Risks**: sponsors leave when it opens; it can read as a paywall.
- **Signals in the repo**: an author with several popular repositories and an active sponsor profile. One mature project does not fit.
- **First step**: a sponsor tier that gives access to a private repository.
- **Case**: Caleb Porzio reported 112,680 USD a year on GitHub Sponsors in June 2020 with this method (calebporzio.com).

### Bounties on issues

- **What it is**: someone puts money on an issue and whoever solves it collects.
- **Fits**: projects with well-bounded issues and users ready to pay for a feature.
- **Needs**: issues with acceptance criteria, a platform that still operates, review by the maintainer.
- **Effort**: medium; the maintainer reviews for free.
- **Income**: low; once.
- **Risks**: low-quality pull requests made to collect; disputes; platforms that closed with money inside. Check that the platform still operates before naming it (see platforms.md).
- **Signals in the repo**: issues labelled `help wanted` with many reactions; issue templates with criteria.
- **First step**: a `bounty` label and a policy in `CONTRIBUTING.md` before choosing a platform.

### Grants and public funding

- **What it is**: funds that pay a work plan with milestones.
- **Fits**: infrastructure, security, standards, privacy; projects of public interest.
- **Needs**: a written proposal, an OSI licence, verifiable milestones, a way to invoice or sign.
- **Effort**: medium; writing and reporting.
- **Income**: medium; once.
- **Risks**: long delays; it does not pay maintenance forever; calls close.
- **Signals in the repo**: an OSI licence, a public roadmap, use as a dependency of infrastructure, open security issues.
- **First step**: `ROADMAP.md` with milestones that can be budgeted. The programmes are in platforms.md.

### Foundations and fiscal hosts

- **What it is**: an entity that receives the money, invoices and pays expenses for the project. Not an income: the infrastructure to be paid without a company.
- **Fits**: projects with several maintainers or no legal person.
- **Needs**: an open licence and activity; some hosts require the repository in an organisation, not a personal account.
- **Effort**: low to medium.
- **Income**: none of its own; it keeps a fee.
- **Risks**: the money belongs to the collective, not to the person, who is paid as an expense or an invoice.
- **Signals in the repo**: a GitHub organisation, several maintainers, `GOVERNANCE.md`. A personal-account repository does not fit yet.
- **First step**: move the repository to an organisation and add `open_collective:` to `FUNDING.yml`.

### Funding by dependents

- **What it is**: companies share a budget among the projects of their dependency tree, through an intermediary.
- **Fits**: libraries used by many as a dependency, even when nobody sees them.
- **Needs**: a package in a registry, correct funding metadata, a profile on the platform.
- **Effort**: low.
- **Income**: low to medium; recurring and variable.
- **Risks**: it depends on decisions of others; amounts change without notice.
- **Signals in the repo**: many dependents and downloads; no `funding` field.
- **First step**: `thanks_dev:` in `FUNDING.yml`, and suggest the `funding` field of `package.json`.
- **Case**: Sentry gave 750,000 USD to maintainers in 2024, most through thanks.dev (blog.sentry.io).

### Paid maintenance and long-term support

- **What it is**: security and compatibility fixes for versions the project no longer maintains.
- **Fits**: projects with old major versions still deployed in companies.
- **Needs**: old branches that still build, a security process, private distribution of fixes, a contract.
- **Effort**: high.
- **Income**: high; recurring.
- **Risks**: unattractive work; specialised competitors; contractual liability.
- **Signals in the repo**: `v1.x` branches with downloads after their end of life, issues asking for backports, `SECURITY.md` with a table of versions.
- **First step**: `SECURITY.md` with the supported versions and their end of life.

### Merchandise and ads

- **What it is**: shirts, stickers, or ads in the docs.
- **Fits**: projects with a known brand and much traffic.
- **Needs**: a brand, traffic, a print-on-demand shop or an ad network.
- **Effort**: low.
- **Income**: low; usually marginal, more for the community than for the accounts.
- **Risks**: ads clash with privacy and speed; shipping and returns.
- **Signals in the repo**: a logo, a docs site with analytics, an active community. Principles of privacy or lightness in the repository count against ads.
- **First step**: none in the repository until the traffic is measured.

## Commercial

For a product that is not open source, or the commercial side of one that is. What is scarce now that code is cheap to write: own data, the whole workflow (integrations, security, operations), knowledge of a sector, trust, a measurable result, distribution, compliance and support. A thin interface over a third party's API, with no data or integration of its own, is easy to copy: say so.

### Subscription software (per seat or in tiers)

- **What it is**: access to hosted software for a monthly or yearly fee, per user or per plan.
- **Fits**: a product used all the time that solves a recurring problem of companies or professionals.
- **Needs**: hosting, accounts, recurring billing, support, backups.
- **Effort**: high; a service to run every day.
- **Income**: medium to high; recurring.
- **Risks**: churn, support costs, one channel of acquisition.
- **Signals in the repo**: a web app with accounts and a database (`Dockerfile`, migrations, a `User` or `Organization` model), roles. A stateless library or CLI does not fit.
- **First step**: a plans table and the billing webhook that turns an account on or off.
- **Case**: Ghost publishes the revenue and the customers of its hosted plans (ghost.org/about).

### Free plan or free trial

- **What it is**: two ways in: a free plan forever, with limits, or full access for a limited time.
- **Fits**: a free plan when a free user costs almost nothing and spreads the word; a trial when the value shows in days and each user costs.
- **Needs**: measurable limits (projects, seats, usage) and a clear moment to pay.
- **Effort**: medium.
- **Income**: none by itself; it shapes the conversion of a subscription or of usage pricing.
- **Risks**: a free plan too generous; support for users who never pay.
- **Signals in the repo**: limits or quotas in the code, feature flags, usage metrics. Each user costing expensive compute (AI, video) argues for a trial.
- **First step**: one file of limits per plan, read at one point of the code.

### Usage-based pricing

- **What it is**: a price per unit used (requests, minutes, GB, documents), with or without a base fee.
- **Fits**: infrastructure, APIs, AI products, anything with a variable cost per customer.
- **Needs**: exact metering, usage billing, alerts and spending caps.
- **Effort**: high.
- **Income**: medium to high; recurring and variable.
- **Risks**: unpredictable income, surprise bills and disputes, abuse.
- **Signals in the repo**: counters per API key, job queues, a paid external API in the dependencies (`dependencies.paidApis` in the scan).
- **First step**: a table of usage events (customer, metric, quantity, date) sent to the gateway's usage billing.

### Pay-once licence

- **What it is**: one payment for a version or for use forever, sometimes with paid upgrades.
- **Fits**: desktop or self-hosted apps with no server cost for the seller.
- **Needs**: delivery of binaries or code, licence keys, an upgrade policy.
- **Effort**: medium.
- **Income**: low to medium; once.
- **Risks**: no recurring income to pay for maintenance; a "lifetime" deal with server costs ends in losses.
- **Signals in the repo**: it runs on the customer's machine (Electron, Tauri, a binary, a Docker image) with no backend of its own. Paid APIs in the dependencies count against it.
- **First step**: an offline licence check (a signature with a public key) and a one-time product at a merchant of record.
- **Case**: 37signals sold Campfire under ONCE as a one-time purchase and later made it free and open source, which shows the risk too (once.com).

### Enterprise plan (SSO, SLA, self-hosted licence)

- **What it is**: a top tier with what corporate buyers ask for: SSO, audit logs, an SLA, an invoice and a contract, self-hosting.
- **Fits**: a product whose customers are already medium or large companies.
- **Needs**: security documentation, a contract, support with response times.
- **Effort**: high; long sales and contractual promises.
- **Income**: high; recurring (yearly contracts).
- **Risks**: a few customers carry the income; the SLA binds.
- **Signals in the repo**: issues asking for SSO, audit logs or self-hosting; `SECURITY.md`.
- **First step**: an enterprise page with a contact form, and `SECURITY.md` with the disclosure process.

### API as a product

- **What it is**: the product is a paid API (data, conversion, AI, verification), per plan or per use.
- **Fits**: someone with data, a model or a process hard to reproduce.
- **Needs**: keys, limits, documentation, a status page, versioning.
- **Effort**: medium to high; availability is the product.
- **Income**: medium; recurring.
- **Risks**: easy to copy without own data; abuse; dependence on a third-party source.
- **Signals in the repo**: an OpenAPI file, an SDK, no interface; a library that wraps an expensive computation.
- **First step**: a published `openapi.yaml` and API keys with a quota per plan.

### Extensions, plugins and apps in a store

- **What it is**: selling inside another platform's ecosystem; the store charges and keeps a commission.
- **Fits**: someone who knows a platform well and a gap its users have.
- **Needs**: a developer account, the store's review, its policies and its billing.
- **Effort**: medium; the store brings the audience.
- **Income**: low to high, by store; recurring if a subscription.
- **Risks**: changes of commission or policy, removal, total dependence on the platform; the platform may ship the feature itself.
- **Signals in the repo**: a browser `manifest.json`, `plugin.xml`, `shopify.app.toml`, `engines.vscode` in `package.json`.
- **First step**: the store's manifest and its billing API. The Chrome Web Store and the VS Code Marketplace have no billing of their own, so a licence goes through a gateway of your own.

### Templates, themes, UI kits and components

- **What it is**: ready code or design sold with a commercial licence, usually once.
- **Fits**: authors of a framework, design system or library with an audience.
- **Needs**: visible quality, a clear licence (seats, projects), delivery (a zip, a private repository, a private registry).
- **Effort**: medium.
- **Income**: medium; once, with peaks at each launch.
- **Risks**: copying, support, eating into the free part.
- **Signals in the repo**: a UI or CSS library with docs and examples, many stars and downloads, requests for more examples.
- **First step**: `LICENSE-commercial.md` and access to a private repository after payment.

### Courses and books

- **What it is**: packaged training (video, text, exercises), paid once or for access.
- **Fits**: someone with authority on a subject and a mailing list.
- **Needs**: content, a delivery platform, a refund policy.
- **Effort**: high to make, low after.
- **Income**: medium; once, at launches.
- **Risks**: it ages with the technology; no audience, no sales.
- **Signals in the repo**: long docs, tutorials, repeated questions in issues, talks by the author.
- **First step**: a waiting-list page with an email form, before making anything.

### Paid newsletter, community or membership

- **What it is**: a subscription to regular content or to a private space (forum, chat, sessions).
- **Fits**: someone who publishes regularly and has loyal readers.
- **Needs**: a steady rhythm, a platform that charges, moderation.
- **Effort**: high and continuous; the product is the author's time.
- **Income**: low to medium; recurring.
- **Risks**: burnout, churn, dependence on the platform.
- **Signals in the repo**: an active blog or changelog, a busy forum or chat, an existing mailing list.
- **First step**: a free subscription form and one paid tier on a publishing platform.

### Advertising

- **What it is**: payment per impression or click of ads on the site or the docs.
- **Fits**: sites with much traffic from a precise audience.
- **Needs**: a minimum of traffic, a visible slot, a privacy policy and consent if the ad tracks.
- **Effort**: low.
- **Income**: low; recurring, in proportion to traffic.
- **Risks**: page weight, privacy, ad blockers, the image of the product.
- **Signals in the repo**: a docs site with analytics and much traffic. Principles of privacy or lightness count against it.
- **First step**: a publisher application to an ethical developer ad network, and one ad slot in the docs template.

### Affiliate links and sponsored content

- **What it is**: a commission on referred sales, or a fixed payment for a mention in a newsletter, the README or the docs.
- **Fits**: projects whose audience already follows their recommendations (hosting, domains, services).
- **Needs**: a measurable audience, and advertising marked as such.
- **Effort**: low (affiliate) to medium (selling sponsorships).
- **Income**: low to medium.
- **Risks**: lost trust; the legal duty to mark advertising.
- **Signals in the repo**: deployment guides that name providers, a newsletter with subscribers.
- **First step**: a sponsor or advertise page with audience figures and prices the person sets.

### Two-sided marketplace

- **What it is**: connecting buyers and sellers and keeping a commission per transaction.
- **Fits**: products with a third-party ecosystem (plugins, templates, professionals).
- **Needs**: enough people on both sides, split payments, dispute handling, the reporting duties of a platform operator.
- **Effort**: high.
- **Income**: medium to high; recurring.
- **Risks**: the cold start, disintermediation, fraud, reporting duties (DAC7 in the EU).
- **Signals in the repo**: a plugin or theme system with outside authors, a directory of extensions.
- **First step**: a public directory of third-party extensions; split payments come later.

### Selling data or access to data

- **What it is**: licensing a dataset, or paid access to aggregated data through an API.
- **Fits**: someone who produces their own data, not personal, with value to others.
- **Needs**: ownership of the data, a legal basis, real anonymisation.
- **Effort**: medium.
- **Income**: low to medium.
- **Risks**: data protection law if any data is personal, the terms of the sources, harm to reputation. Selling users' data without a legal basis is not an option.
- **Signals in the repo**: scrapers, versioned datasets, telemetry. User data or restrictive data licences count against it.
- **First step**: `DATA-LICENSE.md` and an inventory of fields that marks the personal ones.

### Services: consulting, custom work, productised services, training

- **What it is**: selling time or a closed result: consulting by the hour, custom development, fixed packages (an audit, a migration), support with response times, training for companies.
- **Fits**: authors with recognised knowledge and a few high-value users. It fits open source too.
- **Needs**: availability, a contract, invoicing to companies.
- **Effort**: low to start, high to sustain; it does not scale without hiring.
- **Income**: medium to high; once or recurring.
- **Risks**: it takes time from the product; a few customers; unpaid invoices.
- **Signals in the repo**: issues from companies asking for integration help, one expert maintainer, software hard to deploy.
- **First step**: a services page with two or three fixed packages, each with a scope and a price the person sets.

### Managed services

- **What it is**: running the customer's tool or infrastructure for a fee: installation, upgrades, backups, monitoring.
- **Fits**: someone who knows software that is hard to run and is used by companies with no technical team.
- **Needs**: operating procedures, secure access to other people's systems, a contract with a scope and times.
- **Effort**: high and continuous; on call.
- **Income**: medium; recurring.
- **Risks**: responsibility for other people's systems; it grows with hours, not with customers.
- **Signals in the repo**: a long deployment guide, `docker-compose.yml`, backup and upgrade scripts, repeated installation issues.
- **First step**: `SUPPORT.md` or a page that says what the service includes and what it does not.

### Mass-market consumer app

- **What it is**: a product for the general public paid by ads, in-app purchases or a cheap subscription.
- **Fits**: teams with a budget for acquisition; rarely one person.
- **Needs**: a large volume of users, app stores, analytics, support at scale.
- **Effort**: high.
- **Income**: low per user; it depends on volume.
- **Risks**: acquisition costs more than the income; store commissions and rules.
- **Signals in the repo**: a mobile app or a game with no business customers. For one person or a small team, list it under "does not fit", with the reason.
- **First step**: none until the demand is checked (see the roadmap of [report.md](report.md)).
