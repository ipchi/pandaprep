# PandaPrep Premium implementation plan

## Audit and preserved architecture

- Existing application: React 19 + TypeScript, Vite 6, lucide-react; hash routing and React Store/Preferences providers. Do not replace the application, authentication, question bank, SAT modules, Tutor, teacher/assignment flows, music or localization.
- Backend: platform-neutral ESM services using Web Request/Response, Web Crypto and jose. Node/Vite local server, Cloudflare Worker and Netlify function share `makeAuthenticatedApi`.
- Persistence: no ORM. `db.get`, `db.keys` and atomic `db.change` support local JSON serialization, D1 optimistic revision updates in `app_state`, and Netlify Blobs strong reads with conditional writes. IndexedDB supports offline educational practice only.
- Authentication: persistent guest UUID identity; Google verified JWT, browser nonce and hashed opaque sessions. Extend with password credentials without replacing OAuth or exposing credentials to the core API.
- No existing payment provider, subscriptions, wallet, product inventory, admin role model or email reset delivery. Never simulate provider success in production.
- Design: existing cream/purple/mint typography, light/dark tokens, three languages, sidebar/topbar/mobile navigation. Premium receives scoped navy/violet/cyan/gold surfaces while educational pages remain intact.
- Build `npm run build`; existing Node/JSDOM suites `npm test`, Playwright `npm run test:browser`. Previous Kahoot/Gold Quest changes are existing uncommitted user work and must be preserved.

## Phases and ownership

1. Audit, plan and explicit contracts (this file).
2. Atomic economy/domain services, versioned migrations, configuration, authorization and regression tests.
3. Premium/profile/shop/wallet/museum/season/room/supporter/admin pages with responsive shared components and scoped theme.
4. Password credential lifecycle, login/change/reset, session revocation and account-security UI.
5. Rive registry/license audit, verified local asset integration when available, lazy official runtime and accessible fallbacks otherwise.
6. Connect routes/navigation/providers/deployment settings, translate interface strings, test complete journeys and visually review supported previews.
7. Document final implementation and external dependencies truthfully.

## Storage, transactions and migrations

Use a versioned `premium:state:v1` aggregate with normalized ID-keyed domain collections. It is a single transaction boundary because every supported datastore only guarantees single-key atomic changes. Wallet, ledger, inventory, payments, subscriptions, gifts, supporter contributions, progress and audit entries affected by one financial operation commit in the same `db.change`; no balance-first/inventory-second writes. Never claim multiple-key transactions. Retain the existing `app_state` SQL table and its primary key/revision constraint; additive versioned application migration initializes new domains without rewriting existing profiles.

Collections: wallets, append-only ledger, products, inventory, customization, public profile identities, plan definitions, subscriptions, payments, donations, privacy consent, seasons, progress, achievement definitions/unlocks, gift subscriptions, virtual rooms and audit log. Stable IDs and unique request/payment references act as constraints, validated inside the transaction. Store all currency quantities as safe nonnegative integers. Academic facts are read only from server-recorded learner attempts/mastery/history; purchases cannot mutate XP, test results, class rank or lesson mastery.

Passwords have their own credential/account index and hashed session/reset records, separate from educational profile and premium data. Hash with Web Crypto PBKDF2-SHA256, unique secure salts and configurable validated work factor; version credential generations to invalidate older sessions atomically. No plaintext password, hash or reset token in public snapshots/logs. Reset tokens are random, hashed, expiring and single use. OAuth credential creation requires fresh verified Google identity. Guests can create a password account after proving possession of their current guest session, and receive a one-time recovery credential; social/email reset delivery remains dependent on a configured provider.

## API contracts

Authenticated experience prefix `/api/experience`:

- GET bootstrap/catalog/wallet/profile/season/museum/room/supporters/champions/admin snapshots; bootstrap provides all data necessary for first screen.
- POST `purchase` {productId,idempotencyKey}; server price/availability/balance/inventory checks.
- POST `customize` {background,frame,badge,nameDecoration,skin,gifts,room}; full server ownership/compatibility validation; `customize/restore` restores the previous valid customization.
- POST `progress/claim` and season/reward claims reconcile verified educational facts and idempotent earned rewards.
- POST `checkout` {kind,planId|packageId,period,idempotencyKey}; creates a pending request and Telegram URL `https://t.me/muhammmadali_001`, never grants entitlement.
- POST subscription cancellation, fixed-duration gift creation/redemption, supporter privacy consent.
- Admin routes manage catalog/plans/seasons/asset registry, inspect ledgers/payments/subscriptions/audit, perform explicit reasoned audited adjustments and manually verify/refund Telegram payments.
- Provider webhook verifies signature/server confirmation before event processing; no provider configured means service unavailable and zero currency/entitlement credit.

Account security routes are `/api/auth/password/*`: status, set, change, login, forgot, reset, sessions and revoke. Login/forgot/reset are public with uniform errors, origin checks, bounded body sizes and rate limits; all mutations use POST. Password changes require current-password or verified OAuth reauthentication and invalidate prior sessions.

