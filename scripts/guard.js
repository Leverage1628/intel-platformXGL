#!/usr/bin/env node
// MERIDIAN guard: validation + coverage self-report for src/db.json.
// Errors block the build (exit 1). Warnings are informational.
// Usage: node scripts/guard.js [--db path] [--max-age-days N]   (freshness vs. today is off by default)
const fs = require('fs');
const path = require('path');

const argDb = process.argv.indexOf('--db');
const dbFile = argDb > -1 ? path.resolve(process.argv[argDb + 1]) : path.resolve(__dirname, '../src/db.json');
const DB = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
const errs = [], warns = [];
const argAge = process.argv.indexOf('--max-age-days');
const maxAgeDays = argAge > -1 ? +process.argv[argAge + 1] : null;

const dupes = list => list.filter((v, i) => list.indexOf(v) !== i);

// ---------- THEATER INTEGRITY ----------
if (!Array.isArray(DB) || !DB.length) { console.log('ERROR db.json must be a non-empty array'); process.exit(1); }
const ids = DB.map(d => d.id);
if (dupes(ids).length) errs.push('duplicate theater ids: ' + [...new Set(dupes(ids))].join(','));
const req = ['id', 'cat', 'region', 'subregion', 'name', 'sev', 'status', 'esc', 'trend', 'domain', 'esc_history', 'tier', 'as_of'];
DB.forEach(d => { const miss = req.filter(k => d[k] === undefined); if (miss.length) errs.push(d.id + ' missing: ' + miss.join(',')); });
DB.forEach(d => {
  const h = d.esc_history || [];
  // A theater with no recorded history yet (hist_real === false) may carry an empty history:
  // an honest absence. Anything else must be a full 10-week window ending at the current score.
  if (!h.length && d.hist_real === false) return;
  if (h.length !== 10) errs.push(d.id + ' esc_history length ' + h.length + (h.length ? '' : ' (empty history requires hist_real: false)'));
  else if (h[h.length - 1] !== d.esc) errs.push(d.id + ' esc/history desync: esc=' + d.esc + ' last=' + h[h.length - 1]);
});
DB.forEach(d => { if (!d.offmap && (d.lat == null || d.lon == null || Math.abs(d.lat) > 90 || Math.abs(d.lon) > 180)) errs.push(d.id + ' bad coords'); });
// List fields the UI iterates (.map/.forEach): a text placeholder such as "UNKNOWN" crashes
// whole boards. Use [] for "nothing recorded yet".
const LIST_FIELDS = ['esc_history', 'leverage', 'gov', 'diplomacy', 'econlev', 'external', 'pipeline', 'patterns',
  'refs', 'log', 'spill', 'information_gaps', 'audit_trail', 'horizon', 'monitors'];
DB.forEach(d => LIST_FIELDS.forEach(k => {
  if (d[k] != null && !Array.isArray(d[k])) errs.push(d.id + ' ' + k + ' must be a list, got ' + JSON.stringify(d[k]).slice(0, 40) + ' (use [] if nothing is recorded)');
}));
const SOURCE_TYPES = ['ACADEMIC', 'LOCAL_JOURNALISM', 'INVESTIGATIVE_JOURNALISM', 'CONSOLIDATED_RECORD', 'OSINT', 'GOVERNMENT',
  'INTERNATIONAL_ORGANIZATION', 'NGO', 'MILITARY', 'UNKNOWN'];
