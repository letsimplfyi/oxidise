# Credits and licences

## Lessons

Duc-Tam Nguyen, [The Little Book of C](https://little-book-of.github.io/c/books/en-US/book.html), [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). We condensed each topic into new snippets, predictions and comparisons; added Rust exercises, native captures and a two-gap rewrite. Adaptations use the same licence. Each level links its specific section.

| Level | Adapted book step |
| --- | --- |
| Where does the value live? | 21, Understanding Memory Layout |
| Representing absence | 22, Pointers and Addresses |
| Who releases the allocation? | 25, Dynamic Memory Allocation |
| The last owner | 26, Memory Leaks and Undefined Behavior |
| One buffer or two? | 29, Deep vs Shallow Copies |
| Student records | 30, Practice: Manual Memory Management |

Rust examples and grading rules written for these lessons; no copied Rust book or rustlings text. Native evidence from [GCC](https://gcc.gnu.org), [sanitizers](https://github.com/google/sanitizers) and [rustc](https://github.com/rust-lang/rust); exact versions in each transcript. Review-box numbering inspired by Sebastian Leitner’s spaced repetition system; no review scheduler ships.

## Interface and code

- Vysakh Premkumar and letsimpl.fyi contributors: [brand](https://github.com/letsimplfyi/brand), CSS/components and build conventions (AGPL-3.0-or-later), tokens and design (CC BY-SA 4.0). Atomic shell caching and hash navigation informed by [commoner](https://github.com/letsimplfyi/commoner) and [readrfc](https://github.com/letsimplfyi/readrfc). Build bundles the unmodified brand package locally.
- [Paul Tol](https://sronpersonalpages.nl/~pault/): functional status palette via brand. Redundant cues follow [Okabe and Ito](https://jfly.uni-koeln.de/color/) and [W3C WCAG](https://www.w3.org/WAI/WCAG22/). See upstream [credits](https://github.com/letsimplfyi/brand/blob/main/CREDITS.md).
- [Atkinson Hyperlegible Project Authors and Braille Institute](https://brailleinstitute.org/freefont): Mono and Next, packaged by Fontsource. [Courier Prime Project Authors](https://github.com/quoteunquoteapps/CourierPrime) and [Noto Project](https://github.com/notofonts/malayalam): additional font faces in upstream CSS. All SIL OFL 1.1; notices accompany the build.
- Jason Miller and contributors: [Preact](https://preactjs.com); Evan You and contributors: [Vite](https://vite.dev); Preact team: [preset-vite](https://github.com/preactjs/preset-vite). MIT.

## Live compilers (third party, downloaded only if the learner agrees)

We did not write, build or host any compiler. The "Run this code" panel downloads these files from their hosts into the learner's own browser, checks them against published SHA-256 digests, and runs them there. The learner is told this, with the host and size, before anything is fetched. These projects and their output are provided under their own licences, as is, and we take no responsibility for them. Their licences and notices ship with the build in `/notices/`.

- **C.** [@live-codes/clang-wasm](https://github.com/live-codes/clang-wasm) 0.3.0 (MIT), pinned, files served by [jsDelivr](https://www.jsdelivr.com). Builds of [LLVM](https://llvm.org) 22.1.8 (Clang and LLD, Apache-2.0 WITH LLVM-exception) and [wasi-libc](https://github.com/WebAssembly/wasi-libc) with libc++ headers. Its glue script is included in our build. Its bundled components are [@wasm-idle/llvm-core](https://www.npmjs.com/package/@wasm-idle/llvm-core) (MIT AND Apache-2.0 WITH LLVM-exception), fflate (MIT) and browser_wasi_shim. The package's own `THIRD-PARTY-NOTICES.md` lists the remaining sysroot licences and is copied to `/notices/clang-wasm-THIRD-PARTY-NOTICES.md`.
- **Rust.** [Weblings](https://github.com/AngelOnFira/weblings) by Forest Anderson (MIT), which provides `rustc.wasm` and the standard-library bundle at `weblings.forest-anderson.ca`. It builds on rustc (MIT OR Apache-2.0) with [bjorn3's](https://github.com/bjorn3/rust) WebAssembly patches, Cranelift and waffle. Our `src/runner/rust-worker.js` is adapted from Weblings' `worker.js` (MIT, Copyright (c) 2026 Forest Anderson), with the notice kept in the file and in `/notices/weblings-LICENSE`. We have not audited every licence inside the Weblings bundle; the project and rustc's own licence files are the reference.
- **WASI runtime.** [@bjorn3/browser_wasi_shim](https://github.com/bjorn3/browser_wasi_shim) 0.4.2 (MIT OR Apache-2.0), bundled into our Rust worker.
- **Earlier research** into Mearman/wasm-rustc, bjorn3/wasm-rustc, binji/wasm-clang, Wasmer, devtoolry/clang-in-browser, Derle and BertalanD/browsercc informed the choice. Nothing from them ships.
