import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { COMPILERS } from '../src/live-config.js';

const sw = readFileSync('dist/sw.js', 'utf8');
assert(!sw.includes('__VERSION__'));
const shell = JSON.parse(sw.match(/FILES\s*=\s*(\[.*?\]);/)[1]);
assert(shell.includes('/') && shell.includes('/runner/') && shell.includes('/manifest.webmanifest'));
for (const f of shell) assert(existsSync('dist' + f), f);

for (const page of ['index.html', 'runner/index.html']) {
  const html = readFileSync('dist/' + page, 'utf8');
  assert(
    !/<style\b|\s(?:style|on\w+)\s*=|<script\b(?![^>]*\bsrc=)|(?:src|href)=["'](?:[\w+.-]+:|\/\/)/i.test(
      html,
    ),
    `Inline code, style or external host in ${page}`,
  );
  for (const [, path] of html.matchAll(/(?:src|href)="(\/[^"#]+)"/g))
    assert(shell.includes(path), `${page}: ${path} not precached`);
}

// Headers: the app's own document keeps the brand policy (plus frame-src); only /runner/* may reach the compiler hosts.
const blocks = new Map();
let current;
for (const line of readFileSync('dist/_headers', 'utf8').split('\n')) {
  if (/^\S/.test(line)) blocks.set((current = line.trim()), {});
  else if (/^\s+\S/.test(line)) {
    const [k, ...v] = line.trim().split(': ');
    blocks.get(current)[k] = v.join(': ');
  }
}
const brand = readFileSync('node_modules/@letsimplfyi/brand/public/_headers', 'utf8').match(
  /Content-Security-Policy: (.*)/,
)[1];
const main = brand.replace("frame-ancestors 'none'", "frame-src 'self'; frame-ancestors 'none'");
for (const path of ['/', '/index.html'])
  assert.equal(blocks.get(path)['Content-Security-Policy'], main, path);
const runner = blocks.get('/runner/*')['Content-Security-Policy'];
const hosts = [...new Set(Object.values(COMPILERS).map((c) => 'https://' + c.host))];
assert.equal(runner.match(/connect-src ([^;]*)/)[1], ["'self'", ...hosts].join(' '));
assert(
  !/\*|unsafe-eval'|https:(?!\/)/.test(runner.replace("'wasm-unsafe-eval'", '')),
  'runner policy is wider than the host list',
);
assert.equal(runner.match(/script-src ([^;]*)/)[1], "'self' 'wasm-unsafe-eval'");
for (const path of ['/*'])
  assert(
    !blocks.get(path)['Content-Security-Policy'],
    'a catch-all CSP would stack with the runner policy',
  );

// No compiler binaries ship with the site.
for (const f of readdirSync('dist', { recursive: true })) {
  const path = 'dist/' + f;
  if (statSync(path).isFile())
    assert(!/\.(wasm|gz|bundle)$/.test(f) && statSync(path).size < 2e6, `${f} should not be hosted here`);
}
console.log('Built pages, precache, headers and no hosted compiler binaries verified.');
