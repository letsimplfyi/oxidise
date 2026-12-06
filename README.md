# oxidise

A local-first C and Rust learning game. Open **Unit map → Working with Memory**. Its six levels can be played in any order; the last rewrites a C student roster using Rust ownership. The other nine units are listed but unwritten.

## Run

Use Node 24. `npm ci` installs the pinned brand dependency. `npm run dev` starts Vite. For the offline app:

```sh
npm run build && npm run check
npm run preview
```

Open the preview on localhost, visit a level, then disconnect and reload. Service workers require localhost or HTTPS. Vite’s development server is not an offline or production CSP test. `just check` is the build-and-test shortcut.

## Content and evidence

`content/track.json` is the curriculum: track → units → levels → ordered parts → steps. IDs are stable storage keys; source step numbers need not be contiguous. Compare rows follow the order defined in `src/strings.js`. Exercise choices include reasons. Compile choices pair a verdict with its reason. Reorder uses native buttons. Rewrite gaps accept complete token sequences, optional required/forbidden token patterns and targeted feedback. No submission is executed.

Run `npm run capture` with GCC (including AddressSanitizer and LeakSanitizer on Linux) and current stable rustc on PATH after changing a full snippet. This is an authoring command, not a build dependency. Verify exit codes, compiler versions and new diffs. Never fill missing output by hand: mark uncaptured work `captured: false` and record it in a TODO; unresolved capture references block publication. Build validates content and SHA-256 source fingerprints. Captures are part of the offline lesson bundle.

Progress is versioned JSON in localStorage, with file import/export in Settings. First-try correct earns 10 XP, hinted or retried correct earns 4, a reveal earns 0. Completed steps never award XP twice. Review boxes are stored; scheduling and streaks are absent in this POC.

## Install test and release

Supply local test PNGs at `public/icons/{icon-192,icon-512,maskable-512}.png` and rebuild. These paths are ignored. For example, solid, throwaway square test fixtures can be made locally with ImageMagick (`magick -size 192x192 xc:white public/icons/icon-192.png`; use 512x512 for both other files). Do not ship these. The manifest and service worker work without them; Chromium install eligibility requires valid icons. Before release, supply founder artwork, update the asset inventory and deliberately change the ignore rule. Inspect the `dist/` being published.

Live compilation: `node tests/live.mjs` downloads the real compilers (about 190 MB) and drives the app under the built headers. It needs network. The runner and its limits are described in [HANDOFF.md](HANDOFF.md).

The optional sibling-style browser check is `node tests/browser.mjs` with `PLAYWRIGHT_MODULE` set to an existing Playwright module and `CHROME` to a Chromium executable. Set `INSTALL_TEST=1` for the local-icon eligibility check, `SHOTS` to an existing directory for screenshots. The harness serves `dist/` locally with production CSP and drives the whole unit offline. No browser automation dependency ships with the app.

The Pages workflow builds and checks PRs and deploys `main` to project `oxidise` on a qualifying push. Set the two Cloudflare secrets as in the brand repo, add the custom domain, and publish corresponding source before deployment. See [HANDOFF.md](HANDOFF.md), [SPIKE.md](SPIKE.md), [CREDITS.md](CREDITS.md) and [LICENSING.md](LICENSING.md).
