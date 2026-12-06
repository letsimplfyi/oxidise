# Browser compiler spike · 6 December 2026

> **Update, same day.** Newer projects (@live-codes/clang-wasm for C, Weblings for Rust) run end to end in Chrome and now power the live panel on branch and release `feature/live-compile`. This file records the earlier, weaker experiment; see HANDOFF.md for what ships.

**Keep Tier 1 as the default.** Desktop Chromium ran a compiled C program and rustc identified a moved value, but this is a large download and the Rust pack does not produce a browser-runnable executable. The experiment and full diagnostic are on local branch `spike/toolchain-pack`, under `spike/`. No compiler or policy exception is in the POC.

## What ran

One cold, headless Linux Chromium 131 session, loopback HTTP, fresh browser profile, unpacked local assets. A concurrent browser test was running. Times are observations, not device targets. Peak memory is Linux renderer RSS high-water mark (includes browser overhead, not just WASM); Rust followed C in the same renderer.

| | Raw / compressed bytes | Cold ready | Compile | Peak renderer RSS |
| --- | --- | --- | --- | --- |
| C: binji Clang + LLD + memfs + sysroot + shared.js | 60,371,901 / 19,172,863 (sum of gzip -6 files) | 1.79 s | 1.25 s, then 0.15 s link, 0.01 s run | 269 MiB |
| Rust: Mearman release `rustc-wasm-3b6974e6ee56` | 267,757,236 (manifest total) / 62,953,544 (release tar.gz) | 7.43 s to stage module and target libraries | 5.22 s hello object; 2.44 s ownership diagnostic | 858 MiB |

- [binji/wasm-clang](https://github.com/binji/wasm-clang), pinned `648c4a8`, last push December 2023. Clang alone is 31,214,472 bytes (gzip 10,573,508). The stock helper selects C++; we explicitly selected `-x c`. `puts("hello")` compiled, linked to WASM and printed `hello` in Chromium. This is an old Clang 8 sysroot, not today's C toolchain.
- [Mearman/wasm-rustc](https://github.com/Mearman/wasm-rustc), last push October 2026. Its stock loader expects a release `manifest.json` URL that returned HTTP 404. The manifest exists **inside** the archive. We staged the files locally and used its WASI adapter. The 131,045,565-byte rustc module produced a 4,992-byte **x86-64 object** for hello world (`--emit=obj`), not terminal output. The ownership example emitted `error[E0382]: borrow of moved value: s` before the adapter ended with `RuntimeError: unreachable`. Treat the diagnostic, exit status and successful object production as different signals.
- [bjorn3/wasm-rustc](https://github.com/bjorn3/wasm-rustc), last push April 2024; upstream tree lists `bin/rustc.wasm` at 80,679,800 bytes. Its browser example documents an expected linker failure. Inspected, not separately benchmarked. Neither repo's activity proves that its distributed compiler matches current stable.
- No attached Android device and no iOS Safari device were available. Mobile install, timing, peak memory and OS eviction remain open. Desktop responsive emulation does not settle them.

## Policy, hosting and licensing

An external, same-origin script attempting WASM compilation failed under `script-src 'self'`. The same probe succeeded under `script-src 'self' 'wasm-unsafe-eval'`. We did not need general `'unsafe-eval'`. Threaded Rust used `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` for shared memory. These are founder decisions **only for a future compiler context**. Keep main headers unchanged.

A WASM `i32.load` at offset zero returned zero inside one zero-initialized page. This is a linear-memory observation, not a definition of C null dereference: the C operation is undefined even when an underlying load would succeed. Compiler transformations and runtimes may instead trap. Teach native behavior using captured evidence.

[Cloudflare Pages limits](https://developers.cloudflare.com/pages/platform/limits/) specify **25 MiB per asset**. Both compiler modules exceed that. A future user-selected pack could publish immutable, digest-named chunks of at most 8 MiB on the same origin, show the complete download size before starting, verify every digest and mark the cached version ready only after the last check. Reassemble in a dedicated worker, bound resource usage, support removal and recover from eviction. The measured peak makes mobile tests necessary before approval. Chunked deployment and cache eviction were not tested.

Do not ship the spike binaries on the assumption that one licence covers everything. Binji glue: Apache-2.0; LLVM/Clang/LLD: Apache-2.0 with LLVM exceptions and upstream notices; audit the WASI libc/sysroot constituents separately. Exclude unused vasm. Rust compiler/library: MIT or Apache-2.0 plus third-party terms in the archive’s `share/doc/rustc/COPYRIGHT*.html` and `licenses/` (including LLVM exceptions); Mearman package declares MIT OR Apache-2.0; browser_wasi_shim ships both licence texts. A release needs a per-artifact notice inventory and applicable corresponding sources, added to CREDITS with the pack. No redistribution in this POC.
