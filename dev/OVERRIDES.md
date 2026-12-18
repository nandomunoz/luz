# pnpm overrides

Each override in `package.json` (`pnpm.overrides`) pulls a transitive dependency of the dev tooling up to a release that fixes an advisory. None is a runtime dependency of a published package (they have none). A range is always bounded (`^`), never `>=`. Review each row by its date: drop the override once the tools that need it ask for the fixed release themselves.

| Package | Range | Advisory it closes | Review by |
|---------|-------|--------------------|-----------|
| `source-map-js` | `^1.2.2` | GHSA-68fv-2mgg-jv7q (denial of service through indexed source-map sections, fixed in 1.2.2) | 2027-03-07 |
| `fast-uri` | `^3.1.9` | GHSA-w74x-v6f9-j3xg (URI scheme spoofing, fixed in 3.1.9) | 2027-03-07 |
| `cross-spawn` | `^7.1.2` | GHSA-w3gc-668g-rf8f (command injection on Windows, fixed in 7.1.1) | 2027-03-07 |
| `semver` | `^7.8.6` | GHSA-rfgr-cjwv-66j6 (regular expression denial of service in range parsing, fixed in 7.8.6; through `@changesets/cli`) | 2027-03-18 |

`tests/stale-statements.test.js` fails on an override with no row here, with no advisory or no date, or with an open range.
