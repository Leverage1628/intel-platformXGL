#!/usr/bin/env node
// Reports mechanical problems in src/db.json and, only with --write, fixes them:
//  - duplicate theater ids (keeps first)
//  - esc_history not exactly 10 entries (trims oldest / pads with last value)
//  - last esc_history entry != esc
//  - ref URLs missing an http(s):// scheme (prefixes https://)
// Usage: node scripts/auto_fix_db.js [--db path] [--write]
// Default is a dry run: MERIDIAN corrects in the open, so data is never rewritten silently.
const fs = require('fs');
const path = require('path');

const argDb = process.argv.indexOf('--db');
const file = argDb > -1 ? path.resolve(process.argv[argDb + 1]) : path.resolve(__dirname, '../src/db.json');
const write = process.argv.includes('--write');
const db = JSON.parse(fs.readFileSync(file, 'utf8'));
const fixes = [];

const seen = new Set();
const out = db.filter(d => {
  if (seen.has(d.id)) { fixes.push('duplicate id removed: ' + d.id); return false; }
  seen.add(d.id); return true;
});

for (const d of out) {
  let h = Array.isArray(d.esc_history) ? d.esc_history.slice() : [];
  if (h.length > 10) { fixes.push(d.id + ': esc_history trimmed ' + h.length + ' -> 10'); h = h.slice(-10); }
  if (h.length < 10) {
    fixes.push(d.id + ': esc_history padded ' + h.length + ' -> 10');
    const last = h.length ? h[h.length - 1] : (typeof d.esc === 'number' ? d.esc : 0);
    while (h.length < 10) h.push(last);
  }
  if (typeof d.esc === 'number' && h[9] !== d.esc) { fixes.push(d.id + ': esc_history last ' + h[9] + ' -> ' + d.esc); h[9] = d.esc; }
  d.esc_history = h;
  for (const r of d.refs || []) {
    if (r.u && !/^https?:\/\//i.test(r.u)) { fixes.push(d.id + ': ref url ' + r.u + ' -> https://' + r.u); r.u = 'https://' + r.u; }
  }
}

fixes.forEach(f => console.log((write ? 'FIXED ' : 'WOULD FIX ') + f));
if (!fixes.length) { console.log('no mechanical fixes needed'); process.exit(0); }
if (write) {
  fs.writeFileSync(file, JSON.stringify(out, null, 2) + '\n');
  console.log('db rewritten (' + fixes.length + ' fixes). Review the diff before committing.');
} else {
  console.log(fixes.length + ' fixes available. Re-run with --write to apply.');
}
