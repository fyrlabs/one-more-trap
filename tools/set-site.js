// Sets the site's name and address. Link previews need a full address, so it lives in index.html, and the game reads it
// from there too. With no address set, the game uses wherever it is being served from.
// Usage: node tools/set-site.js "https://example.com/game/" "Game name" [folder to write to]
const fs = require('fs'),
  path = require('path');

const ROOT = path.join(__dirname, '..');
const [address, name, folder = ROOT] = process.argv.slice(2);
if (!/^https:\/\/\S+$/.test(address || '') || !name) {
  console.error('Usage: node tools/set-site.js <https address> <name> [folder]');
  process.exit(1);
}

const escaped = words => words.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
let page = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

// Puts `value` in place of what stands between `before` and `after`.
function set(before, after, value) {
  const from = page.indexOf(before) + before.length,
    to = page.indexOf(after, from);
  if (from < before.length || to < 0) throw new Error('Not found in index.html: ' + before);
  page = page.slice(0, from) + escaped(value) + page.slice(to);
}

set('<title>', '</title>', name);
set('og:title" content="', '"', name);
set('og:url" content="', '"', address);
set('og:image" content="', '"', new URL('assets/preview.png', address).href);
set('role="application" aria-label="', '.', name);
fs.writeFileSync(path.join(folder, 'index.html'), page);
console.log(name, 'at', address);
