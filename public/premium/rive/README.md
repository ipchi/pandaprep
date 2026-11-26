# Requested profile Rive assets

Only these six owner-selected Marketplace entries belong in the Premium animation registry:

- Diamond Badge: https://rive.app/marketplace/545-1023-diamond-badge/
- Animated Badge / Tag Label: https://rive.app/marketplace/18291-34330-badge-taglabel-animation-light-theme/
- Premium Badge: https://rive.app/marketplace/20147-37907-premium-badge/
- Crown: https://rive.app/marketplace/27197-51363-crown/
- Sobo: https://rive.app/marketplace/28761-54484-sobo/
- Panda: https://rive.app/marketplace/12764-24189-panda/

The unrelated Panda Emotion collectible and its binary were removed at the owner's request. Do not substitute another panda, invented artwork, or any other animation for these six entries.

Actual `.riv` binaries are still unavailable in this session: shell network access cannot resolve rive.app and no browser is connected to the automation tools. The Marketplace page URL is not a runtime animation file. Crown, Sobo and Panda metadata/license links were confirmed from their official pages; the first three listings could not be read through web search.

## Install the exact originals

1. Download the `.riv` using each exact official Marketplace Download button and preserve source/license evidence.
2. Add the binary here and record its exact `/premium/rive/*.riv` path in `src/premium-rive-assets.json`.
3. Verify `RIVE` header, artboard/state-machine names and dependencies with the official runtime; record bytes and SHA-256.
4. Mark only the verified available entry `ready` and update credits. The catalog migration then enables the corresponding built-in product while preserving administrator decisions.

Stars purchases atomically equip the chosen Rive decoration beside the profile name. Pending source listings remain unavailable for purchase.

Runtime: official `@rive-app/webgl2` 2.40.1, loaded lazily with a two-instance limit, offscreen cleanup, hidden-tab pause and reduced-motion static frames. Documentation: https://rive.app/docs/runtimes/web/web-js

Automated runtime lifecycle tests use explicit mocked Rive data when no exact binaries are available; they do not claim actual downloaded-file or GPU playback verification.
