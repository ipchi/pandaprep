# Panda interactive teacher

The existing authenticated `/api/panda-ai/chat` endpoint accepts chat requests and exercise actions. NDJSON events carry `meta`, `source`, `delta`, complete validated `card`, `error`, and `done` events. Keys never appear in public cards or saved chat messages. Exercise records are stored under the learner identity, with seven-day validity and action rate limits. Existing exam restrictions also apply to hints, checking, and reveals.

Local inference uses Ollama `/api/chat` with streaming. Run `node scripts/panda-model.mjs` and `npm run dev -- --port 5173`. The portable runtime and model weights live in ignored `.data/panda-model/`. Default model: qwen3:4b. The first generation can be slower while weights load. This is an existing open model integrated with PandaPrep, not a model trained from scratch.

`PANDA_LOCAL_URL` and `PANDA_LOCAL_MODEL` are server-only settings. Local development defaults to `http://127.0.0.1:11434`. Netlify does not host the model weights or run Ollama; a separately hosted trusted model service would be required there. Do not publicly expose an unauthenticated Ollama server.

Structured cards use `src/panda-teaching-protocol.mjs`. Unknown properties and unknown card kinds are rejected. Exercises are generated from verified templates independently of model prose. Current automatic templates cover linear equations, percentages, fractions, arithmetic sequences, one English grammar exercise, and one Arabic sentence exercise. Model-generated prose is not a formal proof. Exercise verification uses bounded polynomial coefficient comparison, never random sampling or eval. Rational expressions with variable denominators return an unsupported result. English alternatives are authored; Arabic letter distinctions remain intact, with optional diacritics only where the exercise permits.

Memory counts distinct independent exercise successes. Hints, solution reveal, and prior wrong attempts exclude independent credit. Three different independent successes are required for template-topic mastery. This is not proof of mastery of a whole subject. The initial logic template is easy/medium; expert and almost-impossible puzzle generation are not implemented.

Validation: `node --test tests/panda-teaching.mjs`, `node tests/panda-teaching-ui.mjs`, `npm run build`. The UI test uses real React components with the exercise service and verifies keyboard isolation, inline feedback, and progress updates. `node scripts/panda-model-smoke.mjs` measures real model chunks and latency; it requires the local model service.
