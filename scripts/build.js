#!/usr/bin/env node
// MERIDIAN builder: src/db.json + src/shell.html -> index.html (single-file deliverable).
// Usage:
//   node scripts/build.js            run guard, then write index.html
//   node scripts/build.js out.html   write to another file
//   node scripts/build.js --check    rebuild in memory, fail if index.html differs (CI)
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const check = args.includes('--check');
const outArg = args.find(a => !a.startsWith('--'));
const outFile = path.resolve(root, outArg || 'index.html');

try {
  execFileSync(process.execPath, [path.join(__dirname, 'guard.js')], { stdio: 'inherit' });
} catch (e) {
  console.error('BUILD ABORTED: guard failed');
  process.exit(1);
}

const db = JSON.parse(fs.readFileSync(path.join(root, 'src/db.json'), 'utf8'));
const shell = fs.readFileSync(path.join(root, 'src/shell.html'), 'utf8');
const token = 'const DB = /*__MERIDIAN_DB__*/;';
if (shell.split(token).length !== 2) {
  console.error('BUILD ABORTED: src/shell.html must contain the DB token exactly once');
  process.exit(1);
}
// Function replacer: avoids String.replace treating "$&" etc. in the data as patterns.
const out = shell.replace(token, () => 'const DB = ' + JSON.stringify(db) + ';');

if (check) {
  const current = fs.existsSync(outFile) ? fs.readFileSync(outFile, 'utf8') : '';
  if (current !== out) {
    console.error('BUILD CHECK FAILED: ' + path.relative(root, outFile) +
      ' is out of date with src/. Run `npm run build` and commit the result.');
    process.exit(1);
  }
  console.log('build check OK: ' + path.relative(root, outFile) + ' matches src/');
  process.exit(0);
}

fs.writeFileSync(outFile, out);
console.log('built ' + path.relative(root, outFile) + ' (' + (Buffer.byteLength(out) / 1024).toFixed(0) + ' KB, ' + db.length + ' theaters)');
