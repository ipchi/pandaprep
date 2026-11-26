# Teacher assignments from the supplied book

The existing Teacher screen now creates **book page + exercise range** assignments.
For example: **9-bet · 20–24-misollar** means exercises 20, 21, 22, 23 and 24,
not 20–24 questions picked from the site's original bank.

## Source and page audit

Source: the user's `panda sat math.pdf` (317 PDF pages). It is a scanned book
without an extractable text layer. Printed book pages 1–315 correspond to PDF
pages 3–317. Rendered page images preserve equations, diagrams and exercise
numbering; mathematical OCR is not used for questions or scoring.

All 315 printed-page positions have local WebP assets in
`public/books/panda-math/`. Footer OCR checked 302 pages; 12 further footers were
checked visually. Printed position 44 / PDF page 46 is blank in the source and
cannot be assigned. The picker clearly displays this when browsing.
`src/book-pages.json` records the original PDF checksum and audited mapping.
`scripts/build-book-assets.py` regenerates assets from that exact local source.
Only the selected page image loads; the whole book is never fetched to preview
a single page. A scrollable enlarged view works without a PDF plug-in.

## Working flow

1. Teacher selects a class and “Vazifa berish”.
2. Select the **printed book page**, with previous/next-page controls.
3. Preview the original page and enter the inclusive exercise range.
4. The summary shows the exact range, count and individual exercise numbers.
5. Prepare four distinct A–D options and a correct answer for each selected
   exercise. An optional question text and short explanation are supported.
   The five actual exercises **9-bet · 20–24-misollar** have visually verified,
   algebra-checked choice conversions prefilled. Other scanned exercises need
   the teacher to author/verify the options; no unverified OCR answers are used.
6. Save the test with optional title/due date to existing shared class storage.
7. Students choose options in a premium mobile-friendly test, with question
   navigation, original-page preview and learner/assignment-isolated drafts.
   Students do not write or upload solutions. No correctness is shown mid-test.
8. Submit all answers once. The shared API scores the actual selected options
   against the private teacher key and saves correct count/total/percentage.
   Exact retries are idempotent; changing answers after submission is rejected.
9. Teacher sees each student's real test result and can select **1–5** plus an
   optional feedback note. The percentage and teacher grade remain separate.
10. Students see grades/feedback on dashboard, mobile Profile and assignment.
    Visible grade screens refresh every five seconds and on tab focus.

Older written assignments have a **Testga aylantirish** teacher action. Existing
work and grades are retained. On the first new test submission, prior written
work is archived in `previousWork`; the previous grade is labeled as belonging
to older work until the teacher grades the new test. The old writing submission
API is retained for compatibility, but rejects writing for a published test.
The current student UI uses choices and read-only historical work only.

The teacher verifies exercise numbers/options/keys against the scan. There is
no claim of automatically extracting or validating every exercise across 315
pages. No fabricated SAT score, XP or per-topic skill progress is awarded for
these teacher-authored assignments. Existing topic quizzes remain unchanged.

## API and validation

The existing `classes/:code/assignment` POST accepts `kind: 'book'` plus
`book: {id, page, from, to}`. It validates the known book, printed page,
nonblank source, integer range (1–100, up to 50 exercises) and teacher ownership.
`count` is derived from the inclusive range. Topics are empty for book work,
so it cannot accidentally launch an unrelated generated topic quiz.

`quiz` contains the exact selected exercise numbers, four distinct nonempty
options (160 characters each), `_bookAnswer` index (0–3), and optional prompt and
explanation (500 characters each). Aggregate authored text is limited to 30,000
characters. Student classroom responses strip answer keys and explanations;
they receive answer feedback only after submitting their own test.

`classes/:code/assignment/:id/quiz` POST lets the class owner convert an older
assignment once. Published keys/options are immutable; create a new assignment
for a different test. `classes/:code/assignment/:id/test-submit` POST verifies
membership, all choices and the stored key, computes the authoritative result
and preserves older work. Teacher-only grading remains available afterward.

`classes/:code/assignment/:id/book-submit` POST requires class membership,
valid book assignment, all selected answers, 4,000 characters per answer and
30,000 characters total. Teachers see class submissions; students see only
their own work. Legacy per-topic progress/quiz scoring is untouched.

`classes/:code/assignment/:id/grade` POST requires the actual class owner,
member's `studentToken`, current `submissionId`, an integer `score` from 1 to 5,
and optional `feedback` up to 1,000 characters. Ownership and submission-version
checks run atomically with the grade update. It does not modify XP or quiz/SAT
scores. `classes/grades` GET returns only the requesting learner's own grades in
classes they belong to; it includes an explicit `awaitingReview` flag.

Cross-device delivery requires the shared API (the full Netlify deployment or
Node server), rather than the static/offline ZIP. Existing browser-profile
identity and class membership are preserved; this change adds no new login.

## Changed files and verification

`src/Teacher.tsx`, `src/BookAssignment.tsx`, `src/BookAssignment.css`,
`src/book.mjs`, `src/book.d.mts`, `src/book-pages.json`, `src/data.ts`,
`server/core.mjs`, `server/serve.mjs`, `deploy/netlify.toml`, `public/books/panda-math/`, `scripts/build-book-assets.py`,
`tests/teacher-book.mjs`, `package.json`, `ASSET_CREDITS.md`.

The dedicated test verifies every local asset and page mapping, invalid ranges,
exact 20–24 selection, teacher/student authorization, preview page changes,
draft preservation, submission/review, idempotent counts and no artificial
scores/XP. It runs the real React application against the shared API in jsdom.
The teacher flow was validated through the DOM harness; additional physical
browser checks remain in `tests/browser.mjs`.

Grading adds `src/Grades.tsx`, `src/Grades.css`, dashboard/profile integration,
and `tests/teacher-grades.mjs`. The test exercises two live React clients against
one shared API: teacher saves, learner updates without reloading, grade edits,
refresh recovery, private feeds, invalid scores, stale submissions and retained
previous grades. `node scripts/grades-preview.mjs` builds an isolated visual QA
page from the real app and API after `npm run build`.

Book tests add `src/BookQuiz.tsx`, `src/BookQuiz.css`, `src/book-quiz.mjs` and
its declarations, the five audited `src/book-quiz-seeds.mjs` exercises, and
`tests/teacher-book-quiz.mjs`. Tests cover computed exponent identities, exact
question coverage, hidden keys, no client score spoofing, concurrent duplicate
submissions, own-result privacy, choice draft recovery, 100% end-to-end scoring,
immutable submitted results, teacher review/grading and legacy preservation.
