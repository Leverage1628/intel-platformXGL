# MERIDIAN / intel-platformXGL — Repository Audit & Cleanup Plan

> **Status (2026-12-14):** Phases 0–5 are done. Phases 1–4 and T5.1 were merged in PR #2; T0.3, T5.2 and T5.3 followed. Open: T4.4 (tag push, owner only) and Phase 6 (analyst work; see the note there).

*Audited 2026-12-13 against `main` @ `2c0f064` (54 commits, 2026-07-29 → present).*

---

## 1. Overview: what this repo is

MERIDIAN is a **single-file, offline HTML intelligence dashboard** (76 conflict theaters, armed actors, analytical boards, spillover links). It's served by **GitHub Pages** straight from the repo root.

The intended pipeline (README-build.md):

```
db.json (data)  +  shell.html (app, with token  const DB = /*__MERIDIAN_DB__*/;)
        │                 │
        └── guard.js (validates db.json) ──► build.js ──► indexVNN.html ──► index.html (Pages)
```

What's actually live today:

```
index.html  ──meta-refresh──►  "indexV61 (2).html"   (3.8 MB, built outside the repo)
shell.html  ──meta-refresh──►  shellV61.html
```

## 2. Inventory (167 files, 156 MB working tree)

| Category | Count | Notes |
|---|---|---|
| Built `index*` snapshots (V12 → V61) | ~85 | 1.2–3.8 MB each, many with no extension (`28`, `V34`, `index.55`, `indexbad`, `index.html.`) |
| `shell*` templates | 22 | `shell.html` itself is now just a redirect |
| `db*` data files | 30 | Includes `db:07:19:26.json`, which has a colon in its name and can't be checked out on Windows |
| `guard*` validators | 6 | Four versions, plus two pairs of exact duplicates |
| `auto_fix_db.js` | 3 | Two different versions |
| KML exports | 4 | `MASTER-intel-platform.kml` is the consolidated one |
| Docs | 7 | `README.md` (stub), `README 2.md` (the real README), build/deploy READMEs, V61 STATUS and DATA AUDIT, `code` (a tree that describes files not in this repo) |
| Byte-identical duplicates | **25 groups** | e.g. `47` = `index.Delta1.1.html` = `indexv47`; `guard.js` = `guard 2.js` |

**No `.gitignore`, no `package-lock.json`, no `.github/` directory, no tests.**

## 3. Findings

### Critical: the pipeline is broken or not running

| # | Finding | Evidence |
|---|---|---|
| C1 | **CI never runs.** The workflow lives at `github/workflows/guard.yml`, but GitHub only reads `.github/workflows/`. | `ls .github` → not found |
| C2 | **CI would fail anyway.** It runs `npm ci` with no `package-lock.json`, and it pins Node 16, which is end-of-life. | `guard.yml` |
| C3 | **`npm run build` is broken.** `shell.html` is a 1.8 KB redirect with no `__MERIDIAN_DB__` token, so `build.js` aborts. | `grep -c __MERIDIAN_DB__ shell.html` → 0 |
| C4 | **The live site isn't reproducible from the repo.** The live page embeds exactly `dbV61 (2).json`, but its shell doesn't match `shellV61.html`: the live one adds a QUALITY button and a different, larger QAREPORT. No committed shell + db pair builds the deployed file. | Extracted DB from the live page and diffed it |
| C5 | **The canonical data is stale.** `db.json` has 75 theaters, while V61 has 76 in three *different* `dbV61 (n).json` files. Nothing marks which one is the source of truth. | Theater counts |
| C6 | **The rest of the V61 toolchain is missing.** `rollweek.js`, `audit.js`, `tests61.js`, `strict61.js`, `elections.json`, `qa_report.json`, `db.v60.backup.json` and `sweeps/` are referenced (in `code`, README-build and the STATUS doc) but aren't committed. | `ls` |

### High: correctness and hygiene

| # | Finding |
|---|---|
| H1 | `guard.js` hard-codes `expected 55` theaters (there are 76) and checks freshness against wall-clock time, so it **always warns** and the warnings get ignored. It validates `db.json` only, not the V61 schema (claims, sources, relations, falsifiers). |
| H2 | `tools/auto_fix_db.js` **silently rewrites data in CI** (`|| true`). It truncates `esc_history`, overwrites the last history value and prefixes `http://` on refs. That conflicts with the platform's own "never silently overwritten" principle. Its output is also discarded in CI, so it's both risky and useless there. |
| H3 | Three divergent copies of `auto_fix_db.js` (root, `tools/`, `github/workflows/tools/`). |
| H4 | Deployment goes through a meta-refresh to a filename with spaces and parentheses (`indexV61%20(2).html`). That's fragile, adds a redirect hop, and leaves about 85 stale versions publicly reachable on Pages. |
| H5 | `github/workflows/tools/archive/versions` is a *text file* with a proposed archive list, not a directory. The archive was never carried out. |
| H6 | Two `.nojekyll` files: `nojekyll` (0 B, no dot, has no effect) and `.nojekyll` (44 B, correct). |

### Medium: documentation and product claims

