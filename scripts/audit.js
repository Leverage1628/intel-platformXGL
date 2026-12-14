#!/usr/bin/env node
// MERIDIAN data audit: recomputes the QA checks shown in the page's QUALITY panel
// and compares them with the QAREPORT embedded in src/shell.html.
// Usage: node scripts/audit.js [--db path] [--json] [--strict] [--update] [--shell path]
//   --json    print the full report (all findings) as JSON
//   --strict  exit 1 if the embedded QAREPORT has drifted from the data
//   --update  rewrite the embedded QAREPORT in src/shell.html from the data, then run `npm run build`
//
// Checks 15_named_but_uncited and 16_source_unrecoverable depended on a source-
// organisation dictionary in the original V61 audit tool, which isn't in the repo.
// They are carried from the embedded report, not recomputed.
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const argv = process.argv.slice(2);
const argDb = argv.indexOf('--db');
const dbFile = argDb > -1 ? path.resolve(argv[argDb + 1]) : path.join(root, 'src/db.json');
const DB = JSON.parse(fs.readFileSync(dbFile, 'utf8'));

const claims = DB.flatMap(t => ((t.contested && t.contested.claims) || []).map(c => [t, c]));
const sources = DB.flatMap(t => (t.refs || []).map(r => [t, r]));
const rels = DB.flatMap(t => (Array.isArray(t.external) ? t.external : []).map(e => [t, e]));
const unknown = v => v === undefined || v === null || v === 'UNKNOWN';
const ACTIVE = ['active', 'escalating', 'volatile'];

const CHECKS = [
  ['3_no_date', 'MEDIUM', 'No event date recorded.',
    () => claims.filter(([, c]) => unknown(c.event_date)).map(([, c]) => c.claim_id)],
  ['4_stale_verification', 'MEDIUM', 'Never independently verified, or verification date not recorded.',
    () => claims.filter(([, c]) => unknown(c.last_verified)).map(([, c]) => c.claim_id)],
  ['7_no_components', 'MEDIUM', 'Escalation score is not decomposed into components; narrative rationale only.',
    () => DB.filter(t => !t.escalation_components).map(t => t.id)],
  ['13_active_unverified', 'MEDIUM', 'Status presented as active/escalating with no verification date on record.',
    () => DB.filter(t => ACTIVE.includes(t.status) && unknown(t.last_verified)).map(t => t.id)],
  ['6_ext_no_reltype', 'MEDIUM', 'External actor record has evidence status but no relationship type — involvement type unclassified.',
    () => rels.filter(([, e]) => e.evidence_status && (!e.relationship_type || !e.relationship_type.length ||
      [].concat(e.relationship_type).includes('UNKNOWN'))).map(([, e]) => e.relation_id)],
  ['1_documented_no_source', 'HIGH', 'Claim classed DOCUMENTED but has no source attached at claim level.',
    () => claims.filter(([, c]) => c.evidence_status === 'DOCUMENTED' && !(c.sources || []).length).map(([, c]) => c.claim_id)],
  ['src_unclassified', 'LOW', 'Source type not classified.',
    () => sources.filter(([, r]) => unknown(r.source_type)).map(([, r]) => r.source_id)],
  ['hist_backfilled', 'LOW', 'Escalation history is back-filled. V60/V61 suppress the chart for this theater.',
    () => DB.filter(t => t.hist_real === false).map(t => t.id)],
];
const CARRIED = ['15_named_but_uncited', '16_source_unrecoverable'];
const CARRIED_SEV = { '15_named_but_uncited': 'HIGH', '16_source_unrecoverable': 'MEDIUM' };

const argShell = argv.indexOf('--shell');
const shellFile = argShell > -1 ? path.resolve(argv[argShell + 1]) : path.join(root, 'src/shell.html');
const shell = fs.readFileSync(shellFile, 'utf8');
const m = shell.match(/const QAREPORT = (\{.*?\});\n/s);
const embedded = m ? JSON.parse(m[1]) : null;

