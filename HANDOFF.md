# Founder handoff · 6 December 2026

**Try it:** `npm ci && npm run build && npm run preview`. Select **Open unit** under Working with Memory. Start with **The last owner** to see a real native leak report and Rust move diagnostic, or go directly to **Student records** for the two-part rewrite. Levels never lock. The six levels contain 39 steps and all nine requested exercise types.

## Decisions before release

- Review `src/strings.js` (all product controls are drafts), `content/track.json` (educational prose, solutions, attributions), and `LICENSING.md`. Adapted lessons are non-commercial. Confirm code AGPL-3.0-or-later, lessons BY-NC-SA 4.0, brand under its own terms. No Rust book, rustlings or Rust By Example text was copied.
- Brand AGENTS forbids creating real product labels or brand material. Neutral POC controls require founder approval; all identity assets are missing in `assets/manifest.json`. No borrowed sibling app icon. Provide real icons before release. Solid local test fixtures were used for installability checks and removed from the delivery build.
- Completion receipts use `.ls-level-receipt` in interface mono pending a decision on Courier Prime. Local upstream candidates: wrapping code/transcript block, stacked comparison table, plain level receipt. No brand files changed.
- Cloudflare Pages is configured, not provisioned. Check repository/source URL and corresponding source availability, domain and secrets before deployment. Nothing pushed. Main CSP matches brand byte-for-byte. [SPIKE.md](SPIKE.md) describes the future compiler policy decision.
- Live comparisons: brand package/tokens v0.3.0 at `bbd8e9d`; commoner and readrfc use vendored no-build shells, hash routes, node:test and atomic service-worker caching. This project uses the requested brand Vite pipeline plus their route/cache/test patterns. Commoner’s package actually declares AGPL-3.0-only. Book latest release v0.5.0; online chapter 1 TOC has no step 10. Numbering here uses explicit source IDs.

## Verification

`npm run build && npm run check` passed. Thirteen real native transcripts from GCC 15.2.0 and stable rustc 1.100.1 are fingerprinted and versioned. The sanitizer report is a **leak** observed by LeakSanitizer; dangling access and double free are prediction questions, not browser executions. The Rust move error is a separate compiler capture. An identical native outcome is not promised on every system.

Production CSP, desktop Chromium 131, fresh profile: installability audit had zero errors with local icons; all six levels, including every graded step and receipt, completed after cutting the network and reloading. Settings persisted across reload. Export/import round-trip and rejection of invalid import exercised. No external requests observed. OS launcher installation and physical Android/iOS testing remain separate checks.

Accessibility pass: inspected light/dark screenshots at 320 CSS px and 200% base text. Fixed a skip link that peeped into view when its label wrapped. Confirmed no horizontal page overflow throughout the unit, visible focus, keyboard-only wrong-answer → hint → reveal → next, and button-based reordering. Tested larger text, high contrast and reduced colour attributes and reduced-motion emulation. Status feedback uses text and glyphs. This was not a screen-reader or physical touch-device audit. The repeatable browser test is `tests/browser.mjs`.

No review scheduler, streaks or extra units. Device install/eviction, multi-tab release transition on the live Pages host, and mobile compiler-pack measurements still need hardware or a deployment.
