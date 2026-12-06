// Optional external browser harness, following readrfc's PLAYWRIGHT_MODULE / CHROME convention.
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import track from '../content/track.json' with { type: 'json' };
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const csp = (await readFile('dist/_headers', 'utf8')).match(/Content-Security-Policy: (.*)/)[1];
const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.woff2': 'font/woff2',
  '.css': 'text/css',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
};
const server = http.createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  try {
    const f = 'dist' + (path === '/' ? '/index.html' : path);
    const data = await readFile(f);
    res.writeHead(200, {
      'Content-Type': mime[extname(f)] || 'text/plain',
      'Content-Security-Policy': csp,
    });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const ctx = await chromium.launchPersistentContext('', {
  executablePath: process.env.CHROME,
  args: ['--no-sandbox'],
  viewport: { width: 320, height: 720 },
  reducedMotion: 'reduce',
});
try {
  const page = await ctx.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (/violates.*security policy/i.test(m.text())) errors.push(m.text());
  });
  ctx.on('request', (r) => {
    if (!r.url().startsWith(base)) errors.push(r.url());
  });
  await page.goto(base);
  await page.waitForSelector('main li');
  assert.equal(await page.locator('main li').count(), 10);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller)
      await new Promise((ok) =>
        navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true }),
      );
  });
  if (process.env.INSTALL_TEST) {
    const cdp = await ctx.newCDPSession(page);
    const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors');
    assert.deepEqual(installabilityErrors, []);
    console.log('Desktop installability checks passed with local icons.');
  }
  await ctx.setOffline(true);
  await page.reload();
  await page.getByRole('link', { name: 'Open unit' }).click();
  for (const l of track.units[2].levels) {
    const all = l.parts.flatMap((p) => p.steps);
    await page
      .getByRole('listitem')
      .filter({ has: page.getByRole('heading', { name: l.title, exact: true }) })
      .getByRole('link')
      .click();
    for (const [i, s] of all.entries()) {
      await page.getByText(s.prompt, { exact: true }).waitFor();
      if (s.type === 'reorder') {
        for (const [j, n] of s.answer.entries()) {
          const item = page
            .getByRole('listitem')
            .filter({ has: page.getByText(s.lines[n], { exact: true }) });
          while ((await item.evaluate((el) => Array.from(el.parentElement.children).indexOf(el))) > j) {
            await item.getByRole('button', { name: /^Up:/ }).focus();
            await page.keyboard.press('Enter');
          }
        }
      } else if (s.options || s.type === 'spot-bug') await page.getByRole('radio').nth(s.answer).check();
      else if (s.accepted) await page.getByRole('textbox').fill(s.accepted[0]);
      if (s.hints) {
        await page.getByRole('button', { name: 'Check', exact: true }).click();
        await page.getByText(/^Correct\./).waitFor();
      }
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        'overflow ' + s.id,
      );
      await page
        .getByRole('button', { name: i === all.length - 1 ? 'Finish level' : 'Next', exact: true })
        .click();
    }
    await page.getByRole('heading', { name: 'Level receipt' }).waitFor();
    await page.getByRole('link', { name: 'Levels', exact: true }).click();
  }
  await page.getByRole('link', { name: 'Settings' }).click();
  for (const box of await page.getByRole('checkbox').all()) await box.check();
  await page.reload();
  await page.locator('html[data-colour=reduced]').waitFor();
  assert.equal(await page.locator('input:checked').count(), 3);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export progress' }).click();
  const file = await (await download).path();
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await page.getByText(/Could not import/).waitFor();
  await page.locator('input[type=file]').setInputFiles(file);
  await page.getByText('Progress imported.').waitFor();
  // Fresh progress for a keyboard-only error → hint → reveal path.
  await page.evaluate(() => localStorage.clear());
  await page.goto(base + '/#/unit/u3/l21/2');
  await page.reload();
  async function tabTo(target) {
    for (let n = 0; n < 50; n++) {
      if (await target.evaluate((el) => el === document.activeElement)) return;
      await page.keyboard.press('Tab');
    }
    throw Error('unreachable control');
  }
  const first = page.getByRole('radio').first();
  await tabTo(first);
  await page.keyboard.press('Space');
  for (const label of ['Check', 'Hint', 'Reveal answer', 'Next']) {
    await tabTo(page.getByRole('button', { name: label, exact: true }));
    await page.keyboard.press('Enter');
  }
  await page.getByText(track.units[2].levels[0].parts[0].steps[2].prompt, { exact: true }).waitFor();
  await page.goto(base + '/#/unit/u3/l26/4');
  await page.getByText('Captured from a native run').waitFor();
  for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    // Existing same-origin CSSOM is usable even under strict CSP.
    await page.evaluate(() =>
      document.styleSheets[0].insertRule(':root:root {font-size:225% !important}', 0),
    );
    assert(
      await page.evaluate(
        () =>
          parseFloat(getComputedStyle(document.documentElement).fontSize) >= 36 &&
          document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${scheme}.png` });
  }
  assert.deepEqual(errors, []);
  console.log(
    'Completed all six levels offline at 320px, persisted settings, file round-trip and 200% reflow.',
  );
} finally {
  await ctx.close();
  server.close();
}
