# Premium backend implementation

## Implemented domain boundary

`server/premium.mjs` exports `makePremiumApi(db, options).handle(request, context)`. The authenticated API supplies the resolved learner identity. Supported local JSON, D1 and Netlify Blobs implementations commit financial entities through the **same `premium:state:v1` key**, using existing atomic revision/etag compare-and-swap. Mutation callbacks can safely run again; random gift codes, timestamps and fingerprints are generated before retries. No learning profile is written by this service.

The additive migration is `server/migrations/001-premium-state.mjs`. It preserves the existing D1 `app_state` SQL schema and initializes normalized ID-keyed profiles, wallets, inventory, customization, rooms, products, assets, packages, plans, subscriptions, payments, donations, privacy, seasons, progress, achievements, gifts, idempotency records, limits and append-only ledger/audit collections. Unsupported future schema versions stop safely. Existing educational state is untouched.

## Functionality and contracts

- Bootstrap/catalog/wallet/profile/season/museum/room/supporters/champions/admin snapshots at `/api/experience`. Stable SHA-256 public identity and unique username avoid exposing bearer identity keys.
- Zero starting balance. Unique correct question answers are rechecked against the server question bank; independent lesson mastery is read from persisted server lesson history. First-time rewards, museum unlocks and monthly progress are idempotent. Existing history is reconciled, without trusting submitted XP, balance or accomplishments.
- Server-priced purchases use integer quantities, availability windows, asset readiness, entitlement and ownership checks. Ledger, balance and owned item commit together. Equip, unequip, previous customization restore, room decoration and three-item gift showcase persist and validate compatible ownership.
- Configurable Free, Pro and Pro+ plans expose only implemented reports, recommendations, extended lesson/report analysis and cosmetic season benefits. Reports require active server entitlements. Manual renewal extends duration; cancellation preserves current access until expiry; expired subscriptions no longer grant cosmetic or report access.
- Checkout creates a pending Stars/subscription/gift/donation request with the configured Telegram URL. It credits nothing. Administrators verify an external receipt and explicit reason exactly once. Unique receipt IDs cannot fund another order. `premium-payments.mjs` defines the future server-verifying webhook adapter; no live provider credentials or checkout success simulation exist.
- Refunds and chargebacks reverse available Stars, keep balances nonnegative, record spent-currency debt and freeze further spending until credits clear debt. Paid subscription/gift entitlements revoke. Refunded donations leave supporter rankings.
- Gift Premium uses verified fixed-duration orders, secure random codes, expiry, single-use redemption, verified recipient accounts and bound public recipient IDs. Unpaid checkout produces no redeemable gift. Username changes cannot redirect a bound gift.
- Hall of Fame ranks only net verified voluntary donations. Stars and subscriptions are excluded. Public participation is off by default, requires adult declaration or administrator-verified guardian permission, supports anonymity, and hides amounts by default. Children with guardian consent cannot publish amounts.
- Legendary cosmetic catalog, actual UTC monthly seasons, free learning-earned mystery claims, dated availability, free/Premium cosmetic progression, evidence-based founder badge eligibility, normalized class champions, rooms, gifts, museum, supporter wall and mastery-only Elite recognition are connected to existing learning facts. No purchase changes test results, XP, class accuracy or academic rank.

## Administration

Verified account identity IDs and explicitly configured hashed public identities control administrative access. The user-requested exception for the existing rank-34 wolf account uses a **one-time nomination snapshot on the exact configured origin**. It follows existing ranking exclusions/sort, records a permanent hashed identity and audit event, and never follows future rank/avatar changes. A mismatch freezes pending; configuration correction is required rather than guessing.

The admin directory contains existing learner names/avatars/public hashes, never guest bearer keys. Audited `admin/grant` supports Stars or fixed-duration Premium, including self, using public target IDs, reasons and idempotency keys. Catalog prices/availability, plans, Stars packages, Rive registry, season reward tracks, guardian/supporter visibility, payments, refunds, adjustments, ledger, subscription records and audit records are managed through protected routes.

## Security checks

- Identity comes from the existing authentication boundary; client roles and balances have no authority.
- State-changing requests enforce same-origin headers and bounded JSON bodies. Financial requests require scoped request keys and body fingerprints; collisions reject with 409.
- Failed gift/payment/purchase attempts retain rate counts despite financial rollback. Declined privileged/financial attempts are audited without storing secrets, gift codes or request bodies.
- Rive assets cannot be made purchasable while pending. Activating a registry entry requires a local `/premium/rive/*.riv` path, license evidence, animation/state machine metadata and CC BY attribution when applicable. Existing ready entries are revalidated after edits.
- Administrator wallet changes require reasons and immutable ledger/audit events. Provider callbacks require server verification and exact stored currency/amount; provider event IDs are consumed atomically.

## Rive status

Server seed metadata derives from `src/premium-rive-assets.json`, avoiding invented sources. Diamond, Tag Label and Premium license verification remains pending. Crown, Sobo and Panda listings have documented CC BY 4.0 metadata; their permitted downloadable `.riv` files have not been obtained. **All six assets are pending and unavailable for purchase.** Static cosmetics are separately identified products. Legitimate asset files and verified runtime names are external requirements.

## Validation

`node tests/premium.mjs` passes **159 assertions**, covering zero initial balance, authoritative prices, authorization/origin/ownership, replay and idempotency collision, real concurrent wallet spending with forced optimistic CAS callback retries, atomic purchases, customization refresh/restore, refund debt/freeze, ledger/audit privacy, real-learning rewards, no XP modification, subscription activation/cancellation/expiry, premium report enforcement, donation isolation/privacy/refunds, gifts/payment/eligibility/reuse/reversal, unavailable Rive assets and rejected noncommercial licenses, verified webhook amount/signature/replay, idempotent migration, one-time admin snapshot binding and failed-code throttling.

Frontend integration, password lifecycle, browser screenshots and the full regression/build results are recorded by the corresponding integration work. This service does not claim a live payment provider or downloaded Rive assets.

## Rollout and operational limits

Deploy additive migration/service with the provider disabled, reviewed server prices and admin configuration. Review the one-time nomination result, then verify external Telegram receipts through the admin screen. Back up the existing datastore before rollout. Activate only reviewed local Rive files with matching source/attribution metadata. A future payment adapter must verify raw provider requests before emitting confirmed events.

The single-key aggregate is intentional for the existing datastore and correct atomicity; it serializes financial operations. At large scale it should migrate to a datastore with real multi-table transactions and indexed ledgers rather than splitting keys without transaction support. Receipt/idempotency/audit records must not be pruned casually because that can permit replay. Formal automated recurring billing, email delivery, online checkout and licensed animation files remain external integrations.
