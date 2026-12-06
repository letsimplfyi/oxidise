// Third-party compiler files. Size and SHA-256 are checked after download; a mismatch discards the file.
// C digests are from the package's own asset-receipts.js. Rust digests were computed from the files on 6 December 2026.
export const CACHE = 'toolchain-v1'; // must not start with oxidise-: the service worker prunes that prefix
export const COMPILERS = {
  c: {
    label: 'C',
    tool: 'Clang 22.1.8 and LLD, built for WebAssembly by @live-codes/clang-wasm 0.3.0',
    host: 'cdn.jsdelivr.net',
    base: 'https://cdn.jsdelivr.net/npm/@live-codes/clang-wasm@0.3.0/assets/',
    files: [
      ['runtime-manifest.v1.json', 876, '1420808d0391ff2d8a2fdf2a9f6bbce8f728e06b1ed1651029ed80b226101444'],
      ['bin/memfs.wasm.gz', 38702, 'cbca9e27ceafbca840603a39fc71e4f83bfb085237c8eab84fd0401ac76806c7'],
      ['bin/clang.wasm.gz', 15721977, 'b1174438d9a67b7ff11e623541b9a0572c024a9e798084b9b021dd9da2da0874'],
      ['bin/lld.wasm.gz', 7837837, 'f842a9b5df3c6d326f0260bfd313c11c2e22bc8b8ae0387deede9a4af55779cd'],
      ['bin/sysroot.tar.gz', 5401380, '195e8083bace1baf86014f134a210db354cd77825988eaac7d262161cf496c4f'],
    ],
  },
  rust: {
    label: 'Rust',
    tool: 'rustc for WebAssembly, built and hosted by the Weblings project',
    host: 'weblings.forest-anderson.ca',
    base: 'https://weblings.forest-anderson.ca/rustc/',
    files: [
      ['rustc.wasm', 87871387, '41412081eefc3e08ec5664ed0748902a7e575e1f267898dcc64d412702df7e83'],
      [
        'sysroot-wasip1.bundle',
        71313335,
        '6dba13d6077cb7936ed6661cd1087bc9e92dc1d8b35903ecf22881c97ac3980b',
      ],
    ],
  },
};
export const bytes = (lang) => COMPILERS[lang].files.reduce((n, f) => n + f[1], 0);
export const megabytes = (lang) => Math.round(bytes(lang) / 1e6);
