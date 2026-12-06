import { readdirSync, readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const notices = 'dist/notices',
  brand = 'node_modules/@letsimplfyi/brand';
mkdirSync(notices, { recursive: true });
for (const f of [
  'CREDITS.md',
  'LICENSE',
  'LICENSING.md',
  'content/LICENSE-CC-BY-NC-SA-4.0',
  ...readdirSync(brand + '/fonts')
    .filter((f) => f.endsWith('.txt'))
    .map((f) => brand + '/fonts/' + f),
])
  copyFileSync(f, notices + '/' + f.split('/').pop());
for (const f of ['CREDITS.md', 'LICENSE', 'LICENSE-CC-BY-SA-4.0', 'LICENSING.md'])
  copyFileSync(brand + '/' + f, notices + '/brand-' + f);
copyFileSync('node_modules/preact/LICENSE', notices + '/preact-LICENSE');
for (const [from, to] of [
  ['node_modules/@live-codes/clang-wasm/LICENSE', 'clang-wasm-LICENSE'],
  ['node_modules/@live-codes/clang-wasm/THIRD-PARTY-NOTICES.md', 'clang-wasm-THIRD-PARTY-NOTICES.md'],
  ['node_modules/@bjorn3/browser_wasi_shim/LICENSE-MIT', 'browser_wasi_shim-LICENSE-MIT'],
  ['node_modules/@bjorn3/browser_wasi_shim/LICENSE-APACHE', 'browser_wasi_shim-LICENSE-APACHE'],
  ['licenses/weblings-LICENSE', 'weblings-LICENSE'],
])
  copyFileSync(from, notices + '/' + to);
const files = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile() && !['sw.js', '_headers'].includes(e.name))
  .map((e) => (e.parentPath + '/' + e.name).slice(5))
  .sort();
const hash = createHash('sha256');
for (const f of files) hash.update(f).update(readFileSync('dist/' + f));
const sw = readFileSync('public/sw.js', 'utf8');
hash.update(sw);
writeFileSync(
  'dist/sw.js',
  sw
    .replace('__VERSION__', hash.digest('hex').slice(0, 16))
    .replace(
      /\/\*PRECACHE\*\/\s*\[\]/,
      JSON.stringify(files.map((f) => (f.endsWith('index.html') ? '/' + f.slice(0, -10) : '/' + f))),
    ),
);
