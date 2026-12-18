#!/usr/bin/env node
// Checks every refs[].u URL in src/db.json and reports the ones that look broken.
// Read-only: never edits data. Many sites block automated requests (401/403/429) or
// time out; those are reported as "blocked/unreachable", not as dead links.
// Usage: node scripts/linkcheck.js [--db path] [--limit N] [--concurrency N] [--timeout ms] [--json out.json]
const fs = require('fs');
const path = require('path');
const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i > -1 ? argv[i + 1] : d; };
const DB = JSON.parse(fs.readFileSync(path.resolve(opt('--db', path.join(__dirname, '../src/db.json'))), 'utf8'));
const limit = +opt('--limit', Infinity);
const concurrency = +opt('--concurrency', 12);
const timeout = +opt('--timeout', 15000);
const UA = 'Mozilla/5.0 (compatible; meridian-linkcheck/1.0; +https://github.com/Leverage1628/intel-platformXGL)';

// One request per unique URL, remembering every source that cites it.
const byUrl = new Map();
for (const t of DB) for (const r of t.refs || []) {
  if (!r.u) continue;
  if (!byUrl.has(r.u)) byUrl.set(r.u, []);
  byUrl.get(r.u).push((r.source_id || '?') + ' (' + t.id + ')');
}
const urls = [...byUrl.keys()].slice(0, limit);

async function check(url) {
  const attempt = async method => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeout);
    try {
      const res = await fetch(url, { method, redirect: 'follow', signal: ctrl.signal, headers: { 'user-agent': UA, accept: 'text/html,*/*' } });
      if (method === 'GET' && res.body) res.body.cancel().catch(() => {});
      return { status: res.status };
    } catch (e) {
      return { error: e.name === 'AbortError' ? 'timeout' : (e.cause && e.cause.code) || e.message };
    } finally { clearTimeout(timer); }
  };
  let r = await attempt('HEAD');
  // Many servers reject or mishandle HEAD; confirm with GET before judging.
  if (r.error || r.status >= 400) r = await attempt('GET');
  return r;
}

const classify = r => {
  if (r.error) return /ENOTFOUND|EAI_AGAIN/.test(r.error) ? 'dead' : 'unreachable';
  if (r.status < 400) return 'ok';
  if ([404, 410].includes(r.status)) return 'dead';
  // Only 404/410 are evidence a page is gone. Anything else (401/402/403/406/429/451,
  // 5xx, odd 4xx) is usually a paywall or bot filter refusing an automated client.
  return 'unreachable';
};

(async () => {
  const results = [];
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(concurrency, urls.length) }, async () => {
    while (next < urls.length) {
      const url = urls[next++];
      const r = await check(url);
      results.push({ url, ...r, verdict: classify(r), cited_by: byUrl.get(url) });
    }
  }));
  const count = v => results.filter(r => r.verdict === v).length;
  const lines = [
    '## Source link check',
    '',
    results.length + ' unique URLs checked: **' + count('ok') + ' OK**, **' + count('dead') + ' likely dead** (404/410/no such host), ' +
      count('unreachable') + ' blocked or unreachable (bot-blocking, rate limits, timeouts, 5xx: not necessarily dead).',
    '',
  ];
  const dead = results.filter(r => r.verdict === 'dead').sort((a, b) => a.url.localeCompare(b.url));
  if (dead.length) {
    lines.push('### Likely dead: replace with an archived copy (web.archive.org) or another source', '', '| Status | URL | Cited by |', '|---|---|---|');
    for (const r of dead) lines.push('| ' + (r.status || r.error) + ' | ' + r.url + ' | ' + r.cited_by.join(', ') + ' |');
  }
  const out = lines.join('\n') + '\n';
  process.stdout.write(out);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, out);
  const json = opt('--json', null);
  if (json) fs.writeFileSync(json, JSON.stringify(results, null, 1));
})();
