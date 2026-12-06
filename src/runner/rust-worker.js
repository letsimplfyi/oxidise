// Adapted from worker.js in Weblings (https://github.com/AngelOnFira/weblings), MIT, Copyright (c) 2026 Forest Anderson.
// One rustc.wasm run compiles and links; the produced WASI program then runs here, in this worker.
import { Fd, File, Directory, OpenFile, PreopenDirectory, WASI } from '@bjorn3/browser_wasi_shim';
import { CACHE, COMPILERS } from '../live-config.js';

let rustc, sysroot;
const text = new TextDecoder();

// RIWB1 bundle: "RIWB1\n", u32le index length, JSON index {files:[{p,o,l}]}, then file bytes.
function parseBundle(bytes) {
  if (text.decode(bytes.subarray(0, 6)) !== 'RIWB1\n') throw new Error('Unexpected sysroot bundle format');
  const length = new DataView(bytes.buffer, bytes.byteOffset + 6, 4).getUint32(0, true);
  const index = JSON.parse(text.decode(bytes.subarray(10, 10 + length)));
  const start = 10 + length;
  const files = new Map();
  for (const f of index.files)
    if (f.p !== 'manifest.json') files.set(f.p, new File(bytes.slice(start + f.o, start + f.o + f.l)));
  return files;
}

function sysrootDirectory() {
  const root = new Map();
  for (const [path, file] of sysroot) {
    const parts = path.split('/');
    const name = parts.pop();
    let dir = root;
    for (const part of parts) {
      if (!dir.has(part)) dir.set(part, new Map());
      dir = dir.get(part);
    }
    dir.set(name, file);
  }
  const build = (m) => new Directory([...m].map(([k, v]) => [k, v instanceof Map ? build(v) : v]));
  return new PreopenDirectory(
    '/sysroot',
    [...root].map(([k, v]) => [k, v instanceof Map ? build(v) : v]),
  );
}

class Capture extends Fd {
  text = '';
  decoder = new TextDecoder();
  fd_write(data) {
    this.text += this.decoder.decode(data, { stream: true });
    return { ret: 0, nwritten: data.byteLength };
  }
}

async function run({ code, stdin }) {
  const log = new Capture();
  const work = new PreopenDirectory('/work', [['main.rs', new File(new TextEncoder().encode(code))]]);
  const args = [
    'rustc',
    '/work/main.rs',
    '--sysroot',
    '/sysroot',
    '-Zunstable-options',
    '--target',
    'wasm32-wasip1',
    '--edition',
    '2024',
    '-Cpanic=abort',
    '-o',
    '/work/prog.wasm',
  ];
  const fds = [new Capture(), log, log, new PreopenDirectory('/tmp', []), sysrootDirectory(), work];
  const wasi = new WASI(args, ['CLIF2WASM_OBJECT=1'], fds, { debug: false });
  const instance = await WebAssembly.instantiate(rustc, { wasi_snapshot_preview1: wasi.wasiImport });
  try {
    wasi.start(instance);
  } catch (e) {
    if (!log.text.trim()) log.text += String((e && e.message) || e);
  }
  const diagnostics = log.text.replaceAll('/work/main.rs', 'main.rs').trim();
  const program = work.dir.contents.get('prog.wasm');
  if (!program?.data?.length) return { ok: false, phase: 'compile', diagnostics };

  const out = new Capture();
  const err = new Capture();
  const wasiProgram = new WASI(
    ['prog'],
    [],
    [
      new OpenFile(new File(new TextEncoder().encode(stdin))),
      out,
      err,
      new PreopenDirectory('/sandbox', []),
    ],
    { debug: false },
  );
  try {
    const { instance: prog } = await WebAssembly.instantiate(program.data.slice().buffer, {
      wasi_snapshot_preview1: wasiProgram.wasiImport,
    });
    const exit = wasiProgram.start(prog);
    return {
      ok: exit === 0,
      phase: 'run',
      exit,
      stdout: out.text,
      stderr: err.text.replaceAll('/work/main.rs', 'main.rs'),
      diagnostics,
    };
  } catch (e) {
    // A Rust panic with panic=abort ends as a WebAssembly trap after the message is written.
    return {
      ok: false,
      phase: 'run',
      exit: null,
      stdout: out.text,
      stderr: err.text.replaceAll('/work/main.rs', 'main.rs') || String((e && e.message) || e),
      diagnostics,
    };
  }
}

onmessage = async ({ data }) => {
  try {
    if (data.type === 'init') {
      rustc = data.module;
      const hit = await (await caches.open(CACHE)).match(COMPILERS.rust.base + 'sysroot-wasip1.bundle');
      if (!hit) throw new Error('Rust standard library is not downloaded');
      sysroot = parseBundle(new Uint8Array(await hit.arrayBuffer()));
      postMessage({ type: 'ready' });
    } else if (data.type === 'run') {
      postMessage({ type: 'result', id: data.id, ...(await run(data)) });
    }
  } catch (e) {
    postMessage({ type: 'error', id: data.id, message: String((e && e.message) || e) });
  }
};