DB.forEach(d => (d.refs || []).forEach(r => {
  if (r.source_type !== undefined && !SOURCE_TYPES.includes(r.source_type)) errs.push(d.id + ' source ' + r.source_id + ' has unknown source_type ' + r.source_type);
}));
const stg = ['mine', 'process', 'mid', 'end'];
DB.forEach(d => (d.pipeline || []).forEach(p => { if (!stg.includes(p.stage)) errs.push(d.id + ' bad pipeline stage ' + p.stage); }));
DB.forEach(d => (d.refs || []).forEach(r => { if (!r.t || !r.u || !/^https?:\/\//.test(r.u)) errs.push(d.id + ' malformed ref ' + (r.source_id || '')); }));
DB.forEach(d => { const bad = JSON.stringify(d).match(/[一-鿿�]/); if (bad) errs.push(d.id + ' CJK/mojibake: ' + bad[0]); });

// ---------- V61 RECORD INTEGRITY ----------
const claims = [], sources = [], rels = [];
DB.forEach(d => {
  ((d.contested && d.contested.claims) || []).forEach(c => claims.push([d.id, c]));
  (d.refs || []).forEach(r => sources.push([d.id, r]));
  (Array.isArray(d.external) ? d.external : []).forEach(e => rels.push([d.id, e]));
});
const checkIds = (label, list, key) => {
  const missing = list.filter(([, x]) => !x[key]);
  if (missing.length) errs.push(missing.length + ' ' + label + ' without ' + key + ' (e.g. in ' + missing[0][0] + ')');
  const d = dupes(list.map(([, x]) => x[key]).filter(Boolean));
  if (d.length) errs.push('duplicate ' + key + ': ' + [...new Set(d)].slice(0, 10).join(','));
};
checkIds('claims', claims, 'claim_id');
checkIds('sources', sources, 'source_id');
checkIds('external relations', rels, 'relation_id');
const claimIds = new Set(claims.map(([, c]) => c.claim_id));
sources.forEach(([tid, r]) => (r.attached_to_claims || []).forEach(cid => {
  if (!claimIds.has(cid)) errs.push(tid + ' source ' + r.source_id + ' attached to unknown claim ' + cid);
}));
// Invariant from docs/STATUS.md: causation is never assigned by rule.
rels.forEach(([tid, e]) => { if (e.causation_established === true) errs.push(tid + ' relation ' + e.relation_id + ' asserts causation_established=true'); });

// ---------- COVERAGE SELF-REPORT ----------
const n = DB.length;
const pct = k => Math.round(k / n * 100) + '%';
const count = f => DB.filter(f).length;
console.log('--- COVERAGE (' + n + ' theaters, ' + claims.length + ' claims, ' + sources.length + ' sources, ' + rels.length + ' relations) ---');
console.log('  cited history   ' + count(d => d.history && d.history.bridge && d.history.sources && d.history.sources.length) + '/' + n);
console.log('  competing reads ' + count(d => d.rival) + '/' + n);
console.log('  inline sources  ' + count(d => d.refs && d.refs.length) + '/' + n);
console.log('  human ledger    ' + count(d => d.human) + '/' + n);
const unk = (list, key) => list.filter(([, x]) => x[key] === 'UNKNOWN' || x[key] === undefined).length;
console.log('  claim_type UNKNOWN        ' + unk(claims, 'claim_type') + '/' + claims.length);
console.log('  source_type UNKNOWN       ' + sources.filter(([, r]) => r.source_type === 'UNKNOWN').length + '/' + sources.length +
  '   (no source_type field: ' + sources.filter(([, r]) => r.source_type === undefined).length + ')');
console.log('  relationship_type UNKNOWN ' + rels.filter(([, e]) => !e.relationship_type || [].concat(e.relationship_type).includes('UNKNOWN')).length + '/' + rels.length);

// ---------- FRESHNESS ----------
const mns = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
const parse = s => { const p = (s || '').split(' '); return p.length === 3 && p[1] in mns ? new Date(+p[2], mns[p[1]], +p[0]) : null; };
const dates = DB.map(d => [d.id, parse(d.as_of)]);
dates.filter(([, t]) => !t).forEach(([id]) => errs.push(id + ' unparseable as_of'));
const valid = dates.filter(([, t]) => t);
if (valid.length) {
  const newest = new Date(Math.max(...valid.map(([, t]) => t)));
  // Lag behind the newest record in this db: catches theaters left behind in a sweep.
  const lagging = valid.filter(([, t]) => (newest - t) / 864e5 > 7);
  console.log('--- FRESHNESS --- newest as_of ' + newest.toDateString() + '; >7 days behind it: ' + lagging.length);
  if (lagging.length) warns.push(lagging.length + ' theaters >7 days behind newest: ' + lagging.slice(0, 10).map(([id]) => id).join(','));
  if (maxAgeDays != null) {
    const old = valid.filter(([, t]) => (Date.now() - t) / 864e5 > maxAgeDays);
    if (old.length) warns.push(old.length + ' theaters older than ' + maxAgeDays + ' days vs today');
  }
}
const cm = {}; DB.forEach(d => { const k = d.checkmode || 'CHECKED'; cm[k] = (cm[k] || 0) + 1; });
console.log('--- CHECK MODE --- SWEPT ' + (cm.SWEPT || 0) + ' · CHECKED ' + (cm.CHECKED || 0) + ' · CARRIED ' + (cm.CARRIED || 0));
if ((cm.CARRIED || 0) > 10) warns.push(cm.CARRIED + ' theaters CARRIED without individual check');

warns.forEach(w => console.log('WARN  ' + w));
errs.forEach(e => console.log('ERROR ' + e));
console.log(errs.length ? 'GUARD FAIL (' + errs.length + ' errors)' : 'GUARD PASS (' + n + ' theaters, ' + warns.length + ' warnings)');
process.exit(errs.length ? 1 : 0);
