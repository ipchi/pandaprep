# Verification results — 14 November 2026

Work was performed in the active `lingoloot/` project. No production deployment, private-object upload or signed application release was performed.

## Executed checks

| Check | Result | Scope |
| --- | --- | --- |
| `npm test` | PASS, exit 0 | All 66 sequential suites in `scripts/run-tests.mjs`, including authentication, authorization, books, classrooms, rankings, mobile home, practice, multiplayer, premium and existing application regressions. |
| `node tests/mobile-home-updates.mjs` | PASS, exit 0 | Repeated after the final motion refinement. Actual React application and authenticated in-memory API; Web Animations mocked. |
| `npm run build` | PASS, exit 0 | Strict TypeScript check, Vite production client, Worker and Netlify function builds. |
| `npx cap copy ios` | PASS, exit 0 | Final production client copied into the iOS project. This does not build/sign an iOS application. |
| Android Java source compilation, API 35 | PASS | Source compilation only; four source/target/deprecation warnings. No signed APK or real-device run. |
| iOS Swift source type check | PASS | Supported SDK/API use type checked; no signed application or device run. |
| `git diff --check` | PASS, exit 0 | No whitespace errors in the tracked diff. |
| Public-to-private asset migration | PASS | All 1,094 moved files matched their original Git blob exactly. |
| Production and iOS package audit | PASS | Neither package contains `books/` or `private/`; selected original question images/explanations are absent from emitted JavaScript. The audit is a sample-content check, not a claim that all free curriculum is private. |
| Original artwork inventory | PASS | 26 real WebP files, 600,738 bytes total; files present in the final web and iOS packages. |

The available runtime was Node **26.0.0**. The project declares Node **22.x**; run deployment CI on Node 22 as documented. The full suite completed successfully after the navigation hook and protected original-page link changes. The last change adjusted only motion keyframes; its targeted UI test and production build also completed successfully.

## Security coverage

`tests/content-protection.mjs` executes the real authenticated handler with in-memory storage and controlled time. It verifies guest/unauthenticated denial while free guest practice remains available, optional active-plan enforcement, entitlement revalidation, session revocation, signed-grant expiry/session binding/tamper rejection, HttpOnly/Secure/SameSite cookies, no-store response headers, cross-site rejection, byte ranges/HEAD, invalid paths and symlink containment, shared rate limiting, watermark/audit privacy, metadata-only browser modules and private storage paths containing spaces.

Report grants require an active report entitlement and cannot redeem book files. Original catalog answers are concealed before an attempt. The production build plugin refuses a reintroduced public book/private directory. Live Netlify Blobs and Cloudflare R2/D1 credentials/services were not provisioned or tested.

`tests/content-protection-ui.mjs` uses jsdom to check protected/free scope, copy/cut/drag/context-menu restrictions, keyboard Save/Print handling, editable fields and paste, watermark presence and event cleanup. Print rules are checked structurally. These are DOM/event checks, not actual browser clipboard, print preview or OS screenshot tests.

## Mobile and profile coverage

The mobile-home suite verifies three carousel slides, arrows/dots/keyboard controls, two-second automatic advancement and 3 → 1 wrap, existing Shadowing/vocabulary destinations, 18 real quick-access routes, the all-pages drawer, the original 3D bottom home icon and Settings in the final visible navigation slot. It checks the home ranking updates when another learner advances and opens the actual leaderboard.

It verifies saved profile-photo propagation to home/header/sidebar/rank/podium. The profile-photo suite checks input limits, center crop, bounded encoding, profile request size and object-URL cleanup with a mocked image codec; no browser image-decoding or photo-quality claim is made.

Navigation checks verify a committed bottom-bar route animates page content, subsequent navigation cancels prior motion, selecting the active tab does not replay it and reduced-motion preference preserves immediate navigation. Web Animations is mocked, so rendered animation quality is not asserted.

The ranking-card layout fix removes a conflicting generic `.rank` class that forced its width to 17 px. It now occupies column one of the second statistics row under Coins, with a podium icon, two-line text grouping and a clickable arrow. This placement was reviewed in source; no rendered screenshot comparison is claimed.

## Warnings and unavailable verification

- Vite reports chunks larger than 500 KB; the production build still completes. Bundle splitting was outside the requested fixes.
- Existing jsdom/esbuild fixtures emit an `import.meta`/IIFE warning; Node 26 also emits an experimental localStorage warning in some fixtures. No suite failed.
- Playwright launch was denied by the environment; the built-in browser host was unavailable. No Chrome, Safari, Firefox or Edge visual pass, screenshot capture, pixel comparison or real browser print/copy test was completed.
- The requested 320, 360, 375, 390, 414, 430, 768, 1024 and 1440 px layouts still need rendered viewport checks. Source/DOM checks do not establish that every viewport is visually correct.
- ADB could not open its listener and CoreSimulator was unavailable. Android screenshots/recording/recents and iOS recording/mirroring/app-switcher behavior still require real devices.
- Production CDN cache purging, private storage uploads, account flows on deployed origins and native signing/build distribution remain operator deployment tasks. Old APK/IPA/ZIP snapshots were not replaced.
- DRM, encrypted packaging and license playback were not tested or implemented because no provider, packaging pipeline or license infrastructure is configured. See `CONTENT_PROTECTION.md`.

Local execution logs are in `/private/tmp/pandaprep-final-test-results.log`, `pandaprep-mobile-updates-tests.log`, `pandaprep-content-build.log`, `pandaprep-cap-copy.log`, `pandaprep-java-check.log` and `pandaprep-swift-check.log`.

Setup, policy, external-service requirements and platform limitations are in [CONTENT_PROTECTION.md](CONTENT_PROTECTION.md). The UI changes are in [MOBILE_HOME_UPDATES.md](MOBILE_HOME_UPDATES.md), and the full workspace file/move inventory is in [CONTENT_PROTECTION_FILES.json](CONTENT_PROTECTION_FILES.json).
