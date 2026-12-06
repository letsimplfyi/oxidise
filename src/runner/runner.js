// Isolated page. The app embeds it after the learner agrees; only here may the browser contact the compiler hosts.
import clangGlue from '@live-codes/clang-wasm/iife?url';
import { CACHE, COMPILERS, bytes } from '../live-config.js';

const TIMEOUT_MS = 20000;
const origin = location.origin;
const workers = {};
let rustModule;
let queue = Promise.resolve();

const reply = (to, message) => to.postMessage(message, origin);
const url = (lang, file) => COMPILERS[lang].base + file;
const typeOf = (file) =>
  file.endsWith('.wasm')
    ? 'application/wasm'
    : file.endsWith('.json')
      ? 'application/json'
      : 'application/octet-stream';

async function isDownloaded(lang) {
  const cache = await caches.open(CACHE);
  for (const [file] of COMPILERS[lang].files) if (!(await cache.match(url(lang, file)))) return false;
  return true;
}

async function download(lang, progress) {
  const cache = await caches.open(CACHE);
  const total = bytes(lang);
  let done = 0;
  for (const [file, size, sha256] of COMPILERS[lang].files) {
    if (await cache.match(url(lang, file))) {
      done += size;
      progress(done, total);
      continue;
    }
    const response = await fetch(url(lang, file), { credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
    const chunks = [];
    let received = 0;
    const reader = response.body.getReader();
    for (;;) {
      const { done: end, value } = await reader.read();
      if (end) break;
      chunks.push(value);
      received += value.byteLength;
      progress(done + received, total);
    }
    if (received !== size)
      throw new Error(`${file} is ${received} bytes; expected ${size}. The host may have changed it.`);
    const blob = new Blob(chunks);
    const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()))]
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    if (digest !== sha256)
      throw new Error(`${file} does not match the checksum we expect. It was not saved.`);
    await cache.put(url(lang, file), new Response(blob, { headers: { 'content-type': typeOf(file) } }));
    done += size;
  }
}

function stop(lang) {
  workers[lang]?.worker.terminate();
  delete workers[lang];
}

function start(lang) {
  if (workers[lang]) return workers[lang].ready;
  const worker =
    lang === 'c'
      ? new Worker('/runner/c-worker.js')
      : new Worker(new URL('./rust-worker.js', import.meta.url), { type: 'module' });
  const ready = (async () => {
    const init =
      lang === 'c'
        ? { type: 'init', base: COMPILERS.c.base, cacheName: CACHE, glue: new URL(clangGlue, origin).href }
        : {
            type: 'init',
            module: (rustModule ??= await WebAssembly.compileStreaming(
              await (await caches.open(CACHE)).match(url('rust', 'rustc.wasm')),
            )),
          };
    return new Promise((resolve, reject) => {
      worker.onmessage = ({ data }) =>
        data.type === 'ready' ? resolve() : reject(new Error(data.message));
      worker.onerror = (e) => reject(new Error(e.message || 'Worker failed'));
      worker.postMessage(init);
    });
  })();
  workers[lang] = { worker, ready };
  ready.catch(() => stop(lang));
  return ready;
}

function execute(lang, job) {
  return new Promise(async (resolve) => {
    let timer;
    try {
      await start(lang);
      const { worker } = workers[lang];
      timer = setTimeout(() => {
        stop(lang);
        resolve({ type: 'error', message: `Stopped after ${TIMEOUT_MS / 1000} seconds.` });
      }, TIMEOUT_MS);
      worker.onmessage = ({ data }) => {
        clearTimeout(timer);
        resolve(data);
      };
      worker.onerror = (e) => {
        clearTimeout(timer);
        stop(lang);
        resolve({ type: 'error', message: e.message || 'Worker failed' });
      };
      worker.postMessage({ type: 'run', ...job });
    } catch (e) {
      clearTimeout(timer);
      resolve({ type: 'error', message: String((e && e.message) || e) });
    }
  });
}

addEventListener('message', async (event) => {
  if (event.origin !== origin || event.source !== parent) return;
  const { id, type, lang, code, stdin } = event.data ?? {};
  if (!COMPILERS[lang]) return;
  try {
    if (type === 'state')
      return reply(parent, { id, type: 'state', lang, downloaded: await isDownloaded(lang) });
    if (type === 'download') {
      await download(lang, (loaded, total) => reply(parent, { id, type: 'progress', lang, loaded, total }));
      return reply(parent, { id, type: 'state', lang, downloaded: true });
    }
    if (type === 'remove') {
      stop(lang);
      if (lang === 'rust') rustModule = undefined;
      const cache = await caches.open(CACHE);
      for (const [file] of COMPILERS[lang].files) await cache.delete(url(lang, file));
      return reply(parent, { id, type: 'state', lang, downloaded: false });
    }
    if (type === 'run') {
      queue = queue.then(async () => {
        const result = await execute(lang, {
          id,
          code: String(code).slice(0, 20000),
          stdin: String(stdin ?? '').slice(0, 2000),
        });
        reply(parent, { ...result, id, lang });
      });
    }
  } catch (e) {
    reply(parent, { id, type: 'error', lang, message: String((e && e.message) || e) });
  }
});
reply(parent, { type: 'hello' });
