// Pipeline tests: node --test test/   (Node 18+, no dependencies)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const run = (script, ...args) => spawnSync(process.execPath, [path.join(root, 'scripts', script), ...args], { encoding: 'utf8' });
const realDb = () => JSON.parse(fs.readFileSync(path.join(root, 'src/db.json'), 'utf8'));
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'meridian-test-'));
let n = 0;
const writeDb = db => { const f = path.join(tmpDir, 'db' + (n++) + '.json'); fs.writeFileSync(f, JSON.stringify(db)); return f; };
test.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));

// ---- guard ----
test('guard passes on the committed data', () => {
  const r = run('guard.js');
  assert.strictEqual(r.status, 0, r.stdout);
  assert.match(r.stdout, /GUARD PASS/);
});

const guardFails = (name, mutate, expect) => test('guard rejects ' + name, () => {
  const db = realDb(); mutate(db);
  const r = run('guard.js', '--db', writeDb(db));
  assert.strictEqual(r.status, 1, 'guard should fail:\n' + r.stdout);
  assert.match(r.stdout, expect);
});
guardFails('duplicate theater ids', db => db.push({ ...db[0] }), /duplicate theater ids/);
guardFails('missing required field', db => { delete db[0].region; }, /missing: region/);
guardFails('esc/history desync', db => { db[0].esc_history[9] = db[0].esc - 1; }, /esc\/history desync/);
guardFails('bad coordinates', db => { db[0].offmap = false; db[0].lat = 123; }, /bad coords/);
guardFails('malformed ref URL', db => { db[0].refs[0].u = 'www.example.org'; }, /malformed ref/);
guardFails('mojibake', db => { db[0].note = 'broken � text'; }, /mojibake/);
guardFails('duplicate source ids', db => { db[1].refs[0].source_id = db[0].refs[0].source_id; }, /duplicate source_id/);
guardFails('source attached to unknown claim', db => { db[0].refs[0].attached_to_claims = ['NOPE-CLM-999']; }, /unknown claim NOPE-CLM-999/);
guardFails('causation_established = true', db => {
  const t = db.find(t => Array.isArray(t.external) && t.external.length); t.external[0].causation_established = true;
}, /causation_established=true/);
guardFails('text placeholder in a list field', db => { db[0].gov = 'UNKNOWN'; }, /gov must be a list/);
guardFails('source_type outside the taxonomy', db => { db[0].refs[0].source_type = 'BLOG'; }, /unknown source_type BLOG/);
guardFails('unparseable as_of', db => { db[0].as_of = 'sometime'; }, /unparseable as_of/);

// ---- auto_fix_db ----
test('auto_fix is a dry run by default and fixes with --write', () => {
  const db = realDb();
  db[0].esc_history = db[0].esc_history.concat([db[0].esc, db[0].esc]);
  db[1].refs[0].u = 'example.org/report';
  const f = writeDb(db);
  const before = fs.readFileSync(f, 'utf8');

  const dry = run('auto_fix_db.js', '--db', f);
  assert.strictEqual(dry.status, 0);
  assert.match(dry.stdout, /WOULD FIX/);
  assert.strictEqual(fs.readFileSync(f, 'utf8'), before, 'dry run must not modify the file');

  const wet = run('auto_fix_db.js', '--db', f, '--write');
  assert.strictEqual(wet.status, 0);
  const fixed = JSON.parse(fs.readFileSync(f, 'utf8'));
  assert.strictEqual(fixed[0].esc_history.length, 10);
  assert.strictEqual(fixed[0].esc_history[9], fixed[0].esc);
  assert.strictEqual(fixed[1].refs[0].u, 'https://example.org/report');
  assert.strictEqual(run('guard.js', '--db', f).status, 0, 'fixed data should pass the guard');
});

test('auto_fix never invents escalation history', () => {
  const db = realDb();
  const partial = db.find(t => t.esc_history.length === 10);
  partial.esc_history = partial.esc_history.slice(0, 7);
  const none = db.find(t => t.hist_real === false && !t.esc_history.length);
  const f = writeDb(db);
  const r = run('auto_fix_db.js', '--db', f, '--write');
  assert.match(r.stdout, new RegExp('MANUAL ' + partial.id + ': esc_history has 7 of 10'));
  const after = JSON.parse(fs.readFileSync(f, 'utf8'));
  assert.strictEqual(after.find(t => t.id === partial.id).esc_history.length, 7, 'partial history must not be padded');
  if (none) assert.deepStrictEqual(after.find(t => t.id === none.id).esc_history, [], 'empty history must stay empty');
});

test('guard allows empty history only for theaters marked hist_real: false', () => {
  const db = realDb();
  const t = db.find(t => t.hist_real !== false);
  t.esc_history = [];
  const r = run('guard.js', '--db', writeDb(db));
  assert.strictEqual(r.status, 1);
  assert.match(r.stdout, new RegExp(t.id + ' esc_history length 0 \\(empty history requires hist_real: false\\)'));
  t.hist_real = false;
  assert.strictEqual(run('guard.js', '--db', writeDb(db)).status, 0);
});

// ---- audit ----
test('audit matches the QUALITY panel on the committed data', () => {
  const r = run('audit.js', '--strict');
  assert.strictEqual(r.status, 0, r.stdout);
});
test('audit --strict detects a stale QUALITY panel', () => {
  const db = realDb(); db[0].hist_real = !db[0].hist_real;
  const r = run('audit.js', '--strict', '--db', writeDb(db));
  assert.strictEqual(r.status, 1, r.stdout);
  assert.match(r.stdout, /out of date.*hist_backfilled/);
});

