---
"@luz-ds/ai": minor
---

New small skill `luz-money`: it reads a repository and reports the ways it could earn money, for an open source project (sponsors, paid support, open core, a hosted service, grants, funding by dependents) and for a commercial one (subscription, pay-once licence, digital products, services), ranked by how well each fits, with a roadmap, the mistakes to avoid and what to review with an accountant. Then it sets up what the person chooses after their go: `.github/FUNDING.yml`, a sponsors section in the README, `SUPPORT.md` or a pricing page. It promises no income and is not legal or tax advice. Add it with `/luz add luz-money`.

New command `luz-ai money scan`: the facts the skill reads (the licence and whether the OSI approves it, the kind of project, whether it uses LUZ, what it already has to be paid, a CLA or a DCO, whether the folder is a git repository). It reads files only, runs no program, uses no network and prints no word of any file. The skill runs `git shortlog` for the authors, and `gh repo view` for the stars only when the person agrees.