| # | Finding |
|---|---|
| M1 | `README.md` is a near-empty stub. The real README is `README 2.md`, and it has stale numbers (63 theaters / 109 actors vs. 76 in V61). |
| M2 | README-build says 55 theaters / v55 and README-deploy targets a repo called `meridian`. Both are out of date. |
| M3 | The product claims "works with no connection", but the shell loads Google Fonts from `fonts.googleapis.com`. Offline it falls back to system fonts. Either self-host the fonts or soften the claim. |
| M4 | `code` is an extensionless file holding a directory tree that doesn't match this repo. |
| M5 | Repo size: `.git` is only 5.8 MB thanks to delta compression, but the 156 MB checkout and the duplicates make it hard to navigate. |

### Data quality (carried over from MERIDIAN_V61_STATUS.md; not repo issues, still open)

Observation/interpretation split (76 theaters) · per-claim sourcing (147) · claim typing (147) · source independence (blocks `evidence_confidence`) · falsifiers for ELEVATED/GUARDED (42) · escalation component methodology. Wikipedia makes up 15% of sources.

## 4. Target layout

```
/
├── index.html              ← the built V61 deliverable itself (no redirect)
├── .nojekyll
├── README.md               ← merged from README 2 + build + deploy
├── package.json, package-lock.json, .gitignore
├── src/
│   ├── shell.html          ← real template (from the shell that built the live V61)
│   └── db.json             ← single source of truth (= dbV61 (2).json)
├── scripts/  build.js  guard.js  (auto_fix_db.js → opt-in, report-only by default)
├── exports/  *.kml
├── docs/     STATUS.md  DATA_AUDIT.md  REPO_AUDIT.md  CHANGELOG.md
├── archive/  (optional, or rely on git history + tags) old index/shell/db/guard versions
└── .github/workflows/guard.yml
```

## 5. Task set (in order; each is a separate commit)

### Phase 0: Decide (needs owner input)
- [x] **T0.1** Confirm `dbV61 (2).json` + the live V61 shell are canonical, since that's what's deployed.
- [x] **T0.2** Archive policy: **(a)** delete old versions and rely on git history plus a `v61` tag (recommended, since history already holds them), or **(b)** move them to `archive/`.
- [x] **T0.3** Can the missing V61 tools (C6) be uploaded? If not, recreate only build and guard. *Recreated what the data supports: `scripts/audit.js` reproduces the QUALITY panel exactly (8 of 10 checks recomputed; the 2 that need the lost source-organisation list are carried over), and `test/pipeline.test.js` replaces `tests61.js`/`strict61.js` (18 tests). Not recreated: `rollweek.js`, whose weekly-roll rules aren't documented anywhere in the repo, and `sweeps/`, which were one-off data mutations. Upload the originals if they turn up.*

### Phase 1: Restore a reproducible build
- [x] **T1.1** Recover the real V61 shell from the live `indexV61 (2).html` (replace the embedded DB with the token), save it as `src/shell.html`, and verify a byte-identical round-trip (**pre-verified during the audit: extracted shell + `dbV61 (2).json` reproduces the live page exactly**).
- [x] **T1.2** Promote `dbV61 (2).json` → `src/db.json`.
- [x] **T1.3** Update `build.js` paths, have it write `index.html` directly, and add `--check` mode (rebuild and diff against the committed `index.html`).
- [x] **T1.4** Replace the redirect `index.html` with the built page, so Pages serves it with no hop.

### Phase 2: Make the guard meaningful
- [x] **T2.1** Remove the hard-coded count of 55. Make freshness relative to the newest `as_of` (or opt in via a flag) so the warnings mean something.
- [x] **T2.2** Add V61 schema checks: claim, source and relation ids are unique, cross-references resolve, `causation_established === false`, and the enums are valid.
- [x] **T2.3** Make `auto_fix_db.js` report-only by default (`--write` to apply), and keep one copy under `scripts/`.

### Phase 3: Make CI run
- [x] **T3.1** Move the workflow to `.github/workflows/`, use Node 20/22, drop `npm ci` (no dependencies) or commit a lockfile, and remove the auto-fix step.
- [x] **T3.2** CI = guard + `build --check` (fails if `index.html` drifts from its sources).

### Phase 4: Declutter
- [x] **T4.1** Delete the 25 groups of byte-identical duplicates.
- [x] **T4.2** Remove or archive the old index, shell, db and guard versions per T0.2. Delete `nojekyll`, `index.html.`, `indexbad`, `code` and the `archive/versions` text file.
- [x] **T4.3** Move the KMLs to `exports/` and the docs to `docs/`. Add a `.gitignore`.
- [ ] **T4.4** Tag `v61` before deleting anything. *(Pushing tags is blocked from the cleanup session. Pre-cleanup state = `main` @ `2c0f064`; the owner can run `git tag v61 2c0f064 && git push origin v61`.)*

### Phase 5: Docs and product polish
- [x] **T5.1** Single `README.md`: what the product is, current numbers taken from the db, the build/deploy workflow and the integrity model.
- [x] **T5.2** Self-host the fonts (or embed them as base64) so "works offline" is true, or reword the claim.
- [x] **T5.3** Add `CHANGELOG.md` and a short "how to cut a release" section.

### Phase 6: Data backlog (analyst work, tracked separately)
- [ ] Items from §3 *Data quality*, ranked as in the STATUS doc.

*Deliberately not automated.* `docs/STATUS.md` says each of these needs authoring or reading sources, and must not be generated, guessed or invented: observation/interpretation splits, per-claim sourcing, claim typing, source independence, falsifiers and escalation weighting. Filling them in by script would produce exactly the false precision the V61 migration exists to prevent. `npm run audit` tracks progress as the work is done.