const findings = [];
const byCheck = {};
for (const [check, sev, detail, run] of CHECKS) {
  const ids = run();
  byCheck[check] = ids.length;
  ids.forEach(id => findings.push({ check, sev, id, detail }));
}

const totals = { theaters: DB.length, claims: claims.length, sources: sources.length, external_relations: rels.length };

if (argv.includes('--update')) {
  if (!embedded) { console.error('no QAREPORT in src/shell.html to update'); process.exit(1); }
  const counts = {}, sev = {}, samples = [];
  // Keep the embedded key order so an unchanged report round-trips byte-for-byte.
  for (const k of Object.keys(embedded.by_check)) {
    const recomputed = k in byCheck;
    counts[k] = recomputed ? byCheck[k] : embedded.by_check[k];
    const s = recomputed ? CHECKS.find(c => c[0] === k)[1] : CARRIED_SEV[k];
    sev[s] = (sev[s] || 0) + counts[k];
  }
  for (const k of Object.keys(byCheck)) if (!(k in counts)) { counts[k] = byCheck[k]; const s = CHECKS.find(c => c[0] === k)[1]; sev[s] = (sev[s] || 0) + byCheck[k]; }
  const bySev = {};
  for (const k of Object.keys(embedded.by_severity)) if (sev[k]) bySev[k] = sev[k];
  for (const k of Object.keys(sev)) if (!(k in bySev) && sev[k]) bySev[k] = sev[k];
  for (const old of embedded.findings) {
    if (CARRIED.includes(old.check)) { samples.push(old); continue; }
    const f = findings.find(x => x.check === old.check);
    if (f) samples.push(f);
  }
  for (const k of Object.keys(byCheck)) if (byCheck[k] && !samples.some(x => x.check === k)) samples.push(findings.find(x => x.check === k));
  const report = { totals, findings_total: Object.values(counts).reduce((a, b) => a + b, 0), by_severity: bySev, by_check: counts, findings: samples };
  fs.writeFileSync(shellFile, shell.replace(m[0], () => 'const QAREPORT = ' + JSON.stringify(report) + ';\n'));
  console.log('QAREPORT in ' + path.relative(root, shellFile) + ' updated (' + report.findings_total + ' findings). Run `npm run build` next.');
  process.exit(0);
}

if (argv.includes('--json')) {
  console.log(JSON.stringify({ totals, by_check: byCheck, not_recomputed: CARRIED, findings }, null, 2));
  process.exit(0);
}

console.log('--- AUDIT (' + totals.theaters + ' theaters, ' + totals.claims + ' claims, ' +
  totals.sources + ' sources, ' + totals.external_relations + ' relations) ---');
const drift = [];
for (const [check] of CHECKS) {
  const was = embedded && embedded.by_check[check];
  const flag = was === undefined ? '' : was === byCheck[check] ? '' : '   <- page shows ' + was;
  if (flag) drift.push(check);
  console.log('  ' + check.padEnd(26) + String(byCheck[check]).padStart(5) + flag);
}
for (const check of CARRIED) {
  const was = embedded && embedded.by_check[check];
  console.log('  ' + check.padEnd(26) + String(was === undefined ? '-' : was).padStart(5) + '   (from embedded report, not recomputed)');
}
if (embedded) {
  for (const k of Object.keys(totals)) {
    if (embedded.totals[k] !== totals[k]) drift.push('totals.' + k + ' (page ' + embedded.totals[k] + ', data ' + totals[k] + ')');
  }
}
if (!embedded) console.log('WARN  no QAREPORT found in src/shell.html');
else if (drift.length) console.log('WARN  QUALITY panel is out of date with the data: ' + drift.join(', ') + '\n      Fix: npm run audit -- --update && npm run build');
else console.log('QUALITY panel matches the data on all recomputed checks.');
process.exit(argv.includes('--strict') && drift.length ? 1 : 0);
