# Changelog

This repository has no version numbers and no tags. The plugins carry no `version`, so Claude Code uses the commit as the version, and `claude plugin marketplace update achultman` gets you whatever is on `main`. Entries are by date. A moved pin is listed with the server release it moved to, because that is the part that changes what runs on your machine; each server's own changelog says what is in the release.

## 2026-12-24

### Added

- The marketplace, with `receipts`, `blame` and `ferry`, each pinned to its server's v0.1.0.
- Skills: `/receipts:reckoning` and `/blame:report`.
- `pedant` and `too-loud`, with `/pedant:audit`.
- `use-by`, `right-of-access`, `permits-nearby`, `noise-log` and `noise-baseline`, each pinned to its server's v0.1.0. `/use-by:review` and `/right-of-access:check` mirror the servers' own prompts. `noise-log` reads a file you name in `NOISE_LOG_FILE`.
- `before-consent`, pinned to its server's v0.1.1 (v0.1.0 had holes a second review found; see its changelog). It needs Playwright's Chromium and does not download it. Without one the server starts and `audit_page` answers with the command to run.
- `scripts/check.mjs`, `validate.mjs`, `smoke.mjs` and `bump.mjs`, and CI that runs the first three on every push and weekly, starting each server on npm 10, 11 and 12.
- A README section on why howunique is not here and how to add it by hand.

### Changed

- Pins moved, in order: `receipts`, `blame`, `ferry` and `too-loud` to v0.1.1 and `pedant` to v0.3.0; then `too-loud`, `blame` and `ferry` to v0.2.0; then `ferry` to v0.2.1.
- `smoke.mjs` points every server's data and cache directory at a temporary directory and unsets `NOISE_LOG_FILE`, so running it does not touch your own.

### Where the pins are now

| Plugin | Server | Pin | Release |
| --- | --- | --- | --- |
| `receipts` | receipts-mcp | `8ab0ce6c03da` | v0.1.1, plus two README-only commits |
| `blame` | Blame | `3b81b2869903` | v0.2.0 |
| `ferry` | make-the-ferry | `c84a54afc8fc` | v0.2.1 |
| `pedant` | mcp-pedant | `24354893ef24` | v0.3.0, plus two README-only commits |
| `too-loud` | too-loud | `d46fbc0b6d4a` | v0.2.0 |
| `use-by` | use-by | `bc7f57b0e2f7` | v0.1.0 |
| `right-of-access` | right-of-access | `565f64cf8f9c` | v0.1.0 |
| `permits-nearby` | permits-nearby | `23b9dddd0b99` | v0.1.0 |
| `noise-log` | noise-log | `99cb18a01d73` | v0.1.0 |
| `noise-baseline` | noise-baseline | `7c80a3189b00` | v0.1.0 |
| `before-consent` | before-consent | `0f841f40ec2b` | v0.1.1 |
