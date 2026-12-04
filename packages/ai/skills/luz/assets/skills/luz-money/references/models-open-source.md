# Models: open source

One card per model, the same fields in each. **Income potential** is an indication (low, medium or high), not a forecast, never an amount. **Signals in the repo** use the words of `luz-ai money scan` (`kinds`, `dependencies`, `funding`, `files`) or say what the person answers. The fees are in [platforms.md](platforms.md).

These hang on the code being open. Most can be combined: one recurring (sponsors, hosted, open core) with one occasional (a grant, consulting).

### Individual donations and sponsorship

- **What it is**: voluntary payments, monthly or once, from users to the maintainer or the project.
- **Fits**: projects with many individual users and a visible maintainer.
- **Needs**: an account on a platform, a way to receive income in the person's country, a public profile.
- **Effort**: low; a file and a profile.
- **Income potential**: low; recurring or once.
- **Risks**: unpredictable; donors may expect attention; how it is taxed depends on the country and on whether anything is given in return: ask an accountant.
- **Signals in the repo**: many stars and dependents, one author with most commits, no `.github/FUNDING.yml`. The licence does not matter.
- **First step**: `.github/FUNDING.yml` with the valid keys; when there is a `package.json`, suggest its `funding` field.

### Corporate sponsorship in tiers

- **What it is**: companies pay a monthly fee for visibility (a logo in the README, the site or the docs), in tiers.
- **Fits**: projects with a developer audience and a docs site with traffic.
- **Needs**: measured traffic, a sponsor page with tiers and what each gets, a way to invoice companies.
- **Effort**: medium; sponsors have to be found and renewed.
- **Income potential**: medium; recurring.
- **Risks**: a few sponsors carry everything; a logo may be treated as an advertising service (an invoice and its tax); a sponsor may seem to steer the roadmap.
- **Signals in the repo**: a docs site of its own, `SPONSORS.md` or `BACKERS.md`, company dependents, high downloads.
- **First step**: `SPONSORS.md` or a sponsor page with tiers, and a logo section in the README.

### Paid support and consulting

- **What it is**: hours, support contracts with response times, training or custom work on the project.
- **Fits**: projects used in production by companies, with a hard integration.
- **Needs**: availability, a standard contract, a way to invoice.
- **Effort**: high; it sells time and does not scale.
- **Income potential**: medium to high; once (consulting) or recurring (a contract).
- **Risks**: it takes time from maintenance; it stops when the person stops; response times one person cannot keep.
- **Signals in the repo**: issues opened by company employees, repeated integration questions, no `SUPPORT.md`.
- **First step**: `SUPPORT.md` that keeps community help and paid help apart, with a contact.

### Open core

- **What it is**: an open core and extra features (enterprise, scale, administration) under a commercial licence.
- **Fits**: infrastructure and tools with a natural line between one person's use and a company's.
- **Needs**: the rights to all the paid code, a stable line between editions, licence keys and private distribution.
- **Effort**: high; two products and a sales relationship.
- **Income potential**: high; recurring.
- **Risks**: the community resents what is left out; a fork may rebuild the paid part; pull requests that compete with the paid edition get refused.
- **Signals in the repo**: plugins or extensions, issues asking for SSO, audit logs or multi-tenancy, company users. A small library with no "company" surface fits badly.
- **First step**: a separate folder or private repository (`ee/`) with its own licence.

### Hosted service of the project

- **What it is**: the author runs the software as a service for a subscription; the code stays open to self-host.
- **Fits**: whole applications that are costly to run (analytics, databases, a CMS).
- **Needs**: infrastructure, billing, support, data protection, operations every day.
- **Effort**: high.
- **Income potential**: high; recurring.
- **Risks**: a bigger provider can host the same code (why some moved to AGPL or to source-available licences); fixed costs; responsibility for customer data.
- **Signals in the repo**: kind `web-app`, a self-hosting guide. A `library` or `ui` does not fit.
- **First step**: check the licence (AGPL if network reciprocity matters) and link a pricing page from the README.

### Dual licence (copyleft and commercial)

- **What it is**: the same code under a free copyleft licence and under a commercial licence for whoever cannot comply.
- **Fits**: libraries and engines embedded in proprietary products.
- **Needs**: the rights to all the code (a CLA that grants relicensing), a commercial licence text, a way to sign contracts.
- **Effort**: medium; the cost is legal and commercial.
- **Income potential**: medium to high.
- **Risks**: copyleft lowers adoption; a CLA slows contributions; it sells nothing when users comply easily.
- **Signals in the repo**: GPL or AGPL, a CLA, few outside authors. With MIT or Apache there is nothing to sell: say so.
- **First step**: the copyleft licence, a commercial licence text written by a lawyer (never drafted by you) with a contact, and a CLA (see [license-change.md](license-change.md)).

### Source-available or delayed open source (BUSL, FSL, SSPL)

- **What it is**: public code under a licence that forbids competing or sets conditions the OSI does not accept. It is not open source. BUSL and FSL turn into an open licence after a delay.
- **Fits**: companies that live from their hosted service and fear a reseller.
- **Needs**: the rights to all the code; accepting that it stops being open source.
- **Effort**: medium; the change is legal, the cost in community is high.
- **Income potential**: none by itself; it protects another model.
- **Risks**: forks (OpenTofu, Valkey); exclusion from distributions and from funds that require an OSI licence; lost trust.
- **Signals in the repo**: a hosted service of its own and a CLA. Many contributors without a CLA rule it out.
- **First step**: nothing in the licence before the authors are listed with `git shortlog -sn` (see [license-change.md](license-change.md)).