## Frontend pages and components

Lazy feature routes: profile, shop, wallet, premium, museum, season, panda-room, supporters, premium-admin. Preserve existing avatar customization route. Shared premium header/subnavigation, collectible preview, purchase confirmation dialog, current membership card, transaction list, profile editor, season tracks, achievement cards, gift form, room placement editor, privacy panel and admin tables/forms. Settings adds Account & Security → Password with visibility controls, validation, clear success/error/loading states and session management.

Profile header combines existing avatar/name, unique public username, one equipped badge, membership, Stars, academic level and selected gifts. Owned cosmetics persist server-side; preview before purchase, equip/unequip, previous customization restoration and refresh persistence are connected flows. A decorative fallback is not advertised or sold as a functioning animation.

## Payments, entitlements and administration

Prices live in server/admin configuration. Monthly/yearly Pro and Pro+ plans disclose only implemented benefits. Current free educational functions remain free. Extra report/personalization/cosmetic features must enforce entitlement on the server. Telegram purchase request is a manual payment process: administrator verifies external receipt/payment reference, grants once and records audit. Admin identity is an explicit deployment allowlist of verified account IDs; never role supplied by the client or unverified display name. Admin adjustments require reason, idempotency and an auditable actor.

Payment provider adapter supports creation/confirmation/webhook/refund as configured; without credentials all online-payment controls accurately disclose Telegram handling. Chargebacks/refunds reverse unspent currency or mark debt/freeze future spending and revoke paid entitlements consistently without negative wallet balances. Donations are a separate voluntary type; subscription or Stars fees never enter supporter rankings.

Supporter public participation is off by default; require explicit opt-in plus adult/guardian eligibility, support anonymity, omit spending amounts by default, monthly/all-time verified net voluntary contributions only. No spending streaks, purchase pressure, paid academic boosts or bought academic rank.

## Educational gamification

Legendary cosmetics, authentic date-bound limited collections, real monthly learning seasons, free earned mystery cosmetics, free/premium cosmetic season tracks, evidence-based founder eligibility, normalized class champions, room decorations, fixed-duration verified Premium gifts, academic achievement museum, opt-in supporter wall and mastery-only Academy Elite. Claims derive from persisted educational accomplishments and are idempotent. No paid randomized loot boxes.

## Rive registry and license review

Six user-selected Marketplace references must be individually audited: Diamond Badge (545-1023), Tag Label (18291-34330), Premium Badge (20147-37907), Crown (27197-51363), Sobo (28761-54484), Panda (12764-24189). Registry stores original listing, author/license evidence, local `.riv` path, verified animation/state-machine, availability, attribution and performance settings. A Marketplace URL is never a guessed asset URL. Only legitimate downloadable assets with commercial use permissions may activate paid products.

Use official Rive canvas runtime appropriate to React, lazy-loaded once; no marketplace/editor branding embedded in profile composition. Attribution required by licenses stays on a Credits/licenses page. Offscreen canvases pause, hidden tabs pause, reduced motion uses static representations, unsupported/error states retain legible branded profile layout. No unrelated substituted animations. Pending assets remain clearly documented and unavailable for animation purchases.

## Security and rollout

Financial mutations: authenticated context, same-origin checks, rate limits, strict field/body validation, atomic idempotency fingerprints, maximum quantities, unique external references, inventory checks and immutable ledger/audit entries. No secrets or account hashes in responses. Premium APIs cannot use offline fallback or silently replace signed identity after provider errors.

Stage 1 deploy migration and admin allowlist with payments disabled; stage 2 enable catalog/free earned rewards; stage 3 configure Telegram approval and reviewed prices; stage 4 activate audited assets; stage 5 configure a real provider and reset delivery. Backups and migration-version checks precede rollout. Existing educational state is never deleted. Monitor conflicts, declined/replayed requests, signature failures, entitlement expiry and audited adjustments.

## Verification and acceptance

- Economy: purchase, double-spending races, idempotency collision/replay, no negative wallet, ownership/equip persistence, verified payment only, refunds/chargebacks, subscription activation/expiration/cancel, gift redemption replay/eligibility, admin role/auth/audit, donation filtering/privacy and academic separation.
- Security: password creation/change/login/reset, hash secrecy, OAuth reauth, rate limits, enumeration resistance, token expiration/reuse, credential-version session invalidation and origin checks.
- UI: actual server/API journeys through React/JSDOM; purchase confirmation, equip+refresh, Telegram pending order, Premium status, rewards after real lessons, all empty/loading/error states, modal focus/escape and reduced motion.
- Rive: six listing status records, verified paths only, license records, local fallback and load failure cleanup.
- Run build, targeted tests then complete regression suite. Run Playwright screenshots at 360/390/768/1440px in both themes where the environment permits a browser/local server; if permission prevents it, record the exact limitation instead of claiming geometry verification.

After each phase record changed files, checks, regressions and remaining dependencies in the implementation report. Completion requires all available functionality connected and verified; payments/assets requiring external credentials remain explicitly pending.
