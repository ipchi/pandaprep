# I HATE HIPPO — PandaPrep integration

The game lives at `#games/i-hate-hippo`, with an entry in the existing sidebar and homepage. The current React 19 / TypeScript / Vite application, authentication, learner profiles and Node/D1/Netlify persistence remain in use. No second framework, backend service or paid asset is required.

## Running

Run `npm run dev -- --port 5173` from `lingoloot`, then open `http://localhost:5173/#games/i-hate-hippo`. Production: `npm run build` followed by `npm start`. The existing `/api` server is required for both solo and cooperative play. Static hosting alone displays the menu and a clear connection error when starting; it never substitutes fake multiplayer.

For Netlify, use the complete `PandaPrep-Mastery-Hippo-Netlify.zip` source package with a Git-connected build or the Netlify CLI. Netlify Drop alone does not install functions. Existing Google credentials and database settings are unchanged. See `deploy/NETLIFY-YUKLASH.md`.

## Implemented

- Scoped midnight/lime/purple game entry, original Hippo art, responsive modes, tutorial, native modal dialogs and saved settings in Uzbek, English and Russian.
- Story Survival and private Team vs Hippo rooms for 2–4 actual players. A host also plays. Room invitation codes, ready gates, reconnecting state, host migration in the lobby, leaving and 30-minute expiry.
- The Escape laboratory: side-scrolling camera, parallax architecture, platforms, gaps, hazards, energy pickups, six safe terminals, checkpoints, three lives and automatic respawns.
- Fixed-step acceleration, braking, jumping, landing and server-owned collisions, health, boss AI, telegraphed attacks and immunity. The renderer animates at display speed; React handles HUD changes rather than individual render frames.
- Thirty-two parameterized mathematics topics with increasing difficulty, a persisted 500-prompt recent history, unique question IDs, distinct choices, server validation, replay protection and explanations after answering. Trusted answer keys are absent from the game’s client module.
- Mathematical victory uses exact `correct * 100 >= total * 65` and a minimum of 20 scored questions. Cooperative play uses the team’s combined answers. Combat victory independently depletes 320 boss HP.
- Math Blaster (20 energy, 0.7-second cooldown, 40 damage, 700-unit range), Freeze Trap (25 energy, 12-second cooldown, 4.5-second stun), Speed Boost (15 energy, 10-second cooldown, 5-second duration), Shield (20 energy, 15-second cooldown, one hit within 10 seconds). Correct answers restore 35 energy and 10 HP; cooldowns and effects are server validated.
- Keyboard: A/D or arrows, Space/W/up to jump, E for a terminal, J/K/L/I for abilities. Multi-pointer touch controls with pointer cancellation and an optional left-handed layout.
- Pause and restart in solo; online games explicitly continue while the menu is open. Result screens show personal accuracy, correct/total, time and earned XP.
- Learner match history and win/loss counters, idempotent rewards in the existing profile. Claims outlive the displayed history for the entire room lifetime. Existing global rankings incorporate XP when read.
- Original synthesized ambience/effects, separate volume controls, global PandaPrep mute, reduced motion, resolution presets, fullscreen and event/audio/animation cleanup.

## Architecture and limits

Phaser’s official React/Vite templates were evaluated: <https://docs.phaser.io/phaser/getting-started/project-templates>. A dedicated Canvas 2D renderer and a small shared deterministic physics module were selected because gameplay authority must run in the existing HTTP/serverless deployment, without adding a heavyweight client engine or another backend. No Three.js dependency was needed.

Private co-op reuses HTTP persistence with ordered input requests about every 120 ms and interpolated 60 FPS rendering. This is real shared server state, but it is **not** a 20–30 Hz WebSocket service. Network latency and serverless storage latency affect responsiveness. A dedicated realtime service remains a future performance upgrade. Simulation catches up in bounded fixed steps; stale controls stop after 450 ms, disconnected players stop simulating after 10 seconds, and a long unattended match does not fast-forward through damage.

Race Survival is visibly marked Coming soon and cannot be started through the API. Public matchmaking, installable/offline PWA packaging, native mobile packaging, purchased cosmetics and skeletal animation clips are not included. The boss uses an original illustration with procedural state poses and particles, rather than a claimed 13-animation skeletal/sprite atlas.

## Assets

- `public/games/i-hate-hippo/hippo.webp`: original transparent artwork made with the built-in image generation tool, optimized to 1000 × 1000 WebP, about 148 KiB. Original prompt: a full-body comical, menacing purple hippopotamus, facing right, lavender muzzle, funny ivory tusks, expressive gold eyes, short chunky legs, magenta rim lighting and a teal laboratory cuff; polished hand-painted clay/cel shading, transparent background, no text or other characters. Generated source retained in the tool’s image output; the project copy is self-contained.
- `public/games/i-hate-hippo/explorer.svg`: original project-created laboratory explorer vector. Canvas characters and environment geometry are also original.
- Existing Lucide icons are reused under ISC. No external game-art pack is bundled. Kenney’s CC0 platformer pack was inspected (<https://kenney.nl/assets/new-platformer-pack>); its art direction did not match the original Hippo, so original artwork was used.
- Sound is original Web Audio synthesis. There are no additional remote game assets or recognizable game recordings.

## Verification

`npm run test:hippo` runs authoritative API/physics checks plus React DOM integration with two independent clients. It covers threshold boundaries, zero questions, the required minimum, all question categories, replayed answers, reward duplication, energy/cooldown enforcement, combat victory, invalid/prototype ability names, room membership/capacity, authorization, stale input, disconnect/reconnect, lobby rejoining, expiration, world bounds, jumping and landing, tutorial/settings, keyboard input, pause/resume, results and exit cleanup.

`npm test` runs the existing suite followed by these game checks; `npm run build` compiles TypeScript and packages the existing front-end, Worker and Netlify function.

The managed shell blocks local listening sockets (`listen EPERM`) and Chromium process startup (`MachPortRendezvousServer: Permission denied`). Actual browser screenshots, touch-device gameplay, fullscreen/audio perception and measured frame rate could not be verified in this session. Run the app in an ordinary local terminal to perform these remaining visual/device checks. The stated 60 FPS is a rendering target, not a benchmark result.
