# Changelog

Newest first. Versions before the December 2026 cleanup were uploaded as built files with no release notes. Entries for them are limited to what the git history and the V61 docs record. Every pre-cleanup file is still in git history at commit `2c0f064`.

## Unreleased

### Added
- `scripts/audit.js`: recomputes the QUALITY panel's checks from the data. `--strict` fails if the panel has drifted; `--update` rewrites it. Eight of the ten checks are recomputed exactly. `15_named_but_uncited` and `16_source_unrecoverable` are carried over from the shipped report, because the source-organisation list they need was in a V61 tool that isn't in the repo.
- `test/pipeline.test.js`: 18 tests (Node's built-in runner, no dependencies) covering guard rejections, the repair script's dry run and `--write`, audit drift and update, and that the build is current, offline and embeds exactly `src/db.json`.
- `--db` option on `guard.js`, `auto_fix_db.js` and `audit.js`, and `--shell` on `audit.js`, so tooling can run against copies.
- `docs/CHANGELOG.md` (this file).

### Changed
- **Fonts are bundled.** Barlow Condensed, Inter and JetBrains Mono (Latin and Latin Extended subsets) live in `src/fonts/` and are inlined by `build.js`. The page now makes no external requests and renders the same offline. It adds about 440 KB. The few Greek and Cyrillic characters fall back to system fonts.
- CI now runs the audit and the tests as well.

### Fixed
- The **◈ QUALITY** toolbar button used an undefined CSS class and rendered as an unstyled browser button.

## 2026-12-14: Repository cleanup (PR #2)

- Reproducible build restored. `src/shell.html` was recovered from the live V61 page and `src/db.json` is `dbV61 (2).json`. The rebuild is byte-identical to the page that was deployed.
- `index.html` is now the built page itself instead of a meta-refresh redirect.
- `guard.js` no longer expects 55 theaters, and freshness is measured against the newest record. Added V61 checks: claim, source and relation IDs; claim cross-references; the `causation_established` invariant.
- `auto_fix_db.js` is now a dry run by default.
- CI moved to `.github/workflows/` (the old `github/workflows/` was never run), on Node 22.
- About 150 historical snapshots and stray files removed; docs merged into one README.

## V61 (Sep–Oct 2026)

Schema migration from V60: 76 theaters, 147 contested claims, 531 sources and 275 external relations carried over with nothing lost. Fields with no evidence behind them were set to `UNKNOWN` rather than guessed. Followed by falsifiers for the 34 theaters at escalation 70 or above, relationship typing (162 of 275) and source classification. See `docs/STATUS.md` and `docs/DATA_AUDIT.md`. Several V61 revisions were uploaded; the one that was deployed is the source of `src/`.

## V55–V60 (Jul–Sep 2026)

V55 introduced the split build: `db.json` + `shell.html` → single-file `index.html`, validated by `guard.js`. Delta builds (D1.x–D6.x) were uploaded and deployed by renaming each one to `index.html`. A GitHub Actions workflow and package scripts were added in August 2026 (PR #1).

## V12–V54

Earlier single-file builds and KML exports; no notes recorded.
