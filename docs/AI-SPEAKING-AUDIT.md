# PandaPrep AI Speaking Teacher — implementation and final audit

Implemented in the existing `lingoloot` project on 2026-10-16. The deliverable archive is `../PandaPrep-Localhost-5173-Netlify.zip`.

## What changed

Panda Lab → English / Arabic → existing Speaking Club → Panda AI Teacher opens a dedicated full-screen call. The existing three-minute student-to-student Speaking Club remains available. Existing authentication, profile data, other games and learning features are reused.

The new call has English/Arabic interface text, microphone permission on explicit Start, voice-activity-based turn completion, manual Send now, typed questions/examples, AI speech playback, interruptions, mute, subtitles, a compact transcript/correction panel, visible countdown, warning messages, End Call and an explicit new-session action. It uses the user's original teacher video. The original MOV was not modified. Its already-compatible H.264 video packets were losslessly moved into a fast-start MP4; no re-encoding, crop, recoloring or replacement panda. The mouth video plays only during actual AI playback and pauses during listening/thinking, blocked playback and hang-up. See `PANDA-VIDEO.md` for exact media hashes and metadata.

## Provider and communication

Gemini is the default AI provider from the existing authenticated backend:

- Recognition: Gemini audio transcription, selected `en`/`ar` prompt.
- Tutor + contextual classroom safety: `gemini-2.5-flash`, server-only instructions and JSON outputs.
- Speech: `gemini-2.5-flash-preview-tts`, default `Kore`, selected English/Modern Standard Arabic instructions.

OpenAI remains an optional fallback when only `OPENAI_API_KEY` is configured.

This is an actual integration with dynamic model responses and generated speech, not a scripted success simulation. **This release buffers one final utterance and its response; it does not provide streaming Realtime WebRTC or continuous speech-to-speech.** Netlify's stateless architecture and authoritative backend moderation/deadline enforcement informed that choice. API latency and actual teaching/voice quality have not been measured without a provider key.

The exact requested English/Arabic introduction is synthesized once per successfully activated new session. The teacher prompt asks for explanations, relevant examples, student attempts, honest corrections and follow-up questions, and forbids pronunciation claims from text alone. Actual model adherence and multilingual accuracy still need live evaluation.

## Setup and local commands

Required server environment variable: `GEMINI_API_KEY`.

Optional Gemini defaults: `GEMINI_SPEAKING_MODEL=gemini-2.5-flash`, `GEMINI_TRANSCRIBE_MODEL=gemini-3.5-transcribe`, `GEMINI_TTS_MODEL=gemini-2.5-flash-preview-tts`, `GEMINI_VOICE_EN=Kore`, `GEMINI_VOICE_AR=Kore`. The existing practice tutor's `OPENAI_MODEL` is separate. OpenAI fallback uses the existing `PANDAPREP_SPEAKING_*` settings.

```sh
cd "/Users/fcoders/Projects/Fluttrer/English game/lingoloot"
npm install
# Add GEMINI_API_KEY to .env (server only; never VITE_GEMINI_API_KEY).
npm run dev
```

Open `http://localhost:5173/#interactive`. Choose English or Arabic, then Speaking Club → Talk to Panda → Start Conversation. Allow microphone permission. Use HTTPS on devices connecting to a deployed site; arbitrary LAN HTTP origins cannot access the microphone.

On Netlify, set `OPENAI_API_KEY` for Functions in the site's environment settings, then redeploy the complete project using Git or Netlify CLI. A static Netlify Drop upload does not install the API. No production deployment was performed as part of this local ZIP task. Model access and provider billing must be enabled on the supplied OpenAI project.

```sh
npm test                     # 45 existing/new sequential suites
npm run test:speaking         # focused server, media, UI and hook tests
npm run build                # TypeScript, Vite, Worker and Netlify function builds
npm test -- --speaking-browser # opt-in real Chromium tests; needs an unrestricted environment
python3 scripts/package-netlify.py --name PandaPrep-Localhost-5173-Netlify
```

## Enforcement and privacy audit

The backend atomically records `startedAt` and `endsAt = startedAt + 600000` after microphone permission. Muting, activation retries, refreshes, reconnects, client clock changes and additional tabs do not change that deadline. Server timestamps and monotonic client elapsed time drive the display. Every upstream stage checks durable session status and deadline; a deadline timer aborts requests. Generation fencing and one-turn locks reject outdated results across serverless instances; cancellation is observed across instances within the polling interval (approximately 750 ms). Browser request disconnects also abort upstream work. The client stops already-delivered audio at expiry; a server cannot erase audio bytes already delivered to a modified browser.

An immutable client ID owns each session, with one pending/active session per learner. Refresh does not automatically reopen a call or request microphone permission. If a page's hang-up request could not reach the server, another newly mounted page may be locked out until the original deadline/pending reservation expires. Creation is limited to eight sessions per hour, with turn and body-size limits. Guest identity remains the existing bearer capability; signed accounts retain existing password/Google protections.

Contextual final-transcript moderation checks English, Arabic and Uzbek/transliterations. Only high-confidence directed abuse outside educational context ends the current session; quoted/educational words and uncertain recognition are exempt. Low/unknown transcription confidence requests repetition. The orchestration is tested with classifications supplied by fixtures; actual model detection accuracy is not proven. Safety events contain only timestamp, category and language; no account-wide ban is added.

PandaPrep writes no raw voice recordings to the database. Short recent conversation context is kept per learner for cold serverless continuity and removed on end, logout and expiry checks. Abandoned expired records are cleared on the next access; exact-time hard deletion requires a scheduled retention sweep. OpenAI's own data-processing policies apply; no claim of zero provider audio retention is made. No API secret or tutor system prompt is delivered as frontend credentials. The distributed ZIP contains `.env.example`, not `.env` or student `.data`.

