// Network test: downloads the real compilers (about 190 MB) and drives the app in Chromium under the built _headers.
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
};

// Pages-style header rules: every matching block applies; repeated headers are joined with ", ".
const rules = [];
for (const line of (await readFile('dist/_headers', 'utf8')).split('\n')) {
  if (/^\S/.test(line)) rules.push([line.trim(), {}]);
  else if (/^\s+\S/.test(line)) {
    const [k, ...v] = line.trim().split(': ');
    rules.at(-1)[1][k] = v.join(': ');
  }
}
const headersFor = (path) => {
  const out = {};
  for (const [pattern, h] of rules) {
    const hit = pattern.endsWith('*') ? path.startsWith(pattern.slice(0, -1)) : pattern === path;
    if (hit) for (const [k, v] of Object.entries(h)) out[k] = out[k] ? `${out[k]}, ${v}` : v;
  }
  return out;
};
const server = http.createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  const file = 'dist' + (path.endsWith('/') ? path + 'index.html' : path);
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': mime[extname(file)] || 'text/plain', ...headersFor(path) });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
// BASE_URL tests a deployed site instead of the local dist (for example https://oxidise.letsimpl.fyi).
const base = process.env.BASE_URL || `http://127.0.0.1:${server.address().port}`;
const context = await chromium.launchPersistentContext('', {
  executablePath: process.env.CHROME,
  args: ['--no-sandbox'],
  viewport: { width: 390, height: 900 },
});
const page = await context.newPage();
const external = [],
  violations = [],
  problems = [];
context.on('request', (r) => {
  const o = new URL(r.url()).origin;
  if (!r.url().startsWith('data:') && !r.url().startsWith('blob:') && o !== base) external.push(o);
});
page.on('console', (m) => /Content Security Policy|violates/i.test(m.text()) && violations.push(m.text()));
page.on('pageerror', (e) => problems.push(e.message));
if (process.env.DEBUG) {
  page.on('console', (m) => console.log('[console]', m.text().slice(0, 300)));
  page.on('requestfailed', (r) => console.log('[failed]', r.url().slice(0, 120), r.failure()?.errorText));
  page.on(
    'response',
    (r) => !r.url().startsWith(base) && console.log('[response]', r.status(), r.url().slice(0, 120)),
  );
}

async function live(hash, { answer } = {}) {
  await page.goto(base + '/' + hash);
  if (answer) {
    await page.getByRole('radio').nth(answer.option).check();
    await page.getByRole('button', { name: 'Check', exact: true }).click();
    await page.getByText(/^Correct\./).waitFor();
  }
  await page.getByRole('button', { name: 'Run this code' }).click();
}
async function enable(label) {
  const before = external.length;
  await page.getByText(label).waitFor();
  assert.equal(external.length, before, 'no third-party request before the learner agrees');
  await page.getByRole('button', { name: /^Download and enable/ }).click();
  await page.getByRole('button', { name: 'Run', exact: true }).waitFor({ timeout: 600000 });
}
async function run(match) {
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  try {
    await page.getByText(match).first().waitFor({ timeout: 120000 });
  } catch (e) {
    console.log('PANEL TEXT:', await page.locator('.ls-live').innerText());
    throw e;
  }
}

try {
  await page.goto(base);
  await page.waitForSelector('main li');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  assert.equal(external.length, 0, 'plain app use contacts nobody else');

  // C: input, a compile error, then a warning that the package hides on success.
  await live('#/unit/u3/l22/1');
  await enable('cdn.jsdelivr.net');
  await run('Exit status 0');
  const code = page.getByRole('textbox', { name: 'Program', exact: true });
  await code.fill('#include <stdio.h>\nint main(void){int x;printf("%d\\n",x);return 0;}');
  await run(/uninitialized/);
  await page.getByText('Output', { exact: true }).waitFor();
  await code.fill('int main(void){int *p = 3; return p}');
  await run('The program did not compile.');
  await code.fill('#include <stdio.h>\nint main(void){for(;;){}return 0;}');
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await page.getByText(/Stopped after/).waitFor({ timeout: 60000 });
  await code.fill('#include <stdio.h>\nint main(void){puts("after the timeout");return 0;}');
  await run('after the timeout');
  console.log('C: run, warning, compile error, timeout and recovery passed.');

  // Rust: the compile-or-not step reveals the panel only after the learner answers.
  await live('#/unit/u3/l26/6', { answer: { option: 1 } });
  await enable('weblings.forest-anderson.ca');
  await run(/borrow of moved value|E0382/);
  const rcode = page.getByRole('textbox', { name: 'Program', exact: true });
  await rcode.fill('fn main() { let v: Vec<i32> = Vec::new(); println!("{}", v[3]); }');
  await run(/index out of bounds/);
  await rcode.fill('fn main() { let b = Box::new(8); println!("{}", *b); }');
  await run('Exit status 0');
  console.log('Rust: diagnostic, panic and run passed.');

  // Offline: both compilers must run from the browser cache.
  await context.setOffline(true);
  await live('#/unit/u3/l22/1');
  await page.getByRole('button', { name: 'Run', exact: true }).waitFor({ timeout: 60000 });
  await run('Exit status 0');
  await live('#/unit/u3/l21/5', { answer: { option: 0 } });
  await page.getByRole('button', { name: 'Run', exact: true }).waitFor({ timeout: 60000 });
  await run('Exit status 0');
  await context.setOffline(false);
  console.log('Offline run from cache passed.');

  await page.getByRole('button', { name: /^Remove download/ }).click();
  await live('#/unit/u3/l21/5', { answer: { option: 0 } });
  await page.getByRole('button', { name: /^Download and enable/ }).waitFor();
  console.log('Remove download passed.');

  assert.deepEqual([...new Set(external)].sort(), [
    'https://cdn.jsdelivr.net',
    'https://weblings.forest-anderson.ca',
  ]);
  assert.deepEqual(violations, []);
  assert.deepEqual(problems, []);
  console.log('Only the two disclosed hosts were contacted; no CSP violations.');
} finally {
  await context.close();
  server.close();
}
