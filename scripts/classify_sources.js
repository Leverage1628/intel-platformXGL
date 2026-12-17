#!/usr/bin/env node
// Classifies refs[].source_type from the publisher domain, using src/source_map.json.
// Only touches sources whose source_type is missing or UNKNOWN; never overrides a classification.
// Every assignment records the rule that fired in source_type_basis.
// Usage: node scripts/classify_sources.js [--db path] [--map path] [--write]
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const argv = process.argv.slice(2);
const opt = n => { const i = argv.indexOf(n); return i > -1 ? path.resolve(argv[i + 1]) : null; };
const dbFile = opt('--db') || path.join(root, 'src/db.json');
const mapFile = opt('--map') || path.join(root, 'src/source_map.json');
const write = argv.includes('--write');

const raw = fs.readFileSync(dbFile, 'utf8');
const DB = JSON.parse(raw);
const MAP = JSON.parse(fs.readFileSync(mapFile, 'utf8'));
const STATE = new Set(MAP.state_affiliated);
const TAIL = ' This describes the publisher, not the reliability of the specific claim.';

const hostOf = u => { try { return new URL(u).hostname.toLowerCase().replace(/^www\./, ''); } catch (e) { return null; } };
const parents = h => { const p = h.split('.'); const out = []; for (let i = 1; i < p.length - 1; i++) out.push(p.slice(i).join('.')); return out; };

function resolve(host) {
  if (!host) return { type: 'UNKNOWN', basis: 'No parseable URL; publisher unknown. Left UNKNOWN rather than guessed.' };
  const q = '"' + host + '"';
  if (MAP.domains[host]) return { ...MAP.domains[host], basis: 'Classified from publishing domain ' + q + ' (source_map: exact domain).' + TAIL };
  const st = [host, ...parents(host)].find(h => STATE.has(h));
  if (st) return { type: 'UNKNOWN', basis: 'Domain ' + q + ' is a state-owned or state-run outlet. The taxonomy has no state-media type, so it is left UNKNOWN for an analyst rather than classed as journalism.' };
  const par = parents(host).find(h => MAP.domains[h]);
  if (par) return { ...MAP.domains[par], basis: 'Classified from publishing domain ' + q + ' via parent "' + par + '" (source_map: parent domain).' + TAIL };
  for (const s of MAP.suffixes) {
    const hit = s.match ? host.endsWith(s.match) : new RegExp(s.pattern).test(host);
    if (hit) return { type: s.type, interest: MAP.default_interest[s.type], basis: 'Classified from publishing domain ' + q + ' by suffix rule "' + (s.match || s.pattern) + '" (source_map: suffix).' + TAIL };
  }
  return { type: 'UNKNOWN', basis: 'Domain ' + q + ' not in the classification map. Left UNKNOWN rather than guessed.' };
}

const counts = {}; let touched = 0, kept = 0;
for (const t of DB) {
  t.refs = (t.refs || []).map(r => {
    if (r.source_type !== undefined && r.source_type !== 'UNKNOWN') { kept++; return r; }
    const res = resolve(hostOf(r.u));
    const key = res.type === 'UNKNOWN' ? 'UNKNOWN' : res.type;
    counts[key] = (counts[key] || 0) + 1;
    if (r.source_type === res.type && r.source_type_basis === res.basis) return r;
    touched++;
    // Same key order as V61-classified records: t, u, source_id, source_type, source_interest, source_type_basis, ...
    const out = {};
    for (const [k, v] of Object.entries(r)) {
      if (['source_type', 'source_interest', 'source_type_basis'].includes(k)) continue;
      out[k] = v;
      if (k === 'source_id') {
        out.source_type = res.type;
        out.source_interest = res.type === 'UNKNOWN' ? 'UNKNOWN' : (Array.isArray(r.source_interest) ? r.source_interest : res.interest);
        out.source_type_basis = res.basis;
      }
    }
    return out;
  });
}

console.log('already classified (kept): ' + kept);
console.log('missing or UNKNOWN, resolved this run:');
for (const [k, n] of Object.entries(counts).sort((a, b) => b[1] - a[1])) console.log('  ' + k.padEnd(28) + n);
if (!write) { console.log(touched + ' records would change. Re-run with --write to apply.'); process.exit(0); }
const indent = /^\[\n {2}\S/.test(raw) ? 2 : 1;
fs.writeFileSync(dbFile, JSON.stringify(DB, null, indent) + (raw.endsWith('\n') ? '\n' : ''));
console.log(touched + ' records updated in ' + path.relative(root, dbFile) + '. Next: npm run audit -- --update && npm run build');
