# Changelog

Newest first. Versions before the December 2026 cleanup were uploaded as built files with no release notes. Entries for them are limited to what the git history and the V61 docs record. Every pre-cleanup file is still in git history at commit `2c0f064`.

## V61.1 (2026-12-15)

### Content (from the V61.1 upload)
- **78 theaters**, up from 76: added **Brazil** and **European Union**. Both are not yet assessed: no escalation score or history, and no government, leverage or economic records yet.
- All 76 existing theaters re-swept (`as_of` from 22 Sep to 13 Dec 2026). Sources grew from 540 to 2,152 and claims from 147 to 150.
- New fields: `horizon` (scheduled decision points), `horizon_checked` and `completeness_check`. The theater view shows horizon dates and falsifier outcomes, and new evidence statuses (PARTIALLY_DOCUMENTED, CONTESTED, REFUTED).
- QA report regenerated with new checks: 20, 21, 23 and 24. The QUALITY toolbar button was removed in this version.

### Fixed (in the upload, before it shipped)
- **Economic, Government and Leverage boards crashed for every reader**, and Brazil's and EU's theater pages wouldn't open. Cause: the new theaters had the text `"UNKNOWN"` in `gov`, `leverage` and `econlev`, where the code expects lists. Changed to `[]` (nothing recorded yet), which the page shows as an empty state. These are the only six data changes made to the upload.
- The QA panel crashed because the new report has no sample `findings` list. It now reads per-check severities from the report.
- Google Fonts link replaced by the bundled fonts again, so the page stays offline.

### Owner decisions applied
- **Quality** button restored in the toolbar.
- Header no longer uses hand-typed labels ("WEEK 16 · 16 JUL 2026", "15 SEP 2026 · WK25", "v60"). It now shows **DATA TO / UPDATED** plus the newest `as_of` in the data, computed when the page loads, and **v61.1**. The undocumented week numbering was dropped rather than guessed.
- `src_unclassified` now counts sources with no `source_type` at all, as well as those marked `UNKNOWN`: 1,958, up from 25.
- New QA check `25_sweep_lagging`: theaters more than 7 days older than the newest theater (59). The panel now shows 2,614 findings. Refreshing those theaters is research work and isn't automated.

### Tooling
- `guard.js`: list fields must be lists, which catches the bug above at build time. An empty escalation history is allowed only for theaters marked `hist_real: false`. It reports sources with no `source_type` field separately.
- `auto_fix_db.js`: no longer pads short escalation histories. Padding would invent weeks nobody scored, so short histories are now reported for manual fixing.
- `audit.js`: reproduces the V61.1 report: ten checks recomputed, all matching as uploaded. `21_no_horizon` is carried over because its rule isn't recoverable from the data. Adds a per-check severity map so the panel can colour checks.
- New `scripts/smoke.js` (`npm run smoke`): opens the page offline in Chromium and exercises all 27 boards, the filters, the exports and every tab of all 78 theaters. It fails on any error or external request, and it runs in CI. Run against the uploaded file, it reports all of the bugs above.
- Tests: 21.

## Pipeline, fonts, audit (PR #3)

- **Fonts are bundled.** Barlow Condensed, Inter and JetBrains Mono (Latin and Latin Extended subsets, OFL) live in `src/fonts/` and are inlined by `build.js`. The page makes no external requests and renders the same offline.
- `scripts/audit.js` recomputes the QUALITY panel from the data (`--strict` fails on drift, `--update` rewrites it). `test/pipeline.test.js` covers the pipeline. `--db` and `--shell` options added for running tooling against copies.
- The QUALITY toolbar button used an undefined CSS class, which made it render as a plain browser button. This was fixed, but V61.1 later removed the button.
- `docs/CHANGELOG.md` added.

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