## Verification status

- `npm test`: all 45 default suite files passed, including all existing regression suites.
- `npm run build`: passed TypeScript, client, Cloudflare Worker and Netlify function builds. Existing large-chunk warning remains; no configured lint script exists.
- `git diff --check`: passed.
- Media checks: source MOV hash unchanged, exact original H.264 packet hash preserved, 576×640, 30 fps, complete 598.2-second video, fast-start MP4, original-frame poster and HTTP byte ranges verified.
- API tests: immutable 600-second deadline and boundaries, expiry during generation, ownership, duplicate introduction/turn prevention, CAS concurrency, two-student privacy, auth logout, abuse gating, quote exemptions, low confidence, API contract, body limits and cancellation passed with injected providers/REST fixtures.
- UI tests: actual app routing and real unconfigured backend exercised in JSDOM; video state and all call controls also exercised with an isolated hook fixture. Hook tests execute production transport, MediaRecorder Blob → base64 → fetch, voice/silence turn handling, track/context cleanup, mute, interruption, stale async results, timeout and safety cleanup using explicitly mocked media primitives.
- Real Chromium attempt: blocked by the environment's macOS sandbox (local listening and Chromium Mach-port permission denied). Elevated test execution was also rejected by automatic approval policy. Real rendered desktop/mobile screenshots, physical microphone/speaker behavior and Safari/iOS/Android compatibility remain unverified.
- Live provider attempt: not performed; `GEMINI_API_KEY` is absent in this workspace. Actual speech recognition, spoken introductions, grammar evaluation, English/Arabic voice quality, multilingual abuse accuracy and real latency require a live key and device testing. The app visibly reports missing configuration and never presents a fake successful AI reply.

## Acceptance checklist

| Scenario | Evidence / status |
| --- | --- |
| Panda Lab → English/Arabic → club → AI | Actual app route tests passed |
| English/Arabic spoken introduction | Backend once-only TTS request and hook playback tested with fixtures; live voice unverified |
| Student microphone reaches AI transport | Production recording/base64/fetch code tested with media fixtures; physical device/provider unverified |
| Dynamic explanations and correct/incorrect answer evaluation | Real provider adapter and prompt implemented; contract/correction forwarding tested; actual model accuracy unverified |
| Selected language and isolated context | API, auth, UI and REST fixture tests passed |
| Original talking video | Exact compressed video payload verified; no visual changes |
| Speaking loop and pause during silence | Native loop configured; play/pause state tests passed; real browser/device playback unverified |
| Seamless loop boundary | Original first/final frames differ and original has scene cuts; seamless editing intentionally not performed |
| Permission denial / device errors / End Call | Hook/UI lifecycle fixture tests passed; all tracks and context stopped |
| Abuse hang-up and educational exemptions | Server gating/cleanup tested with English/Arabic/Uzbek fixture classifications; model accuracy unverified |
| Ten-minute expiry / refresh / second tab | Backend timestamps, old-ID rejection, ownership and cold-instance tests passed |
| Mobile/desktop stability | Responsive, safe-area and visual-viewport styles implemented; CSS checked structurally; rendered device QA unverified |
| Two students cannot read each other's sessions | Real authentication-wrapper tests with distinct accounts passed |
| Existing application features | Existing complete regression suite passed |

## Files created or modified

Created:

- `src/AISpeakingTeacher.tsx`, `src/AISpeakingTeacher.css` — immersive bilingual view and responsive call layout.
- `src/speaking/languages.ts`, `src/speaking/types.ts` — localized copy, language configuration and contracts.
- `src/speaking/transport.ts`, `src/speaking/usePandaCall.ts` — authenticated voice transport, microphone/VAD, playback, timer and cleanup.
- `server/ai-speaking.mjs`, `server/ai-speaking-provider.mjs` — durable session lifecycle and OpenAI integration.
- `public/tutor/panda-teacher.mp4`, `public/tutor/panda-teacher-poster.jpg` — unchanged original visual stream and original-frame poster.
- `tests/ai-speaking.mjs`, `tests/ai-speaking-integration.mjs`, `tests/ai-speaking-hook.mjs`, `tests/ai-speaking-ui.mjs`, `tests/ai-speaking-browser.mjs`, `tests/speaking-media.mjs` — contract, lifecycle, privacy, UI/media and optional browser coverage.
- `scripts/run-tests.mjs` — preserves sequential existing suites and supports opt-in Speaking browser suite.
- `docs/AI-SPEAKING.md`, `docs/PANDA-VIDEO.md`, `docs/AI-SPEAKING-AUDIT.md` — setup, media provenance and this audit.

Modified:

- `src/InteractivePractice.tsx`, `src/SpeakingClub.tsx`, `src/SpeakingClub.css` — existing club entry and dedicated AI route.
- `server/auth.mjs` — existing identity enforcement, speaking route and logout cleanup.
- `server/local.mjs`, `server/netlify-api.mjs`, `server/worker.mjs` — server-only configuration and bounded audio request handling.
- `server/serve.mjs` — MP4 content type and byte-range playback support.
- `.env.example`, `package.json` — documented configuration and verification scripts.
- `scripts/package-netlify.py` — validates an archive before atomic replacement and limits named packaging to the requested ZIP.
- `deploy/NETLIFY-YUKLASH.md` — AI setup/deployment instructions included in the package README.
- `netlify/functions/api.mjs` — rebuilt bundled function. `dist/` rebuilt as generated output.
- `../PandaPrep-Localhost-5173-Netlify.zip` — updated full source, production assets and server function package.

The original `video.MOV`, student data and unrelated ZIP archives remain unchanged.
