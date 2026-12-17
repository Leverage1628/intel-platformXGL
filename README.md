# MERIDIAN

**A strategic intelligence dashboard tracking 78 conflict and pressure theaters across the world — how each one is escalating, what could de-escalate it, and how they connect to each other.**

MERIDIAN is a single, self-contained analytical instrument. It opens in any browser, works with no connection, and holds a complete picture of the world's active fault lines in one place: the wars, the standoffs, the economic chokeholds, and the armed actors moving through all of them.

It is built on one conviction — that most intelligence products tell you *what happened* and stop there. MERIDIAN is built to show *how the pieces hold together*: why a strait closing in one hemisphere moves a currency in another, why a rebellion in one country tracks a neighbour's export figures, and why the same playbook keeps reappearing under different flags.

---

## What it covers

**78 theaters**, from the highest-intensity wars to the slow-burning pressure points that rarely make headlines until they break, with **150 contested claims**, **2,152 cited sources** and **275 typed external relationships** (V61.1). `npm run check` prints the current counts.

**Armed-actor profiles**, each with its own capabilities, economics and strategic assessment, from national armies to clan militias to private military contractors.

**26 analytical boards** cutting across the theaters by theme: escalation trajectory, sanctions, sovereign debt, information operations, maritime chokepoints, the humanitarian ledger, great-power patronage and more.

**A structured spillover layer** mapping what crosses each border between theaters, and in which direction.

Coverage spans every major region: the Sahel and the Great Lakes, the Horn and North Africa, the Middle East and the Gulf, Eastern Europe and the Caucasus, South and Southeast Asia, the Pacific, and the Americas.

---

## The escalation layer

Every active conflict is read against how escalation theorists would actually map it:

- **What rung it sits on** — the current state in plain terms
- **Which direction it is moving** — climbing, volatile, stalemated, or descending
- **What pushes it up** — the specific drivers, not vague risk language
- **What could bend it down** — the off-ramps, named and assessed

Each conflict is tagged with the analytical frameworks that genuinely explain it, drawn from a reference library of nine: Kahn's escalation ladder, the conflict curve, the security dilemma, Zartman's ripeness theory, proxy-war dynamics, the political economy of war, the ethnic security dilemma, deterrence theory, and the Thucydides Trap.

Each framework is given its origin, what it predicts, and — deliberately — **where it fails**. No conflict is tagged with only one lens, because no single lens explains a war.

---

## What makes it different

**It holds contradictions instead of resolving them.** Where the evidence genuinely supports two readings, MERIDIAN shows both and says so. A state can be a development success *and* a documented sponsor of a rebellion *and* a mineral-trade beneficiary at once — and the platform is built to keep all three on the screen rather than flattening them into a headline.

**Every claim carries its provenance.** Each armed-actor profile is tagged by how well its current status is verified. Nothing is presented as more certain than it is.

**It grades its own predictions.** The platform maintains forward-looking tripwires — specific, dated things to watch. When the window passes, each is scored against what actually happened, *including the ones it got wrong*. The count of graded-versus-outstanding is shown on the platform's face.

**It marks its own blind spots.** Where a theater has no armed groups, or a border has no spillover, or a dispute has no documented sides, the platform says the space is deliberately empty rather than quietly leaving a gap. An honest absence is treated as a finding.

**It corrects itself in the open.** When new reporting overturns something the platform had recorded, the correction is logged in place — never silently overwritten. The record of what was believed, and when it changed, is part of the product. That includes corrections to its own coverage biases, which remain visible on the board after they are fixed.

---

## The lens

MERIDIAN reads the world through a consistent analytical question: **who controls what a place's resources are for, and who pays the price of that control.** It follows the money and the minerals as closely as the front lines — because the security arrangement and the extraction arrangement are usually the same arrangement, seen from two sides.

That lens is applied evenly. It is as interested in the internal periphery that funds a war as in the external power that profits from one, and it names the pattern wherever it appears rather than only where it is fashionable to look.

---

## Using it

