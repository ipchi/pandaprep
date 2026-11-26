# PandaPrep Premium delivery and verification

## Implementation

This is an extension of the existing React/Vite application and its shared Node/D1/Netlify API. SAT, Tutor, book assignments, teacher grades, multiplayer, profile animals, audio, original preferences and three-language navigation are preserved. New features are lazy-loaded and styles are scoped to Premium or Account Security.

New screens: `#profile`, `#shop`, `#wallet`, `#premium`, `#museum`, `#season`, `#panda-room`, `#supporters`, `#premium-admin`, `#premium-credits`. Profile includes public username, avatar, owned cosmetics, membership, Stars, achievement highlights, level, gifts and customization. Store previews, confirmation, authoritative purchase, equip/unequip, previous customization restoration and refresh persistence use the real API. Wallet shows earned/spent/refund entries and manual purchase requests/receipts. Monthly/yearly Pro and Pro+ provide implemented report/recommendation/cosmetic entitlements; existing core education remains free. Premium gifts have fixed duration, verified payment, eligibility and one-time redemption. Settings contains account/password creation, change, login, recovery/reset and active-session controls.

Gamification is attached to stored educational evidence: cosmetics, real monthly seasons, free earned mystery rewards, date-bound collections, free/premium cosmetic season tracks, historical founder eligibility, normalized class competitions, cosmetic Panda Rooms, verified subscription gifts, achievement museum, opt-in supporter wall and mastery-only Academy Elite. A payment cannot change XP, exam answers, mastery or academic ranking. Historical founder eligibility is not fabricated when evidence is absent.

## Changed files and services

- Plan: `docs/pandaprep-premium-master-plan.md`.
- Economy: `server/premium.mjs`, `premium-schema.mjs`, `premium-payments.mjs`, `premium.d.mts`, `premium-config.mjs`, `server/migrations/001-premium-state.mjs`.
- Security: `server/password-security.mjs`, its declaration, and integration in `server/auth.mjs`.
- UI: `src/PremiumExperience.tsx`, `PremiumExperience.css`, `premium-types.ts`, `PremiumRive.tsx`, `PremiumRive.css`, `premium-rive-assets.json`, `PremiumCredits.tsx`, `AccountSecurity.tsx`, `AccountSecurity.css`.
- Integration: `src/App.tsx`, `components.tsx`, `Settings.tsx`, `store.tsx`, localization dictionaries, `.env.example`, server deployment entry points and package build/test scripts.
- Documentation and credits: backend/security reports, `public/premium/rive/README.md`, `ASSET_CREDITS.md`.

The previously requested Kahoot/Gold Quest work remains in place. No existing user state is removed or rewritten by the new migration.

## Database and migration

`premium:state:v1` is a versioned aggregate inside the existing `app_state` key/value contract. ID-keyed collections hold profiles, wallet/append-only ledger, products/assets/plans/packages, inventory/customization/rooms, payments/subscriptions/gifts, donation/privacy records, seasons/progress/achievement unlocks, idempotency/rate-limit records and audit. `auth:password:v1` stores atomic username reservations, salted credentials, recovery/reset hashes, credential versions, Google identity claims and session metadata. Existing hashed `session:*` records are reused.

There is no ORM and no claim of cross-key financial transactions. Wallet debit, inventory delivery, subscription activation, refund and receipt/idempotency changes commit in one datastore CAS operation. Local JSON uses serialized changes; D1 uses revision-guarded updates; Netlify Blobs uses strong reads and conditional writes. The migration is additive and idempotent. The existing SQL primary key/revision constraints remain intact. At larger scale, migrate the financial aggregate to real multi-table transactions rather than splitting its keys unsafely.

## Payment and administrator status

Contact is **https://t.me/muhammmadali_001**. Checkout creates an explicitly pending request. It does not credit Stars or Premium. An authorized administrator checks an external payment/receipt reference and records approval; duplicate references cannot be credited again. Prices/products/plans are server-configurable. Refunds reverse entitlement and currency with debt/freeze handling instead of allowing a negative wallet. A provider abstraction validates server confirmation/signature/amount/currency; no live online provider or automatic recurring billing is configured.

The owner's nominated rank-34 wolf account is resolved **once**, only on `https://aliuzb.netlify.app`, against the original site's persisted ranking policy and ordering. Its stable public ID is stored with an audit event. It may then grant Stars or fixed-duration Premium to other users or itself, with reason/idempotency/audit. Rank/avatar changes never grant the same role to another account. If the initial record does not match, nomination freezes pending instead of guessing. Explicit public-ID administrators can be configured using `PANDAPREP_PREMIUM_ADMIN_IDS`. The production site has not been modified by merely editing this repository; nomination occurs when the new server is deployed.

Donations are separate verified voluntary records. Ordinary Stars and subscription fees do not enter supporter rankings. Public participation is off by default, requires adult/guardian eligibility plus opt-in, supports anonymity, and hides amounts by default. No spending streaks or paid academic advantages exist.