test('audit --update repairs a stale QUALITY panel and is a no-op when current', () => {
  const shell = path.join(tmpDir, 'shell.html');
  fs.copyFileSync(path.join(root, 'src/shell.html'), shell);
  assert.strictEqual(run('audit.js', '--update', '--shell', shell).status, 0);
  assert.strictEqual(fs.readFileSync(shell, 'utf8'), fs.readFileSync(path.join(root, 'src/shell.html'), 'utf8'), 'committed QAREPORT must already be current');

  const db = realDb(); db[0].hist_real = !db[0].hist_real; const f = writeDb(db);
  assert.strictEqual(run('audit.js', '--strict', '--db', f, '--shell', shell).status, 1);
  assert.strictEqual(run('audit.js', '--update', '--db', f, '--shell', shell).status, 0);
  const r = run('audit.js', '--strict', '--db', f, '--shell', shell);
  assert.strictEqual(r.status, 0, r.stdout);
});

// ---- classify_sources ----
test('classify_sources: dry run by default, never overrides, records the rule, idempotent', () => {
  const db = realDb();
  const t = db[0];
  const keep = { ...t.refs[0], source_type: 'NGO', source_type_basis: 'hand-classified' };
  t.refs = [
    keep,
    { t: 'x', u: 'https://edition.cnn.com/a', source_id: 'T-1' },                    // parent domain
    { t: 'x', u: 'https://www.example-ministry.gov.zz/b', source_id: 'T-2' },        // suffix rule
    { t: 'x', u: 'https://english.news.cn/c', source_id: 'T-3' },                    // state-affiliated
    { t: 'x', u: 'https://no-such-publisher.example/d', source_id: 'T-4', source_type: 'UNKNOWN' },
  ];
  const f = writeDb(db);
  const before = fs.readFileSync(f, 'utf8');
  assert.match(run('classify_sources.js', '--db', f).stdout, /would change/);
  assert.strictEqual(fs.readFileSync(f, 'utf8'), before, 'dry run must not write');

  assert.strictEqual(run('classify_sources.js', '--db', f, '--write').status, 0);
  const refs = JSON.parse(fs.readFileSync(f, 'utf8'))[0].refs;
  assert.deepStrictEqual(refs[0], keep, 'existing classification must be untouched');
  assert.strictEqual(refs[1].source_type, 'INVESTIGATIVE_JOURNALISM');
  assert.match(refs[1].source_type_basis, /via parent "cnn.com"/);
  assert.strictEqual(refs[2].source_type, 'GOVERNMENT');
  assert.match(refs[2].source_type_basis, /suffix rule/);
  assert.strictEqual(refs[3].source_type, 'UNKNOWN');
  assert.match(refs[3].source_type_basis, /state-owned or state-run/);
  assert.strictEqual(refs[4].source_type, 'UNKNOWN');
  assert.match(refs[4].source_type_basis, /not in the classification map/);
  assert.match(run('classify_sources.js', '--db', f).stdout, /^0 records would change/m, 'second run must be a no-op');
});

test('committed data is fully classified by the map (re-running changes nothing)', () => {
  assert.match(run('classify_sources.js').stdout, /^0 records would change/m);
});

// ---- sweep queue ----
test('docs/SWEEP_QUEUE.md is current and agrees with the audit', () => {
  const r = run('sweep_queue.js', '--stdout');
  assert.strictEqual(r.status, 0);
  assert.strictEqual(fs.readFileSync(path.join(root, 'docs/SWEEP_QUEUE.md'), 'utf8'), r.stdout, 'run `npm run sweep-queue` and commit');
  const queued = (r.stdout.match(/^\| \d+ \|/gm) || []).length;
  const audit = JSON.parse(run('audit.js', '--json').stdout);
  assert.strictEqual(queued, audit.by_check['25_sweep_lagging']);
});

test('sweep queue shows the newest brief verdict per theater', () => {
  const dir = path.join(tmpDir, 'sweeps');
  fs.mkdirSync(dir, { recursive: true });
  const id = realDb().find(t => t.esc >= 85).id;
  fs.writeFileSync(path.join(dir, '2026-01-01-a.md'), '| `' + id + '` | 1 Jan | **Nothing new found.** x | y |\n');
  fs.writeFileSync(path.join(dir, '2026-01-02-b.md'), '| `' + id + '` | 2 Jan | **New material.** x | y |\n');
  const r = run('sweep_queue.js', '--stdout', '--sweeps', dir);
  assert.strictEqual(r.status, 0, r.stderr);
  const row = r.stdout.split('\n').find(l => l.includes('`' + id + '`') && /^\| \d+ \|/.test(l));
  if (!row) return; // theater not lagging in this data; nothing to check
  assert.match(row, /New material \(\[2026-01-02-b\]\(sweeps\/2026-01-02-b\.md\)\) \|$/);
});

// ---- build / deliverable ----
test('index.html is up to date with src/', () => {
  const r = run('build.js', '--check');
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
});
test('index.html loads no external resources', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const tags = html.match(/<(link|script|img|iframe)\b[^>]*\b(href|src)=["']?https?:[^>]*>/gi) || [];
  assert.deepStrictEqual(tags, []);
  assert.doesNotMatch(html, /@import\s+url\(\s*["']?https?:/i);
  assert.doesNotMatch(html, /url\(\s*["']?https?:\/\/fonts\./i);
});
test('index.html embeds exactly the data in src/db.json', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(html.includes('const DB = ' + JSON.stringify(realDb()) + ';'));
  assert.ok(!html.includes('__MERIDIAN_DB__') && !html.includes('__MERIDIAN_FONTS__'), 'build tokens must be replaced');
});