Open the file in any browser. No installation, no account, no connection required. Every board is reachable from the top navigation; every theater card expands into its full history, escalation read, competing interpretations, sourcing, and cross-border links.

The whole thing is one file by design — so it can be archived, carried, or read offline as a complete snapshot of a moment in the world.

---

## Repository layout

```
index.html               the deliverable, built from src/ and served by GitHub Pages
src/db.json              all theater data: the single source of truth (edit here)
src/shell.html           engine, boards, CSS, UI; build tokens for the data and the fonts
src/fonts/               bundled woff2 fonts (OFL), inlined at build time
src/source_map.json      publisher-domain map for source classification (edit, then npm run classify -- --write)
scripts/guard.js         validation + coverage self-report; the build refuses on errors
scripts/build.js         src/ -> index.html   (--check verifies without writing)
scripts/audit.js         recomputes the QUALITY panel's checks (--strict, --update)
scripts/auto_fix_db.js   reports mechanical data problems (--write applies them)
scripts/classify_sources.js  classifies sources by publisher domain from src/source_map.json
scripts/sweep_queue.js   writes docs/SWEEP_QUEUE.md: out-of-date theaters, ranked
scripts/linkcheck.js     checks every source URL; dead links listed (weekly in CI)
scripts/smoke.js         opens every board and theater tab in headless Chromium, offline
test/                    pipeline tests (node --test, no dependencies)
exports/                 KML export of the map layers
docs/                    status, data audit, repo audit, changelog, sweep queue, sweep briefs
```

## Workflow

```
edit src/db.json and/or src/shell.html
npm run check        # guard only
npm run classify -- --write   # type any new sources from src/source_map.json
npm run sweep-queue  # refresh docs/SWEEP_QUEUE.md
npm run audit        # does the QUALITY panel still match the data?
npm run audit -- --update   # if not: refresh the panel's numbers
npm run build        # guard, then write index.html
npm test             # pipeline tests
npm run smoke        # browser check of every board and tab (needs Playwright)
git commit src/ index.html
```

All scripts accept `--db path` to run against a copy of the data.

## Monitoring

- **Daily intel monitor** (a scheduled Claude task, 04:23 UTC): researches the top out-of-date theaters in `docs/SWEEP_QUEUE.md` and opens a pull request with a sourced brief in `docs/sweeps/`. It never edits the data; findings go to an analyst.
- **Weekly link check** (`.github/workflows/linkcheck.yml`, Mondays): checks every source URL and lists likely-dead links in the run summary. Run it any time from the Actions tab ("Run workflow").

CI (`.github/workflows/ci.yml`) runs on every pull request and push to `main`. It runs a dry run of the repair script, the guard, the build check, the audit, the tests and the browser smoke test. It fails if the committed `index.html` doesn't match a fresh build from `src/`, or if the QUALITY panel has drifted from the data. Merging to `main` publishes through GitHub Pages. Requires Node 18 or later; the only dependency is Playwright, for the smoke test.

## Cutting a release

1. Make the data and template edits, then `npm run audit -- --update` and `npm run build`.
2. `npm run ci` must pass.
3. Add an entry under *Unreleased* in `docs/CHANGELOG.md`, renamed to the version (e.g. `V62`).
4. Open a pull request into `main`. Once CI is green, merge it; Pages redeploys in about a minute.
5. Optionally tag it: `git tag v62 && git push origin v62`.

Older builds (V12 to V61 snapshots, previous shells, dbs and guards) were removed in the December 2026 cleanup. They remain in git history at commit `2c0f064`, e.g. `git show 2c0f064:"indexV60.html"`.

Fonts: Barlow Condensed, Inter and JetBrains Mono, under the SIL Open Font License 1.1 (see `src/fonts/OFL-*.txt`).

---

*MERIDIAN is an analytical synthesis of open-source reporting. It is a tool for thinking about how the world's pressure points connect — not an official or authoritative record. Read it as one carefully-constructed argument about the shape of the whole, and follow its sources to check any part.*
