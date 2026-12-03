# A change of licence

Read this before any model that needs one: a dual licence, AGPL to protect a hosted service, or a source-available licence. Relicensing cannot be undone for what is already published. It is not legal advice: ask a lawyer before the change.

## What each family allows

- **Permissive (MIT, Apache-2.0, BSD, ISC)**: anyone may resell or host the code. A dual licence sells nothing here. Donations, sponsors, extras, support, a hosted service (without protection), open core with the paid part in separate code, grants and funding by dependents all work.
- **Copyleft (GPL, AGPL)**: a dual licence works when the author holds every right. AGPL extends reciprocity to use over a network and protects a hosted service a little. Some companies avoid copyleft.
- **Source-available (BUSL, FSL, SSPL, Elastic License)**: not open source. The OSI does not approve them, and fiscal hosts and funds that require an OSI licence are closed to them.

## Who must agree

- To relicense, every holder of rights in the code must agree, or a contributor licence agreement (CLA) must already grant that right.
- **The DCO does not let you relicense.** The Developer Certificate of Origin only certifies that a contributor may submit the work under the licence of the project; it grants no right to change it (https://developercertificate.org/).
- Code written as an employee or for a client may belong to them: ask.
- Check first: `git shortlog -sne` (who wrote what), a CLA or a DCO in `CONTRIBUTING.md`, copyright headers, third-party code inside the repository.

## What happens after

- The versions already published keep their old licence: anyone can fork them.
- Known changes, with their dates and sources:

| Project | Date | Change | Source |
| --- | --- | --- | --- |
| MongoDB | 2018-10-16 | From AGPLv3 to SSPL | mongodb.com press release |
| Elastic | 2021-01-14 | From Apache 2.0 to SSPL and the Elastic License | elastic.co/blog/licensing-change |
| HashiCorp | 2023-08-10 | From MPL 2.0 to BSL 1.1 | hashicorp.com blog |
| OpenTofu | 2023-09-20 | Open fork of Terraform at the Linux Foundation | linuxfoundation.org press |
| Redis | 2024-03-20 | From BSD-3 to RSALv2 and SSPLv1 | redis.io blog |
| Valkey | 2024-03-28 | Open fork of Redis at the Linux Foundation | linuxfoundation.org press |
| Elastic | 2024-08-29 | Adds AGPL as an option | elastic.co blog |
| Redis | 2025-05-01 | Adds AGPLv3 | redis.io/blog/agplv3 |

## The safeguards, in order

1. The rights: the person holds them for all the code, or every contributor agreed in writing, or a CLA grants relicensing. Otherwise, stop.
2. The warning: irreversible for published versions, a source-available licence is not open source, a fork may follow, a lawyer reads it first.
3. The text: the official licence text, from spdx.org (https://spdx.org/licenses/) or the licence's own site, downloaded or pasted by the person and used unchanged. Never written from memory, never from a summarised page. A commercial licence or a CLA is a lawyer's text: never draft one.
4. The second yes: after the "go" of the plan, a second, explicit yes for the licence alone.
