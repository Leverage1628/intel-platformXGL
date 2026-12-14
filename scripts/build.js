#!/usr/bin/env node
// MERIDIAN builder: src/db.json + src/fonts/ + src/shell.html -> index.html (single-file deliverable).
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
// Fonts: src/fonts/fonts.css with each url(file.woff2) inlined as a data: URI, so the page works offline.
const fontToken = '/*__MERIDIAN_FONTS__*/';
if (shell.split(fontToken).length !== 2) {
  console.error('BUILD ABORTED: src/shell.html must contain the fonts token exactly once');
  process.exit(1);
}
const fontDir = path.join(root, 'src/fonts');
const fontCss = fs.readFileSync(path.join(fontDir, 'fonts.css'), 'utf8')
  .replace(/^\/\*[\s\S]*?\*\/\n/, '') // drop the file's header comment
  .replace(/url\(([^)]+\.woff2)\)/g, (m, f) =>
    'url(data:font/woff2;base64,' + fs.readFileSync(path.join(fontDir, f)).toString('base64') + ')');

// Function replacers: avoid String.replace treating "$&" etc. in the data as patterns.
const out = shell
  .replace(fontToken, () => fontCss)
  .replace(token, () => 'const DB = ' + JSON.stringify(db) + ';');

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
