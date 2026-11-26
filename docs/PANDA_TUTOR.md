# Panda Tutor: Linear Functions vertical slice

Implemented 2026-10-11 in the existing PandaPrep application. A dedicated Panda AI Tutor page uses the existing topic data.

## Audit and decisions

The app uses React 19, TypeScript and Vite. `src/content.json` is the existing
curriculum: 36 topics and 486 original multiple-choice questions. The Library
uses `src/pages.tsx`, quiz flow uses `src/Game.tsx`, and profile/XP/mistakes live
in `server/core.mjs`. The same API runs through IndexedDB in offline mode.
Authentication remains the existing per-browser learner key. Existing class,
room, profile, SAT and question data were retained.

There was no lesson flow or generative AI service. The new “Panda AI Tutor”
label is accompanied by “Tekshirilgan interaktiv dars · Generativ AI ulanmagan”.
These are authored, validated templates, not simulated AI/chat responses.

The existing `m13` **Interpreting Linear Models / Chiziqli modellar** is the
actual Linear Functions entry. `m14` Functions includes nonlinear examples and
was deliberately not relabeled as a linear lesson. College Board lists linear
functions under Algebra: [official domain](https://satsuite.collegeboard.org/sat/whats-on-the-test/math/types/algebra).
Lessons connect context, tables, graphs and equations. The strategy follows
IES recommendations to combine concrete/abstract representations, worked
examples with practice, and spaced retrieval: [IES guide](https://ies.ed.gov/ncee/WWC/PracticeGuide/1).
This is an instructional design decision, not a claim of measured learning efficacy.

## Working flow

- “Panda AI Tutor” has its own sidebar/mobile navigation and home at `#tutor`.
  The studio hero and lesson card open `#tutor/m13`. The old `#learn/m13` link
  remains supported. Topic Library and original quiz mode picker remain for quizzes.
- The user's exact `Unknown.png` is reused unchanged as the teaching panda.
  Large worked examples appear in the central classroom. The pointer geometry
  follows the original illustration's stick tip and the visible example/graph,
  recalculating on resize, graph edits, text changes and font loading.
- Original lightweight SVG classroom/background illustrations add depth without
  heavy video or animated image dependencies.
- Three diagnostic questions, with an optional direct start at the life example.
- Taxi: 8,000 UZS starting fee, 3,000 UZS/km. Distance, base and rate sliders
  recalculate cost; formula is revealed in three meaningful steps.
- “Boshqacha tushuntir” cycles to a live function graph/table, then a concrete
  box-and-notebooks model and worked steps. Negative and zero slopes are
  mathematically supported in the graph. SVG descriptions and a value table
  give a text alternative. Native controls support keyboard interaction.
- “Hayotiy misol ko‘rsat” and “Misol ko‘rsat” now select worked examples for
  the current question/concept: slope meaning, rate from observations, initial
  value, evaluation, two-point modeling, reverse solving, or decreasing transfer.
  Thirty authored real-life scenarios rotate, with fresh calculated numbers;
  “Yana boshqa misol” changes the situation as well as the wording. Rotation
  survives refresh in localStorage (counts only, no answers/student information).
  Existing saved sessions without concept metadata remain compatible. Examples
  do not copy assessment answers; revealing one still marks an attempt assisted.
- “Tushundimmi? Tekshir”: three guided items, six mastery items, then a new
  decreasing-water-level transfer problem. Authored original SAT-style items
  remain in English; explanations are in Uzbek. Numeric, decimal and fraction
  inputs and multiple-choice formats are supported.
- Answer checking happens in the shared authoritative API. Private solutions
  and pending explanations are removed from all API responses.
- Independent performance ≥80% leads to transfer; 60–79% changes the teaching
  method and selects targeted subskills; below 60% changes representation and
  returns to guided practice. Thresholds live in `src/tutor-engine.mjs`.
- Help buttons and hints during assessment mark the attempt assisted. An
  assisted transfer cannot grant mastery. New questions are selected on retry;
  recent prompts are avoided (bounded 200-item memory, finite template pool).
- After three failed rounds, prerequisite practice and breaks are offered.
  Nothing locks a learner indefinitely. All stages can be paused and resumed.
- Mastery requires independent transfer plus the prior assessment. First
  mastery earns 100 XP once; early retries earn zero. A due successful review
  earns 20 XP once and schedules the next review. Existing cosmetic XP unlocks
  are reused. Three applicable badges are persisted.
- The 1/3/7/14/30-day review schedule is a configurable initial heuristic,
  not a validated optimal interval. A due-review entry is shown in Practice.

## Storage and compatibility

Optional `Profile.lessons`, `learningErrors`, `learningAchievements` fields are
initialized only when needed. Existing profiles require no destructive
migration. Topic progress, current question, submitted feedback, teaching
method, hints, assessment history and pause state survive refresh. Interactive
slider values are exploratory UI state and reset after refresh/method change.

Errors record topic/subskill/question, prompt, selected/correct answer, attempt,
method, hint use, cautious possible-gap message, outcome and timestamp. They
appear on the **existing Xatolar daftari** page alongside ordinary errors; the
old `mistakes` bank IDs are never replaced with incompatible lesson IDs.
Mastery resolves this topic's outstanding lesson errors, retaining audit records.
The original topic quiz percentages and teacher/class statistics still measure
ordinary bank attempts; tutor mastery is a separate explicit indicator.

## Design

Ivory/lavender/blue gradients, low-opacity SVG mathematics and ambient light,
large interactive center, progress journey, existing panda skin and contextual
support messages. Desktop: three columns when space permits; tablet: two;
mobile: one column with a compact panda/action panel and large touch targets.
Reduced-motion disables floating/transition animations. No heavy video/canvas
dependency or new mascot style. The lesson code is lazy-loaded.

## Tests and limits

`tests/tutor.mjs`: generated item validation, numeric input, profile preservation,
private solutions, learner isolation, pause, adaptive branches, refresh, hints,
independent transfer, XP replay protection, review timing.
`tests/panda-pointer.mjs`: layout geometry, invalid/hidden targets and exact panda asset.
`tests/tutor-examples.mjs`: all seven example types, every scenario, computed
models/results, contextual selection including legacy sessions, rotation and
refresh persistence, unavailable/malformed storage.
`tests/tutor-ui.mjs`: real React + shared API, Library→lesson→sliders→alternative
methods→assessment→reteaching→transfer→completion→error notebook. Zero observed
runtime errors in the DOM harness. Existing app regression tests retained.

Chrome was subsequently reachable through the user's already-running local
server. The new Tutor studio and lesson were visually checked at the native
desktop size and 390px mobile width; the exact panda loaded, the teaching pointer
rendered, and there was no horizontal document overflow. Autonomous Chromium
launch remains blocked, and physical Safari/audio playback was not verified.
Additional full browser checks remain in `tests/browser.mjs`.

Only m13 is complete. Other topics retain all original content and practice.
No placeholder lesson is represented as complete. A future AI provider must
be server-side and separately validate generated instructional material before
scoring; no API key or provider configuration is required for this authored flow.

## Changed files

Tutor: `src/TutorHome.tsx`, `src/TutorHome.css`, `src/PandaTeacher.tsx`,
`src/PandaTeacher.css`, `src/panda-pointer.mjs`, `src/panda-pointer.d.mts`,
`public/tutor/`, `tests/panda-pointer.mjs`, `src/TutorExampleCard.tsx`, `src/tutor-examples.mjs`,
`src/tutor-examples.d.mts`, `tests/tutor-examples.mjs`, `src/TutorPage.tsx`, `src/TutorPage.css`, `src/TutorVisuals.tsx`,
`src/tutor-engine.mjs`, `src/tutor-engine.d.mts`, `src/data.ts`, `src/pages.tsx`,
`src/App.tsx`, `src/components.tsx`, `server/core.mjs`, `tests/tutor.mjs`,
`tests/tutor-ui.mjs`, `tests/browser.mjs`, `package.json`.

Music: `src/music-manager.mjs`, `src/music-manager.d.mts`, `src/music-instance.ts`,
`src/music.tsx`, `src/music.css`, `src/store.tsx`, `src/Game.tsx`, `src/ExamPage.tsx`,
`src/Live.tsx`, `src/LiveResults.tsx`, `src/sound.tsx`, `server/serve.mjs`,
`public/audio/quiz-master-382651.mp3`, `public/audio/README.md`, `tests/music.mjs`,
`deploy/netlify.toml`, `ASSET_CREDITS.md`, `README.md`.

## Per-topic coverage

See the table below. “Original practice retained” means the existing quiz
continues to work; it does not imply a completed interactive tutor lesson.

| Topic ID | Existing topic | Tutor status |
|---|---|---|
| m01 | Exponents & Radicals | Original practice retained; tutor not authored yet |
| m02 | Percent | Original practice retained; tutor not authored yet |
| m03 | Exponential vs. Linear Growth | Original practice retained; tutor not authored yet |
| m04 | Proportion | Original practice retained; tutor not authored yet |
| m05 | Rates | Original practice retained; tutor not authored yet |
| m06 | Expressions | Original practice retained; tutor not authored yet |
| m07 | Manipulating & Solving Equations | Original practice retained; tutor not authored yet |
| m08 | More Equation Solving Strategies | Original practice retained; tutor not authored yet |
| m09 | Systems of Equations | Original practice retained; tutor not authored yet |
| m10 | Inequalities | Original practice retained; tutor not authored yet |
| m11 | Word Problems | Original practice retained; tutor not authored yet |
| m12 | Lines | Original practice retained; tutor not authored yet |
| m13 | Interpreting Linear Models | Complete vertical slice |
| m14 | Functions | Original practice retained; tutor not authored yet |
| m15 | Quadratics | Original practice retained; tutor not authored yet |
| m16 | Synthetic Division | Original practice retained; tutor not authored yet |
| m17 | Complex Numbers | Original practice retained; tutor not authored yet |
| m18 | Absolute Value | Original practice retained; tutor not authored yet |
| m19 | Angles | Original practice retained; tutor not authored yet |
| m20 | Triangles | Original practice retained; tutor not authored yet |
| m21 | Circles | Original practice retained; tutor not authored yet |
| m22 | Trigonometry | Original practice retained; tutor not authored yet |
| m23 | Reading Data | Original practice retained; tutor not authored yet |
| m24 | Probability | Original practice retained; tutor not authored yet |
| m25 | Statistics I | Original practice retained; tutor not authored yet |
| m26 | Statistics II | Original practice retained; tutor not authored yet |
| m27 | Volume | Original practice retained; tutor not authored yet |
| context | Words in Context | Original practice retained; tutor not authored yet |
| ideas | Central Ideas | Original practice retained; tutor not authored yet |
| inference | Inferences | Original practice retained; tutor not authored yet |
| evidence | Command of Evidence | Original practice retained; tutor not authored yet |
| structure | Text Structure | Original practice retained; tutor not authored yet |
| boundaries | Boundaries | Original practice retained; tutor not authored yet |
| grammar | Form, Structure & Sense | Original practice retained; tutor not authored yet |
| transitions | Transitions | Original practice retained; tutor not authored yet |
| synthesis | Rhetorical Synthesis | Original practice retained; tutor not authored yet |
