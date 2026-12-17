#!/usr/bin/env node
// MERIDIAN data audit: recomputes the QA checks shown in the page's QUALITY panel
// and compares them with the QAREPORT embedded in src/shell.html.
// Usage: node scripts/audit.js [--db path] [--shell path] [--json] [--strict] [--update]
//   --json    print the full report (every finding) as JSON
//   --strict  exit 1 if the embedded QAREPORT has drifted from the data
//   --update  rewrite the embedded QAREPORT from the data, then run `npm run build`
//
// Checks the embedded report has but this tool can't recompute (their rules lived in the
// original V61 tooling, which isn't in the repo) are carried over unchanged and labelled.
// Today that is 21_no_horizon; earlier reports also had 15_named_but_uncited and
// 16_source_unrecoverable.
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const argv = process.argv.slice(2);
const opt = name => { const i = argv.indexOf(name); return i > -1 ? path.resolve(argv[i + 1]) : null; };
const dbFile = opt('--db') || path.join(root, 'src/db.json');
const shellFile = opt('--shell') || path.join(root, 'src/shell.html');
const DB = JSON.parse(fs.readFileSync(dbFile, 'utf8'));

const claims = DB.flatMap(t => ((t.contested && t.contested.claims) || []).map(c => [t, c]));
const sources = DB.flatMap(t => (t.refs || []).map(r => [t, r]));
const rels = DB.flatMap(t => (Array.isArray(t.external) ? t.external : []).map(e => [t, e]));
const unknown = v => v === undefined || v === null || v === 'UNKNOWN';
const empty = v => v === undefined || v === null || v === 'UNKNOWN' || (Array.isArray(v) && !v.length);
const ACTIVE = ['active', 'escalating', 'volatile'];
const MONTHS = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
const asOf = s => { const p = (s || '').split(' '); return p.length === 3 && p[1] in MONTHS ? +new Date(+p[2], MONTHS[p[1]], +p[0]) : null; };

// [check id, severity, finding text, () => ids of failing records]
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
  // Counts sources marked UNKNOWN *and* sources with no source_type at all (V61.1's report
  // counted only the former, which hid 1,933 untyped sources).
  ['src_unclassified', 'LOW', 'Source type not classified.',
    () => sources.filter(([, r]) => unknown(r.source_type)).map(([, r]) => r.source_id)],
  ['hist_backfilled', 'LOW', 'Escalation history is back-filled. V60/V61 suppress the chart for this theater.',
    () => DB.filter(t => t.hist_real === false && (t.esc_history || []).length).map(t => t.id)],
  ['20_escalation_unscored', 'MEDIUM', 'Escalation score not yet assessed.',
    () => DB.filter(t => unknown(t.escalation_score)).map(t => t.id)],
  ['23_no_gaps_recorded', 'LOW', 'No information gaps recorded.',
    () => DB.filter(t => empty(t.information_gaps)).map(t => t.id)],
  ['24_completeness_check_missing', 'LOW', 'Completeness check not run for this theater.',
    () => DB.filter(t => !t.completeness_check).map(t => t.id)],
  ['25_sweep_lagging', 'LOW', 'Data more than 7 days older than the newest theater in this database: not re-swept in the latest pass.',
    () => { const t = DB.map(d => [d.id, asOf(d.as_of)]).filter(([, x]) => x); const newest = Math.max(...t.map(([, x]) => x));
      return t.filter(([, x]) => (newest - x) / 864e5 > 7).map(([id]) => id); }],
];
const SEV = Object.fromEntries(CHECKS.map(c => [c[0], c[1]]));
// Severities of checks this tool carries but can't recompute.
const CARRIED_SEV = { '15_named_but_uncited': 'HIGH', '16_source_unrecoverable': 'MEDIUM', '21_no_horizon': 'MEDIUM' };

const shell = fs.readFileSync(shellFile, 'utf8');
const m = shell.match(/const QAREPORT = (\{.*?\});\n/s);
const embedded = m ? JSON.parse(m[1]) : null;

