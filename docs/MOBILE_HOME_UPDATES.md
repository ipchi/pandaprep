# Mobile home updates

The accepted smooth, shallow card/button design is retained. All new artwork is original static ImageGen artwork, optimized to transparent WebP. `src/home-assets.ts` is the shared registry; prompts and provenance are in `HOME_ASSET_PROVENANCE.json`.

## Updated behavior

- The arena is a real three-slide carousel: friendly HOT VS, Shadowing, and vocabulary/listening. Each has its own autumn-to-winter panda illustration. It advances every two seconds and wraps 3 → 1. Dots, arrows, keyboard arrows and horizontal swipes also work. Pause, reduced-motion preference and interaction pauses remain accessible.
- The former Videos card now opens `english/shadowing/video`; the former Podcasts card now reads “Tingla. Eshit. Eslab qol.” and opens the existing Destination vocabulary experience.
- Quick access contains 18 existing learning/profile routes, plus a “Barcha sahifalar” control that opens the existing navigation drawer. This reuses actual application pages and permissions.
- The last visible mobile navigation slot opens Settings instead of Practice; practice remains in quick access. Existing bottom navigation slots use small original 3D icons, including the blue house for Bosh sahifa. Asset versioning avoids retaining the earlier missing-image response.
- Bottom-bar navigation adds a short 220 ms directional slide/fade to the newly committed page. The header and bar stay stationary; the router and navigation guards run normally, with no artificial delay or page remount. Another route change cancels the previous animation; the active tab, modified clicks, desktop navigation and reduced-motion preference do not start an animation. Web Animations is used without a dependency.
- The desktop logo uses the requested cumulative 100 px left shift on wide screens; the bar extends left with it, while the viewport edge remains a hard boundary.
- The saved account photo is passed into top-bar/sidebar avatars as well as mobile home. Shared avatar styles explicitly display/crop custom images; global ranking refresh depends on profile-image changes. Existing server ranking data already carries the photo.
- Photo uploads are center-cropped/resized to 192 × 192 and encoded below 26,000 characters, safely below the existing 40 KB profile request limit. Previously a large image could preview locally and then fail to save. Save/upload controls wait for preparation; supported PNG/JPEG/WebP inputs may be up to 8 MB. Source images are not uploaded before preparation.
- Learning progress uses the existing per-user vocabulary records; the global rank card sits directly under Coins and uses its own class to avoid a global `.rank` rule that had reduced its width to 17 px; ranking uses the actual server result, refreshes every 15 seconds and on focus/reconnect, and the entire ranking card is a normal link to the live leaderboard. No invented verification, unread count or podcast count was added.

## Validation

`tests/mobile-home-updates.mjs` exercises the actual React application against the authenticated in-memory backend: profile-photo propagation into home/top bar/sidebar/rank/podium, carousel controls and automatic wrap, library destinations, quick access, navigation drawer and the bottom home image. It checks every registry asset is a real WebP file. A mocked Web Animations implementation verifies bottom-navigation animation starts after the route commits, targets only page content, cancels on subsequent navigation, and respects active-tab/reduced-motion behavior; it does not verify rendered motion.

`tests/profile-photo.mjs` verifies MIME/size rejection, center crop, bounded encoding, request size and object-URL cleanup with a mocked browser codec. This is not a visual image-decoding test.

The browser host was unavailable and direct Playwright launch was denied by the environment, so no automated viewport screenshots or cross-browser visual pass is claimed. Actual test/build status is recorded in `CONTENT_PROTECTION_TEST_RESULTS.md`.

Files: `MobileHome.tsx`, `MobileHome.css`, `MobileHeroCarousel.tsx`, `HomeIcon.tsx`, `home-assets.ts`, `CoinAmount.tsx`, `components.tsx`, `useMobilePageTransition.ts`, `SidebarNavigation.css`, `AnimalSkin.css`, `Settings.tsx`, `profile-photo.ts`, `Rankings.tsx`, the two new tests, and `public/images/mobile-v2/*`.

`public/Unknown.png` is also included as a responsive mobile artwork URL at `/Unknown.png`. The final source package includes it, and the Android WebView APK bundles it under `assets/Unknown.png`.
