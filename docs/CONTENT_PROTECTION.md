# Content protection delivery

Implemented 14 November 2026 in the active `lingoloot` project. The analysis and implementation sequence are in the workspace's `CONTENT_PROTECTION_PLAN.md`.

## Delivered behavior

Original books, page/exercise images and OCR JSON now live in `private/content/books/`, outside the web publish directory. Existing free lessons and generated practice remain free. The current Premium plans sell reports and cosmetics; this work does not invent paid lessons or change that business model.

Original books require a real Google/password/passkey account session. Client-generated guest UUIDs cannot authorize them. Optional `PANDAPREP_BOOK_PLAN_IDS=pro,pro-plus` further requires an active matching subscription. Every asset request rechecks the live session, credential revocation and current subscription. The server ignores caller-supplied user/tenant/role claims.

The protected API issues HMAC-SHA256 grants lasting 120 seconds, bound to the authenticated session hash and resource collection. Asset requests also require the live session, supplied through an HttpOnly, SameSite=Strict cookie or a Bearer header. HTTPS cookies are Secure. A shared atomic signing secret lives in the existing private state store; no secret is hardcoded or sent to the browser. A copied grant alone cannot access a file, and a revoked session cannot redeem an unexpired grant.

Book PDFs use authenticated byte-range delivery through PDF.js, without an unrestricted iframe/download fallback. The 27 MB Kaplan PDF is loaded in 256 KB ranges to fit [Netlify response limits](https://docs.netlify.com/build/functions/api/). Direct whole-file responses above 8 MB are rejected. This is delivery control, not prevention of an authorized user assembling received bytes.

Browser builds receive only book identifiers/topic/page metadata. Book question text and images are hydrated after authorization; answer keys, accepted numeric answers and explanations are omitted until the learner has answered. Teacher seed examples are also absent from public bundles and are loaded through the protected catalog. Vite's raw-source and filesystem routes deny access to the original bank, seeds, private files, state and signing material. Node/Cloudflare block old public book paths; Netlify has forced 404 rules before the SPA fallback.

The reusable `ContentProtection` boundary protects book readers, original book question/results/mistake screens, classroom book previews/quizzes and paid analytics panels. It restricts ordinary copy/cut/drag/context-menu actions, Save/Print shortcuts and text selection, and hides protected pages when printing. Inputs, textareas, contenteditable controls, paste, buttons, keyboard focus and screen-reader content remain available. Intentional in-app book selection/translation stays usable. Paid analytics obtain a separate authorized watermark session; their grants cannot read book files.

Repeated diagonal watermarks contain opaque HMAC-derived user/session identifiers and a server timestamp, without names, emails or credentials. They use responsive overlays with no pointer interception, including placement inside top-layer dialogs. HMAC identifiers can be correlated by an authorized operator using the private signing/state records. These are visual attribution marks, not forensic watermarks.

Shared state enforces 240 protected requests/minute and 2,400/hour per session, with stricter catalog/session issuance limits. Bounded daily audit records store hashes, action, status and allowlisted resource paths. They omit Bearer tokens, grant queries, email and request bodies. Audit payloads older than 14 days are cleared; recent daily records retain at most 2,000 events. For tamper-resistant, complete enterprise retention, export these records into an operator-controlled logging service.

Protected responses use no-store policies for browsers and CDNs, no-referrer and nosniff. The service worker now caches only an explicit public shell/asset allowlist, bypasses authenticated/API/private/query requests and deletes earlier PandaPrep caches. Do not reintroduce a cache-every-GET worker.

## Native applications

Android's Java shell sets `FLAG_SECURE` before constructing the WebView and keeps it enabled across navigation. Android 13+ also disables recents screenshots. Asset interception is limited to the trusted local asset host. [Android secure-window guidance](https://developer.android.com/security/fraud-prevention/activities). The Android build script no longer creates/signs release keys with a fixed password; operator-provided signing environment variables are required for signing.

iOS observes supported screen/scene capture state and displays an opaque native cover during recording/mirroring and inactive/background transitions. It handles screenshot notifications by dispatching an app event after capture. It uses no private APIs or secure-text-field rendering tricks. [Supported Apple capture APIs](https://developer.apple.com/documentation/swiftui/protecting-sensitive-content-when-screen-sharing). The native cover currently applies to the entire shell for consistent transition protection.

Configure the HTTPS application origin before a native release that needs books: set Android manifest metadata `com.pandaprep.SERVER_URL` and iOS Info.plist `PandaPrepServerURL` to the deployed app URL. Empty values retain the local free shell. Original private books are deliberately excluded from packaged web assets and cannot be read offline. The hosted application uses its existing account flow against the deployed API.

Java compilation against Android API 35 and Swift type checking against the iOS SDK succeeded. These are source checks, not signed application builds or real-device capture tests. Rebuild and sign both applications before distribution. Old APK/IPA/ZIP snapshots were not replaced and must not be shipped as the protected version.

## Deployment

Use Node 22, as required by this repository. Development and build checks here ran with the available Node 26 runtime; confirm Node 22 in deployment CI.

```sh
cd lingoloot
npm ci
npm run build
```

For Node, retain `private/content/books/` on the server with restricted filesystem access, or set `PANDAPREP_PRIVATE_CONTENT_DIR` to an absolute private directory containing `books/`. Keep it outside `public`, `dist/client`, reverse-proxy static roots and public object storage. Run `npm start`. The existing private state directory must also be persistent and writable.

For Netlify, use a build deployment with Functions, not a static Drop deployment. Upload books once to the private `pandaprep-private-content` Blobs store:

```sh
# Set NETLIFY_SITE_ID and NETLIFY_AUTH_TOKEN in your local shell securely.
node scripts/upload-private-content.mjs
```

Set application/authentication environment variables in Netlify's Functions environment, optionally including `PANDAPREP_BOOK_PLAN_IDS`. The existing `pandaprep-state` store holds sessions, grants' signing secret, rates and audits. Never expose tokens as `VITE_` variables. The upload script was prepared and validated locally; no production upload/deploy was performed.

For Cloudflare, deploy `dist/server/index.js` with the existing D1 database and bind a **private** R2 bucket as `PRIVATE_CONTENT`. Upload keys matching `books/...`, with public R2 access disabled. Deploy only `dist/client` as public assets. A missing private storage binding fails closed. A static-only deployment cannot deliver original books or paid account content.

Run `npx cap copy ios` after the final web build, then build/sign in Xcode. For Android, rebuild the wrapper; configure `PANDAPREP_ANDROID_KEYSTORE`, `PANDAPREP_ANDROID_STORE_PASSWORD`, and optionally `PANDAPREP_ANDROID_KEY_PASSWORD` / `PANDAPREP_ANDROID_KEY_ALIAS` to sign. Without signing configuration the script produces an unsigned artifact.

Purge previously published `/books/*` files and CDN caches on every former production origin, and retire insecure deployment snapshots. A new deployment cannot revoke files already downloaded or old independent deployments. Load the updated service worker and reload open sessions.

## Video / DRM

The existing video studio embeds public YouTube/Vimeo media and supports user-provided local media. It has no premium streaming origin, encrypted packaging, content-key management, license service or DRM provider credentials. Those workflows and legitimate user exports were preserved.

No encryption or working DRM is claimed; [EME requires an actual content-decryption and licensing system](https://www.w3.org/TR/encrypted-media/). A production DRM integration requires an encrypted HLS/DASH packaging pipeline, private origin/CDN authorization, licensed Widevine / FairPlay / PlayReady services as appropriate to the platform, authenticated short-lived playback/license authorization, a compatible player and device testing. Configure a real provider before adding that integration. Never serve an unencrypted original as a silent fallback. Private media may use this access layer, but authenticated delivery alone is not DRM.

## Validation and remaining limits

See `CONTENT_PROTECTION_TEST_RESULTS.md` for executed checks and outstanding release verification. Browser screenshot comparison, Chrome/Safari/Firefox/Edge rendering, all requested viewport sizes and actual Android/iOS capture tests are **not** reported as passed: Playwright launch was denied by the environment, the built-in browser host was unavailable, ADB could not open its listener and CoreSimulator was unavailable. DOM tests are not visual rendering tests.

Release checklist: verify original book/account/paid-report flows; attempt direct file/API access as a guest; revoke a session and a subscription while reading; expire a grant; inspect repeated marks on light/dark readers and dialogs; try copy/cut/drag/context menu/Save/Print; confirm inputs/paste/translation; test 320–1440 px layouts; test Android screenshot/recording/recents and iOS recording/mirroring/app-switcher transitions on real devices; verify cleanup on back/forward navigation.

Web JavaScript cannot block operating-system screenshots. iOS screenshot notifications arrive after the screenshot. Platform capture covers and Android secure windows have device/version and transition limits. Authorized viewers can inspect received data, modify browser code or use external cameras; previously delivered data cannot be recalled. Free/offline curriculum remains publicly recoverable by design. There is no existing tenant model; this is a single-deployment application, and classroom membership checks remain in the existing API. A future tenant system needs server-owned tenant membership and namespaced storage/state before activation.

## Modified source areas

- Backend: `server/content-protection.mjs`, `private-content-node.mjs`, `auth.mjs`, `local.mjs`, `netlify-api.mjs`, `worker.mjs`; generated `netlify/functions/api.mjs`.
- Browser protection: `src/ContentProtection.tsx`, `ContentProtection.css`, `content-assets.ts`, `data.ts`, `store.tsx`, `offline.ts`, `App.tsx`, `components.tsx`, `Game.tsx`, `PandaOcrPage.tsx`, `SelectablePdf.tsx`, `SimpleExplanation.tsx`, `BookAssignment.tsx`, `BookQuiz.tsx`, `DestinationVocabulary.tsx`, `PremiumExperience.tsx`.
- Storage/build/deploy: moved `public/books/**` to `private/content/books/**`; `scripts/content-build.mjs`, `build-netlify.mjs`, `package-netlify.py`, `upload-private-content.mjs`, book generation/extraction scripts, `vite.config.ts`, `netlify.toml`, `deploy/netlify.toml`, `public/_redirects`, `public/pwa-sw.js`, `.env.example`, `.gitignore`.
- Native: Android activity, manifest and release script; iOS `SceneDelegate.swift` and `Info.plist`; refreshed packaged iOS web assets.
- UI, following the final requested scope: existing mobile layout retained; smoother/shallower controls in `MobileHome.css`, original static pandas, seasonal carousel illustrations and small icons in `public/images/mobile-v2/`, `home-assets.ts`, `HomeIcon.tsx`, `MobileHome.tsx`, `CoinAmount.tsx`, the three-slide carousel, profile-photo upload/display fixes, and bounded 100 px top-bar logo placement in `SidebarNavigation.css`. See `MOBILE_HOME_UPDATES.md`. No third-party 3D icons remain. Original prompts/provenance are in `HOME_ASSET_PROVENANCE.json`.
- Tests: new content API/DOM suites, existing fixture/storage-path and current ranking-selector updates, and the suite runner. No unrelated application behavior was rewritten to satisfy an outdated test.

`CONTENT_PROTECTION_FILES.json` lists changed source paths and all 1,094 public-to-private asset moves. The move verification compared every asset with its original Git blob and found no changed bytes. The manifest describes the final workspace diff; it does not attribute unrelated historical edits to this task.
