# Reproduce the local measurement

Linux, Chromium, Playwright available outside the app. Stage in a temporary `PACK_DIR`, never under the production `public/` directory:

1. From [binji/wasm-clang at 648c4a8](https://github.com/binji/wasm-clang/tree/648c4a89997a351eef75cdaec3ef5b89d4937dec), stage `clang`, `lld`, `memfs`, `sysroot.tar` and `shared.js` in the root of `PACK_DIR`.
1. Unpack [Mearman's release tarball](https://github.com/Mearman/wasm-rustc/releases/tag/rustc-wasm-3b6974e6ee56) into `PACK_DIR/pack`. The release archive contains the manifest missing from the standalone release URL.
1. Bundle `packages/wasm-rustc/src/wasi.ts` from [a36627a](https://github.com/Mearman/wasm-rustc/tree/a36627a66a21d05bdad770428d4a6f18b52079e8) into `PACK_DIR/wasi.js` with esbuild (`--bundle --format=esm`) and `@bjorn3/browser_wasi_shim` 0.4.2 available in that staging directory. No packages are installed into oxidise.
1. Set `PACK_DIR`, `CHROME` and `PLAYWRIGHT_MODULE`; run `node spike/bench.mjs`. The temporary server binds loopback and supplies experimental headers for the spike only. `desktop.txt` is actual output including the rustc diagnostic. See `SPIKE.md` for measurement limits, licence checks and the proposed pack boundary.
