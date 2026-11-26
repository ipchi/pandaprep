# Password credentials and account security

## Integration

`server/password-security.mjs` extends the existing guest/Google identity system, preserving learner IDs, progress, classes, preferences and premium inventory. It does not grant administrative access.

`makePasswordSecurity(db, options)` exposes `handle`, `isPublic`, `hasCredential`, `getVersion`, `getAccount` and `validateSession`. Route public login/forgot/reset before resolving the existing identity. Route other password actions with the resolved `{learnerId, account, session}`. Before accepting an opaque session, call `validateSession`; before accepting a guest UUID, reject `hasCredential`. Password session accounts use `getAccount` when a Google identity does not exist. Newly issued Google sessions must include `credentialVersion: await getVersion(learnerId)`.

The existing Google linking service calls `claimGoogleIdentity(learnerId, sub)` before writing the identity. Its lock shares the password aggregate, preventing a concurrent guest-to-Google link from taking over a newly password-protected learner. Existing verified exact-subject Google identities remain eligible.

`verifyReauthentication(credential, {nonce, learnerId})` must verify the Google JWT signature, issuer, configured audience, expiration, verified email, recent issued-at timestamp, exact nonce and exact existing Google subject. The credential service generates and atomically consumes five-minute browser-bound challenges. A frontend callback is never proof of identity.

`AccountSecurity.tsx` is the Settings → Account & Security → Password interface, including username/password login, set/change, recovery, visibility, strength and active devices. `acceptAuthSession(data)` saves the new opaque token and updates the existing Store without losing the same learner's mounted recovery-code notice.

## Additive schema

New atomic document key: `auth:password:v1`, schema version 1. It contains keyed credentials, a unique normalized username index, device metadata, hashed expiring reset tokens, browser-bound reauthentication challenges and bounded rate-limit records. Each credential stores a unique random 128-bit salt, PBKDF2-SHA256 derived 256-bit hash with 310,000 iterations, version generation, username, timestamps, failed-attempt suspension and a hashed 256-bit recovery capability. Existing `session:<SHA256>` keys store only hashes of random opaque `pp_` bearer tokens. No SQL table or ORM is added because existing deployments use single-key state transactions.

Username allocation, password updates, reset consumption and credential-generation revocation commit through one `db.change`, including on conditional-write retries. Generation changes invalidate all prior password and Google sessions. Concurrent reset requests can consume a reset token only once. At most 20 active password devices are retained per learner. Sessions expire after 30 days.

## Recovery and email configuration

There is no configured email provider in the repository. Every successful password set/change/reset returns a fresh one-time 256-bit recovery code, displayed only in that response. Only its SHA-256 hash is stored. Username plus the saved code creates a 15-minute hashed reset token. The code remains usable until a completed password reset; a completed reset replaces it, consumes all pending reset tokens and revokes previous sessions. This avoids losing recovery merely because an unfinished reset expired.

An optional `sendReset({email, token, expiresAt, learnerId})` callback can deliver reset tokens to the existing verified Google email. Wire a real delivery provider and secure reset-link handler before advertising email recovery. Tokens belong only in the delivery channel, never logs. The current interface uses pasted/reset capabilities, and never falsely claims an email was sent. If a provider is absent, recovery requires the saved code or fresh Google reauthentication for a linked account.

## Security and deployment checks

- Passwords: 8–128 characters, at least one Unicode letter and one number; punctuation and other symbols are optional. Confirmation is required. Browser guidance matches server validation.
- POST mutations reject foreign Origins and cross-site fetches; JSON bodies capped at 20 KB. Authorization remains the existing explicit bearer model, so no ambient cookie CSRF is introduced.
- Public login and recovery use uniform errors; unknown-user password checks still run PBKDF2. Credential setup has authenticated username-availability feedback.
- Password login suspends for 15 minutes after five failures; bounded atomic action/IP/account rate limits survive cold instances. Reverse proxies must set a trustworthy `cf-connecting-ip` or `x-nf-client-connection-ip`; absent trusted IP headers, the service applies a shared limiter.
- Hashes, salts, recovery hashes, reset hashes/tokens and credential generations never appear in status/session GET responses. Device IDs are separate random non-secret identifiers.
- Password errors must not cause the frontend to discard a valid current identity. Only a server-confirmed expired/revoked session should trigger the existing session-expired handler.
- Verify PBKDF2 support and CPU budget on the deployment runtime. The service fails closed if the runtime cannot derive at the configured work factor; never lower hashing strength silently.
- Recovery UI must remain mounted until the user explicitly acknowledges saving the code. Avoid persisting the raw code in localStorage, telemetry or logs.

## Validation

`node tests/password-security.mjs`: credentials, hash secrecy, guest progress preservation, login, origin/rate limits, atomic usernames, OAuth proof, session revocation, recovery, expiry, reset races and account isolation.

`node tests/password-security-ui.mjs`: real Settings/password API journey through React and JSDOM, visibility/strength validation, recovery display, changed credentials and session management. Browser layout verification is separate from JSDOM and should use actual mobile screenshots when the environment permits.