(function main() {
const findings = [];
const byCheck = {};
for (const [check, sev, detail, run] of CHECKS) {
  const ids = run();
  byCheck[check] = ids.length;
  ids.forEach(id => findings.push({ check, sev, id, detail }));
}
const carried = embedded ? Object.keys(embedded.by_check).filter(k => !(k in byCheck)) : [];
const untyped = sources.filter(([, r]) => r.source_type === undefined).length;
const totals = { theaters: DB.length, claims: claims.length, sources: sources.length, external_relations: rels.length };

if (argv.includes('--json')) {
  // Exit only after the write drains: process.exit() can truncate large output on a pipe.
  process.stdout.write(JSON.stringify({ totals, by_check: byCheck, carried, sources_without_type_field: untyped, findings }, null, 2) + '\n', () => process.exit(0));
  return;
}

if (argv.includes('--update')) {
  if (!embedded) { console.error('no QAREPORT in ' + shellFile + ' to update'); process.exit(1); }
  const counts = {};
  // Keep the embedded key order (stable diffs); the original omits zero-count checks.
  for (const k of [...Object.keys(embedded.by_check), ...Object.keys(byCheck)]) {
    if (k in counts) continue;
    const n = k in byCheck ? byCheck[k] : embedded.by_check[k];
    if (n) counts[k] = n;
  }
  const severity = {};
  for (const k of Object.keys(counts)) {
    const sample = (embedded.findings || []).find(f => f.check === k);
    severity[k] = SEV[k] || CARRIED_SEV[k] || (sample && sample.sev) || 'LOW';
  }
  const bySev = {};
  for (const k of [...Object.keys(embedded.by_severity), 'HIGH', 'MEDIUM', 'LOW']) {
    const n = Object.keys(counts).filter(c => severity[c] === k).reduce((a, c) => a + counts[c], 0);
    if (n && !(k in bySev)) bySev[k] = n;
  }
  const report = { totals, findings_total: Object.values(counts).reduce((a, b) => a + b, 0), by_severity: bySev, by_check: counts, severity };
  if (embedded.findings) {
    report.findings = Object.keys(counts).map(k =>
      k in byCheck ? findings.find(f => f.check === k) : embedded.findings.find(f => f.check === k)).filter(Boolean);
  }
  const same = JSON.stringify({ ...report, generated: undefined }) === JSON.stringify({ ...embedded, generated: undefined });
  if ('generated' in embedded || !same) report.generated = same && embedded.generated ? embedded.generated : new Date().toISOString().slice(0, 10);
  fs.writeFileSync(shellFile, shell.replace(m[0], () => 'const QAREPORT = ' + JSON.stringify(report) + ';\n'));
  console.log('QAREPORT in ' + path.relative(root, shellFile) + (same ? ' already current (unchanged).' : ' updated (' + report.findings_total + ' findings). Run `npm run build` next.'));
  process.exit(0);
}

console.log('--- AUDIT (' + totals.theaters + ' theaters, ' + totals.claims + ' claims, ' +
  totals.sources + ' sources, ' + totals.external_relations + ' relations) ---');
const drift = [];
for (const [check] of CHECKS) {
  const was = embedded ? (embedded.by_check[check] || 0) : undefined;
  const flag = was === undefined || was === byCheck[check] ? '' : '   <- page shows ' + was;
  if (flag) drift.push(check);
  console.log('  ' + check.padEnd(30) + String(byCheck[check]).padStart(5) + flag);
}
for (const check of carried) {
  console.log('  ' + check.padEnd(30) + String(embedded.by_check[check]).padStart(5) + '   (carried from embedded report, not recomputed)');
}
if (untyped) console.log('  NOTE ' + untyped + ' of ' + totals.sources + ' sources have no source_type field at all (counted in src_unclassified).');
if (embedded) {
  for (const k of Object.keys(totals)) {
    if (embedded.totals[k] !== totals[k]) drift.push('totals.' + k + ' (page ' + embedded.totals[k] + ', data ' + totals[k] + ')');
  }
}
if (!embedded) console.log('WARN  no QAREPORT found in ' + path.relative(root, shellFile));
else if (drift.length) console.log('WARN  QUALITY panel is out of date with the data: ' + drift.join(', ') + '\n      Fix: npm run audit -- --update && npm run build');
else console.log('QUALITY panel matches the data on all recomputed checks.');
process.exit(argv.includes('--strict') && drift.length ? 1 : 0);
})();
