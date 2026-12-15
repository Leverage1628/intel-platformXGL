#!/usr/bin/env node
// Browser smoke test: opens index.html offline in headless Chromium, then every board,
// filter, export, and every tab of every theater. Fails on any page error or external request.
// Needs Playwright with Chromium (CI installs it; locally: npm i --no-save playwright && npx playwright install chromium).
// Usage: node scripts/smoke.js [file.html]
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) {
  console.error('smoke: Playwright is not installed. Run: npm i --no-save playwright && npx playwright install chromium');
  process.exit(2);
}

(async () => {
  const file = path.resolve(process.argv[2] || path.join(__dirname, '../index.html'));
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ offline: true })).newPage();
  const errors = new Map();
  const external = new Set();
  let where = 'load';
  page.on('pageerror', e => { const k = e.message.split('\n')[0]; if (!errors.has(k)) errors.set(k, []); errors.get(k).push(where); });
  page.on('request', r => { if (!/^(file|data|blob):/.test(r.url())) external.add(r.url()); });
  // Run fn in the page; rethrow its error asynchronously so it reaches 'pageerror' and the sweep continues.
  const call = (fn, arg) => page.evaluate(([fn, arg]) => {
    try { window[fn](...(arg === undefined ? [] : [].concat(arg))); } catch (e) { setTimeout(() => { throw e; }); }
  }, [fn, arg]);

  await page.goto('file://' + file, { waitUntil: 'load' });
  await page.waitForTimeout(500);

  // Every global open*() function is a board or overlay.
  const boards = await page.evaluate(() => Object.keys(window).filter(k => /^open[A-Z]/.test(k) && typeof window[k] === 'function'));
  for (const f of boards) { where = 'board ' + f; await call(f); await page.waitForTimeout(40); await call('closeOverlay'); }
  for (const f of ['all', 'africa', 'conflict', 'critical', 'deescalating', 'escalating', 'latam', 'watch']) {
    where = 'filter ' + f; await page.evaluate(f => { try { setF(f, document.body); } catch (e) { setTimeout(() => { throw e; }); } }, f);
  }
  await page.evaluate(() => setF('all', document.body));
  for (const f of ['exportCSV', 'exportKML']) { where = f; await call(f); }

  const ids = await page.evaluate(() => DB.map(d => d.id));
  for (const id of ids) {
    where = 'theater ' + id; await call('pick', id); await page.waitForTimeout(20);
    const n = await page.$$eval('.tab', t => t.length);
    for (let i = 0; i < n; i++) {
      where = 'theater ' + id + ' tab ' + i;
      await page.evaluate(i => { const t = document.querySelectorAll('.tab')[i]; try { t && t.click(); } catch (e) { setTimeout(() => { throw e; }); } }, i);
    }
  }
  await page.waitForTimeout(300);
  await browser.close();

  console.log('smoke: ' + boards.length + ' boards, ' + ids.length + ' theaters swept');
  for (const [msg, at] of errors) console.log('ERROR ' + msg + '\n   at: ' + at.slice(0, 6).join(' | ') + (at.length > 6 ? ' (+' + (at.length - 6) + ' more)' : ''));
  for (const u of external) console.log('ERROR external request: ' + u);
  const bad = errors.size + external.size;
  console.log(bad ? 'SMOKE FAIL' : 'SMOKE PASS');
  process.exit(bad ? 1 : 0);
})();
