# Founder handoff · 6 December 2026

**Try it:** `npm ci && npm run build && npm run preview`. Select **Open unit** under Working with Memory. Start with **The last owner** to see a real native leak report and Rust move diagnostic, or go directly to **Student records** for the two-part rewrite. Levels never lock. The six levels contain 39 steps and all nine requested exercise types.

## Decisions before release

- Review `src/strings.js` (all product controls are drafts), `content/track.json` (educational prose, solutions, attributions), and `LICENSING.md`. Adapted lessons are non-commercial. Confirm code AGPL-3.0-or-later, lessons BY-NC-SA 4.0, brand under its own terms. No Rust book, rustlings or Rust By Example text was copied.
- Brand AGENTS forbids creating real product labels or brand material. Neutral POC controls require founder approval; all identity assets are missing in `assets/manifest.json`. No borrowed sibling app icon. Provide real icons before release. Solid local test fixtures were used for installability checks and removed from the delivery build.
- Completion receipts use `.ls-level-receipt` in interface mono pending a decision on Courier Prime. Local upstream candidates: wrapping code/transcript block, stacked comparison table, plain level receipt. No brand files changed.
- Cloudflare Pages is configured, not provisioned. Check repository/source URL and corresponding source availability, domain and secrets before deployment. The app's own pages keep the brand CSP plus `frame-src 'self'`; see Live compilation below for the founder-approved exception.
- Live comparisons: brand package/tokens v0.3.0 at `bbd8e9d`; commoner and readrfc use vendored no-build shells, hash routes, node:test and atomic service-worker caching. This project uses the requested brand Vite pipeline plus their route/cache/test patterns. Commoner’s package actually declares AGPL-3.0-only. Book latest release v0.5.0; online chapter 1 TOC has no step 10. Numbering here uses explicit source IDs.

## Verification

`npm run build && npm run check` passed. Thirteen real native transcripts from GCC 15.2.0 and stable rustc 1.100.1 are fingerprinted and versioned. The sanitizer report is a **leak** observed by LeakSanitizer; dangling access and double free are prediction questions, not browser executions. The Rust move error is a separate compiler capture. An identical native outcome is not promised on every system.

Production CSP, desktop Chromium 131, fresh profile: installability audit had zero errors with local icons; all six levels, including every graded step and receipt, completed after cutting the network and reloading. Settings persisted across reload. Export/import round-trip and rejection of invalid import exercised. No external requests observed. OS launcher installation and physical Android/iOS testing remain separate checks.

Accessibility pass: inspected light/dark screenshots at 320 CSS px and 200% base text. Fixed a skip link that peeped into view when its label wrapped. Confirmed no horizontal page overflow throughout the unit, visible focus, keyboard-only wrong-answer → hint → reveal → next, and button-based reordering. Tested larger text, high contrast and reduced colour attributes and reduced-motion emulation. Status feedback uses text and glyphs. This was not a screen-reader or physical touch-device audit. The repeatable browser test is `tests/browser.mjs`.

No review scheduler, streaks or extra units. Device install/eviction, multi-tab release transition on the live Pages host, and mobile compiler-pack measurements still need hardware or a deployment.

## Live compilation (founder-approved 6 December 2026)

The founder required live compilation and accepted third-party hosting if credited, disclosed and disclaimed. This **conflicts with the brand repo's "no third-party requests" rule and its AGENTS.md, which wins on conflict**. The founder decided; the brand repo should record an exception or the rule will keep contradicting this app.

- **What ships:** a "Run this code" panel on code steps. It asks first, names the tool, host and size, then downloads into the browser's Cache API. Nothing third-party is contacted before the learner agrees. C: @live-codes/clang-wasm 0.3.0 from jsDelivr (about 29 MB, pinned, SHA-256 checked). Rust: Weblings from weblings.forest-anderson.ca (about 159 MB, SHA-256 pinned on 6 December 2026). If Weblings changes those files, the Rust download fails with a checksum message until the pins in `src/live-config.js` are updated. It is one hobbyist host with no versioned URLs; consider mirroring it.
- **Isolation:** the compilers run only in `/runner/`, an iframe page with its own CSP allowing exactly the two hosts and `'wasm-unsafe-eval'`. `public/_headers` puts the strict CSP on `/` and `/index.html`, not `/*`, so policies never stack. **Untested on real Pages**: after deploying, check `curl -I https://oxidise.letsimpl.fyi/`, `/runner/` and `/runner/c-worker.js`.
- **New dependencies** (you asked to be asked): `@live-codes/clang-wasm` 0.3.0 and `@bjorn3/browser_wasi_shim` 0.4.2, both exact-pinned. The first was approved; the second is needed by the Rust worker.
- **Limits:** output is WebAssembly, not native. Undefined behaviour (use-after-free, null dereference) exits cleanly with `0` in the browser, so UB lessons keep their captured native output and the panel is not offered on those steps; every result carries a notice. Programs stop after 20 seconds. C warnings are recovered by a `-Werror` pass because the package hides them on success. The boss rewrite is still graded by token rules, not compiled. Rust output uses `panic=abort`.
- **Verified** by `tests/live.mjs` (needs network, about 190 MB): C run, warning, compile error, infinite-loop timeout and recovery; Rust diagnostic, panic and run; both compilers offline from cache; removing the download; only the two hosts contacted; no CSP violations. Desktop Chromium 131 only. Not tested: Android, iOS, memory on phones (my earlier Rust spike used about 858 MiB).