## Rive integration status

| Reference | License evidence | Binary/runtime status |
|---|---|---|
| [Diamond Badge](https://rive.app/marketplace/545-1023-diamond-badge/) | Listing unavailable; unverified | Asset pending, unavailable for purchase |
| [Tag Label](https://rive.app/marketplace/18291-34330-badge-taglabel-animation-light-theme/) | Listing unavailable; unverified | Asset pending, unavailable for purchase |
| [Premium Badge](https://rive.app/marketplace/20147-37907-premium-badge/) | Listing unavailable; unverified | Asset pending, unavailable for purchase |
| [Crown](https://rive.app/marketplace/27197-51363-crown/) | tavanigiacomo, listing CC BY 4.0 | Permitted downloadable `.riv` not obtained |
| [Sobo](https://rive.app/marketplace/28761-54484-sobo/) | Patgrivet, listing CC BY 4.0; original brand permissions need review | `.riv` pending; official preview identifies SOBO-Marketplace / State Machine 1 |
| [Panda](https://rive.app/marketplace/12764-24189-panda/) | samitas, listing CC BY 4.0 | Permitted downloadable `.riv` not obtained |

No asset URL is guessed, no protected file is scraped, and no unrelated animation is sold as one of these references. Static representations are original interface artwork. Main profile composition does not embed Marketplace/editor branding; required attribution remains on the Credits screen. The official WebGL2 runtime is loaded only after an administrator-approved local binary with reviewed commercial-use license, attribution and runtime names is configured. Instances are lazy, capped at two, cleaned up, paused offscreen/when hidden, and replaced by static output for reduced motion or failures. Detailed activation instructions are in `public/premium/rive/README.md`.

## Security review

- Server prices/balances and ownership checks; bounded safe integer amounts; atomic idempotency fingerprints and transaction delivery; unique external receipts; no offline financial fallback.
- Administrator allowlist/one-time nomination uses authenticated stable IDs. Grants, settings, approvals, refunds and adjustments carry actor/reason/audit. The frontend cannot assign its own role.
- Passwords: PBKDF2-SHA256 with secure salt and 310,000 iterations, bounded strong input; hashed opaque sessions; credential-generation revocation; browser-bound single-use fresh Google proof for social accounts; atomic username/Google enrollment claims.
- Reset: high-entropy one-time recovery capability, expiring hashed reset token, replay prevention, uniform public responses and rate limits. Email delivery remains an external adapter; the UI does not pretend an email was sent. Recovery secrets are never placed in localStorage.
- Mutations enforce POST, same-origin checks, body bounds and rate limits. Public snapshots omit password hashes, internal bearer identities and private financial data. Invalid password entry does not log out a valid current session.

## Verification and remaining external requirements

Build, full existing regressions and the targeted economy/security/React journeys are run during integration. Individual check outcomes and any visual-environment limitations are recorded in the final verification section below. Actual browser preview attempts in this environment fail: the in-app browser is unavailable, local test-server binding is denied (`EPERM`), and Chromium cannot launch under sandbox process restrictions. Therefore no screenshot or measured mobile-geometry verification is claimed. Responsive CSS, reduced-motion behavior and accessible React interactions are covered in code/tests; the Playwright visual script must be run in a browser-capable environment.

External dependencies still required: legitimate six `.riv` binaries with complete permissions/runtime names; a real payment adapter and its secret configuration for online payment/recurring billing; optional verified email delivery; deployment of the new build to the original Netlify site. No production secrets are invented or committed. This delivery does not claim those external integrations are live.


## Final verification — 2026-10-12

- `npm run build`: PASS — TypeScript, Vite lazy frontend, Worker bundle and current Netlify function bundle. Existing main-chunk size advisory remains; new feature pages are separate lazy chunks.
- `npm test`: PASS — all 32 test commands, including the complete original regression suite, previous Kahoot/Gold Quest upgrades and new Premium/security suites.
- Economy: 159 assertions, including forced real CAS retries and nomination stability.
- Actual React/API journeys: purchase/equip/restore, verified/pending Stars and subscriptions, room persistence, privacy/academic separation, password creation/change/login/recovery/reset, Google proof/session invalidation, modal focus and asset fallbacks: PASS.
- Six pending-asset records, reduced motion, no unavailable-runtime loading and rejected external asset paths: PASS.
- Localization: 515 new RU/EN translations and 61 Uzbek catalogue overrides; existing translations retained.
- `git diff --check`: PASS.
- Browser screenshots/measured responsive geometry: NOT VERIFIED, due unavailable browser/local-process restrictions described above. `tests/premium-browser.mjs` is prepared for desktop/tablet/mobile, both themes.
- Deployable delivery: `PandaPrep-Premium-Netlify.zip` contains source, current frontend/server bundles, migration, tests, instructions and credits; excludes real secrets, persisted user state, node_modules and Git metadata. The existing production Netlify site has not been deployed by this task.
