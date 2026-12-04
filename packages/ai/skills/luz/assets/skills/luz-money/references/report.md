# The report

Write it in the person's language, plain and short. Every part says what it is based on: a fact of the scan, an answer of the person, or a page with its date. No amount of income anywhere, and no rate or threshold of tax.

## Diagnosis

Four to six lines:

- What the project is (`kinds` of the scan) and who uses it (the person's answer).
- The licence: its SPDX id, its family, and whether it is open source (OSI) or not. With no licence: say a public repository with no licence is not open source, and that `luz-license` or a lawyer can help choose one.
- What it already has: `funding`, `files`, `contributing`, `license.commercialFile` and `license.eeFolder` of the scan, and `dependencies.payments` (it already charges).
- The history: commits, authors, how much of it is one person's work (it matters for relicensing and for burnout).
- Traction: the audience the person measured, and the stars and forks only when they agreed to `gh repo view`.

## Models that fit

Say once, above the table: the ranking and the income levels are a judgement from the scan and the person's answers, not a forecast; there are no figures behind them, and many projects earn little or nothing from these models.

A table, best fit first: model, why it fits this repository (the signal), effort, income (low, medium, high), recurring or once, main risk, first step. Take the models from the file of the branch (SKILL.md, step 2).

Order them by these criteria, from the scan and from the person's answers:

| Criterion | Question | From |
| --- | --- | --- |
| Own skill | Can the person already solve this problem? | the repository and the person |
| Access to buyers | Do they know customers or a channel? | the person |
| Pain | Do people pay to solve it? | issues, the person |
| Frequency | Once, or again and again? | the kind of project |
| Money to start | Can it start without spending? | paid dependencies, infrastructure |
| Support | How many hours a week? | open issues, how hard it is to deploy |
| Scale | Does it grow without the person's time? | the model |

For an extra income, a low cost to start and independence from the person's hours weigh more than the highest income.

After the table, the models that do not fit, one line each with the reason (a dual licence with MIT; a hosted service for a CSS library; a mass-market app for one person).

## Roadmap

From simple to advanced. For open source:

1. **Now**: `FUNDING.yml`, a sponsors section, `SUPPORT.md`.
2. **With demand**: paid support or extras; a fiscal host when several people maintain it; a grant when a call fits.
3. **At scale**: open core, a hosted service or long-term support, and only then a licence decision.

For a commercial product that already has customers: review the price and the plans against competitors, choose one channel to grow, and measure churn and retention before adding features.

For a commercial product not yet launched, check before building:

1. **Days 1 to 30, check**: define the problem and the buyer, talk to people who have it, a page with a waiting list, solve it by hand for one customer, and compare prices with competitors.
2. **Days 31 to 60, a minimum and a pre-sale**: a very small version, demos to the people on the list, adjust the offer and the price, a paid pilot (charging something proves the will to pay).
3. **Days 61 to 90, a small launch**: open to a few customers, watch use, perceived value and payment, measure conversion and retention, then continue, change or stop.

Metrics to watch, one line each: monthly recurring revenue, churn, the cost to win a customer, and the income a customer leaves over the whole relationship.

## Mistakes to avoid

Only the ones that apply to this repository:

- Expecting money from `FUNDING.yml` alone, with no audience and no explicit ask.
- A free edition so limited that nobody adopts it; hiding prices behind "contact us"; charging for the basics.
- Changing to a licence that is not open source without the rights of every contributor; calling BUSL, FSL or SSPL open source; confusing a DCO with a CLA.
- Calling a logo placement a "donation": it may be treated as a service (an invoice and its tax); ask an accountant.
- Choosing a platform without checking that it still operates, or quoting a fee with no date.
- Response times one person cannot keep.
- Selling "lifetime" access to something that costs a server per user.
- Ads on a product that promises lightness or privacy.
- A course or a paid newsletter with no mailing list first.
- Treating contributors as free labour.

## Legal and tax

One line first: this is not legal or tax advice; it is what to review with an accountant or a lawyer before the first payment. Use the country asked in step 1; for Spain or another EU country, list (with the official links of [platforms.md](platforms.md)):

- Registration of the activity with the tax office and, in Spain, as self-employed when the activity is habitual (ask whether yours is).
- What each income is: a gift with nothing in return, a service (a logo, support) or a digital sale. It may change the tax; how it is treated depends on the country: ask an accountant.
- Invoicing, and VAT on digital sales to consumers in other EU countries (the One Stop Shop); who the seller is (the author, or a merchant of record).
- The reports platforms send to the tax office (DAC7).
- The tax forms platforms ask for (GitHub asks for one and may hold payouts).
- Consumer rights (information, withdrawal for digital content), data protection, terms and a refund policy.
- Who owns the code: the employment contract (exclusivity, code written as an employee) and code from contributors.

For another country, say only that the same questions apply and that a local accountant answers them.