### Paid extras around the code

- **What it is**: products that are not the code: pro components or templates, courses, books, advanced docs, videos.
- **Fits**: frameworks, design systems and tools with many users who build on them.
- **Needs**: an audience, a finished product, a shop that handles taxes, a licence for the extra.
- **Effort**: medium to high; a second product to keep.
- **Income potential**: medium to high; once (or recurring as a subscription).
- **Risks**: copying; content ages with each major version; tax on digital sales to consumers.
- **Signals in the repo**: a permissive licence, long docs, examples or templates in the repository, issues asking for "an example of X".
- **First step**: a payment link (a merchant of record) from the README and the docs site.

### Sponsorware and early access

- **What it is**: a new project stays private for sponsors until it reaches a number of them; then it opens.
- **Fits**: authors with an audience who ship small tools often.
- **Needs**: an audience, a private repository, automatic access for sponsors.
- **Effort**: medium; it needs new things to ship.
- **Income potential**: medium; recurring while there is something new.
- **Risks**: sponsors leave when it opens; it can read as a paywall.
- **Signals in the repo**: an author with several popular repositories and an active sponsor profile. One mature project does not fit.
- **First step**: a sponsor tier that gives access to a private repository.

### Bounties on issues

- **What it is**: someone puts money on an issue and whoever solves it collects.
- **Fits**: projects with well-bounded issues and users ready to pay for a feature.
- **Needs**: issues with acceptance criteria, a platform that still operates, review by the maintainer.
- **Effort**: medium; the maintainer reviews for free.
- **Income potential**: low; once.
- **Risks**: low-quality pull requests made to collect; disputes; platforms that closed with money inside. Check that the platform still operates before naming it (see platforms.md).
- **Signals in the repo**: issues labelled `help wanted` with many reactions; issue templates with criteria.
- **First step**: a `bounty` label and a policy in `CONTRIBUTING.md` before choosing a platform.

### Grants and public funding

- **What it is**: funds that pay a work plan with milestones.
- **Fits**: infrastructure, security, standards, privacy; projects of public interest.
- **Needs**: a written proposal, an OSI licence, verifiable milestones, a way to invoice or sign.
- **Effort**: medium; writing and reporting.
- **Income potential**: medium; once.
- **Risks**: long delays; it does not pay maintenance forever; calls close.
- **Signals in the repo**: an OSI licence, a public roadmap, use as a dependency of infrastructure, open security issues.
- **First step**: `ROADMAP.md` with milestones that can be budgeted. The programmes are in platforms.md.

### Foundations and fiscal hosts

- **What it is**: an entity that receives the money, invoices and pays expenses for the project. Not an income: the infrastructure to be paid without a company.
- **Fits**: projects with several maintainers or no legal person.
- **Needs**: an open licence and activity; some hosts require the repository in an organisation, not a personal account.
- **Effort**: low to medium.
- **Income potential**: none of its own; it keeps a fee.
- **Risks**: the money belongs to the collective, not to the person, who is paid as an expense or an invoice.
- **Signals in the repo**: a GitHub organisation, several maintainers, `GOVERNANCE.md`. A personal-account repository does not fit yet.
- **First step**: move the repository to an organisation and add `open_collective:` to `FUNDING.yml`.

### Funding by dependents

- **What it is**: companies share a budget among the projects of their dependency tree, through an intermediary.
- **Fits**: libraries used by many as a dependency, even when nobody sees them.
- **Needs**: a package in a registry, correct funding metadata, a profile on the platform.
- **Effort**: low.
- **Income potential**: low to medium; recurring and variable.
- **Risks**: it depends on decisions of others; amounts change without notice.
- **Signals in the repo**: many dependents and downloads; no `funding` field.
- **First step**: `thanks_dev:` in `FUNDING.yml`; when there is a `package.json`, suggest its `funding` field.

### Paid maintenance and long-term support

- **What it is**: security and compatibility fixes for versions the project no longer maintains.
- **Fits**: projects with old major versions still deployed in companies.
- **Needs**: old branches that still build, a security process, private distribution of fixes, a contract.
- **Effort**: high.
- **Income potential**: high; recurring.
- **Risks**: unattractive work; specialised competitors; contractual liability.
- **Signals in the repo**: `v1.x` branches with downloads after their end of life, issues asking for backports, `SECURITY.md` with a table of versions.
- **First step**: `SECURITY.md` with the supported versions and their end of life.

### Merchandise and ads

- **What it is**: shirts, stickers, or ads in the docs.
- **Fits**: projects with a known brand and much traffic.
- **Needs**: a brand, traffic, a print-on-demand shop or an ad network.
- **Effort**: low.
- **Income potential**: low; usually marginal, more for the community than for the accounts.
- **Risks**: ads clash with privacy and speed; shipping and returns.
- **Signals in the repo**: a logo, a docs site with analytics, an active community. Principles of privacy or lightness in the repository count against ads.
- **First step**: none in the repository until the traffic is measured.
