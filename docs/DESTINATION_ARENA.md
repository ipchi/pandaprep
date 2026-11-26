# Destination B1 LIVE ARENA

## Run

Use Node 22+ and the existing installed dependencies. Run `npm run dev -- --port 5173`. Open **Do‘stlar bilan → Destination B1** or **Destination B1 → Do‘stlar bilan o‘ynang**. Choose real units and categories, a sequence, flashcards or English dictation, time, optional music and auto advance. Create a room and share the four-digit PIN or invite link. Players join from separate devices/browser profiles, press **Tayyorman**, then the host starts.

The vocabulary source contains 1,167 entries across 14 vocabulary units with actual book numbers 3, 6, 9, …, 42. No Unit 1/2/5 vocabulary or grammar was fabricated. Non-consecutive selections use only the selected actual unit IDs.

## Implementation

`src/destination-arena.mjs` owns curriculum filtering and round-robin/category/unit/random scheduling. The server snapshots these entries at room creation. `server/destination-party.mjs` uses the existing atomic database adapter and authenticated/guest learner identity. Official timers, answer validation, flip penalties, scoring, readiness, permissions, auto progression and reactions run on the server. The existing local filesystem, Netlify Blobs conditional writes, and Cloudflare D1 deployment adapters are reused. No extra service or dependency was added.

Clients poll shared snapshots every second, matching the existing Friends architecture. Revision checks reject stale snapshots. A refresh restores the authorized room membership, answers and score. This is shared multiplayer polling, not a WebSocket service. All devices must reach the same API deployment; a static-files-only deployment cannot host multiplayer. Expired/closed rooms reject requests, and expired PIN snapshots can be replaced.

During an open word, clients receive submission status only: current correctness, points and new rankings are withheld until everyone submits or the official timer expires. Flipping a card commits an incorrect answer once; it reveals only that learner’s card. Duplicate answers cannot change the grade or add points. The results screen reuses the actual Friends AnimatedLeaderboard, Podium, sound/music controls and reaction UI. English TTS uses the existing browser speech hook; its text necessarily reaches that browser for speech synthesis. Existing XP/progress rewards are not modified by multiplayer scores.

`LetterAnswer` supports public fixed-length metadata without word-boundary hints without needing an unrevealed answer key. Solo test flashcards also record a reveal as incorrect immediately and persist it across refresh/navigation.

Auto mode shows the closed-round leaderboard for seven official seconds, then starts the synchronized next-word countdown. The host can toggle it in results. Music and its volume/mute controls reuse the existing manager; dictation silences background music while a word is open. Reactions reuse the existing Rive/emoji fallback panel and are synchronized through authorized room events with a cooldown.

## Mobile navigation

`SidebarNavigation` keeps the existing menu source and persistence. Mobile uses a blue/white drawer through 900px, independent menu scrolling, fixed search/header and a fixed account footer. It includes focus trapping, inert background, scroll restoration, real search/favorites/recent-page deduplication, safe-area padding and reduced motion. Desktop pill navigation rules above 900px remain intact.

## Verification

- `npm run build`
- `node tests/destination-arena.mjs`
- `node tests/destination-vocabulary-ui.mjs`
- `node tests/sidebar-navigation.mjs`
- `node tests/destination-arena-browser.mjs`

The browser suite uses three isolated Chromium identities and the real local API, then checks 320, 360, 375, 390, 414, 430, 576, 768px, short/landscape viewports and 1440px desktop. Screenshots are under `test-results/arena-screenshots`. Physical iOS/Android devices and production hosting are not covered by headless Chromium.

The full existing `npm test` currently stops in `tests/auth-ui.mjs`: it expects `.my-ranking` markup that the existing Rankings page does not render. The Arena, vocabulary, navigation, identity/API, and other preceding suites run independently. No ranking page was changed for this feature.

## Changed files

- Arena: `src/DestinationParty.tsx`, `src/DestinationParty.css`, `src/destination-arena.mjs`, `src/destination-arena.d.mts`, `server/destination-party.mjs`.
- Integration/fixes: `src/DestinationVocabulary.tsx`, `src/LetterAnswer.tsx`, `src/Live.tsx`, `src/Reactions.tsx`, `src/store.tsx`, `server/core.mjs`.
- Mobile navigation: `src/SidebarNavigation.tsx`, `src/SidebarNavigation.css`, `src/MobileAccountPanel.tsx`, `src/components.tsx`.
- Checks: `tests/destination-arena.mjs`, `tests/destination-arena-browser.mjs`, `tests/destination-vocabulary-ui.mjs`, `scripts/run-tests.mjs`.
- Build output regenerated in `dist/` and `netlify/functions/api.mjs` by the existing production build.

The final browser regression also verifies that all slots look identical before typing and that typing/pasting beyond the fixed slot count cannot add slots or exceed the character limit. Space occupies one slot only when the learner types it.
