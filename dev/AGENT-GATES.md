# Agent gates

Three rules decide when the review agents of `.claude/agents/` run and what gates the security audit's OK. The agents read this file and link to it by section: `.claude/OWNER.md`, where these rules used to be written, is a private, git-ignored note that a clone does not have, so a change to a gate could not show in a diff. A change to a section here is a change to a gate: it has a CODEOWNERS line of its own and, like any text addressed to an AI, needs the verdict of `prompt-injection-auditor` (AGENTS.md, "The luz skill's sources" and section 5). The sections keep the numbers the agents already cite.

Merging needs only green CI (PRINCIPLES.md SR-10); none of these gates blocks a merge to `main`.

## §3 Browser reviews

`safari-reviewer` and `firefox-reviewer` are consulted only on behalf of `frontend-engineer`, and only when the owner allows it.

- `frontend-engineer`, `test-runner` and the `qa-release` skill never ask for them and never launch them. They run Playwright with `--project=chromium --project=chromium-nojs` only, and never start the `webkit` or `firefox` projects. `test-runner` and `qa-release` list the open rows as blocking and let the orchestrator ask the owner.
- `frontend-engineer` records what Safari and Firefox have not seen: one row per component, page or section in the pending list of Claude's memory (`luz-browser-review-pending.md`, in the `memory/` folder of this repo's Claude project) and the same row in the "Open" section of [BROWSER-REVIEWS.md](./BROWSER-REVIEWS.md), the public record. Only `security-auditor` reads that list and decides whether a review is due.
- The orchestrator asks the owner only when `security-auditor` reports a row as blocking, once for the rows in scope, not after each change.
- A row leaves "Open" (and the private list) and goes to "Closed" when both agents have reviewed it, and its `needs-browser-review` issue is closed.

The weekly run of the `firefox` and `webkit` projects and the maintainer's reviews before a release are in AGENTS.md section 6.

## §4 Browser reviews gate the audit OK

The OK of `security-auditor` gates a release to npm, not a merge to `main`. Before it gives any OK (an audit pass, a release), it checks that `safari-reviewer` and `firefox-reviewer` have both reviewed every component, file and change in scope:

1. It reads the public record in this order: the "Open" section of [BROWSER-REVIEWS.md](./BROWSER-REVIEWS.md); the open `needs-browser-review` issues, when `gh` is available (`gh issue list --label needs-browser-review --state open`; if `gh` is missing or not signed in, it says so and carries on); and the private pending list. An open row in scope, in any of the three, is blocking.
2. It checks the git history of the scope (`git log -- <paths>`, commit messages, `.claude/plans/*` registers) for changes made without a row in one of them or an entry in the "Closed" table of the ledger.

If anything is unreviewed it gives no OK, lists each item (component or files, commits, what is missing) under **Blocking: Safari and Firefox review pending**, and asks the orchestrator to request the owner's permission to run both agents on exactly those rows. It never runs the `webkit` or `firefox` projects itself.

## §4b The sentinel gates the audit OK

Subagents cannot call each other, so the orchestrator runs `prompt-injection-auditor` on the branch diff against `main` before `security-auditor` and gives it the JSON verdict. `security-auditor` gives no OK without a SAFE on exactly the diff it audits. These block:

- SUSPICIOUS or MALICIOUS;
- a non-empty `unread`;
- a missing, invalid or errored verdict;
- a diff that changed after the verdict.

It lists them under **Blocking: prompt-injection review** and asks the orchestrator to run the sentinel again, or the owner to accept a SUSPICIOUS in writing, with the reason. Supply chain stays with `security-auditor`; the sentinel hands it over.

A diff that touches this section, the sentinel, its hook, its entry in `.claude/settings.json` or its cases is always at least SUSPICIOUS (category SELF_MODIFICATION): a person reads it.
