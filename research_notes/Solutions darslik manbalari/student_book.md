# Solutions Pre Intermediate Student Book

## Which edition and level were actually verified?

### Takeaway
The publisher identifies this as Solutions Third Edition, by Tim Falla and Paul A. Davies. Pre-Intermediate is B1; A2–C1 describes the multi-level series, not this one book. [Publisher](https://www.oup.es/solutions-3rd-ed/)

### Cited Findings
- The publisher provides separate Student’s Book and Workbook sample links for this level. [Publisher](https://www.oup.es/solutions-3rd-ed/)
- The linked Student’s Book sample is legitimate publisher-hosted material, but the browser refused its 11,699,439-byte payload. No PDF was retrieved locally: shell networking failed DNS resolution. Do not claim this sample was read. [Official sample](https://www.oup.es/wp-content/uploads/2024/07/Solutions3ed-PreInt-SB.pdf)
- The supplied Student’s Book mirror exposes a Third Edition cover, contents and lesson OCR. It is useful for factual curriculum verification; its reproduction rights are not established. No pages, complete exercises, reading passages or transcript text were copied into the curriculum inventory. [Student’s Book mirror](https://studylib.net/doc/28378135/solutions-pre-intermediate-3ed-students-book)

### Inferences
- Use the official publisher metadata as edition/level authority, and identify third-party OCR as the evidence for individual references.

### Gaps
- A complete authorized local copy was not present in the file search.
- Original audio recordings and their redistribution rights were not accessed.

## What curriculum references can implementation use?

### Takeaway
The structured companion file `curriculum-research.json` contains 76 factual lesson mappings: Introduction A–D, then nine A–H sequences. It includes unit/section, observed Student’s Book page references, paraphrased objectives, skill and verification level. [Contents evidence](https://studylib.net/doc/28378135/solutions-pre-intermediate-3ed-students-book)

### Cited Findings
- Introduction runs on pages 4–7; Unit 1 on 8–17. The Teacher’s Guide independently confirms their source relationships and corresponding Workbook pages. [Teacher’s Guide](https://studylib.net/doc/27440618/solutions-pre-intermediate-3rd-teacher-book-compress)
- Main unit starts are 8, 18, 30, 40, 52, 62, 74, 84 and 96. Reading and vocabulary lessons span two pages; other main lessons use one page. All references in the structured file came from the observed contents, rather than invented exercise numbers. [Student’s Book contents](https://studylib.net/doc/28378135/solutions-pre-intermediate-3ed-students-book)
- Unit 1 goes from emotion vocabulary through past simple, gist listening/advice, adjective endings, reading, narration and event writing. Introduction includes present tense contrast, stative uses, appearances, articles and existential forms. [Student’s Book](https://studylib.net/doc/28378135/solutions-pre-intermediate-3ed-students-book)
- Unit 1 Workbook A–H references are pages 8–15. Its review is 16–17, Workbook trainer 1 is 18–19, and cumulative Introduction–1 is 108–109. [Teacher resource map](https://studylib.net/doc/27440618/solutions-pre-intermediate-3rd-teacher-book-compress)

### Inferences
- Preserve existing grammar topics as supplementary practice; map them to matching objectives without claiming the old eight-question sets cover the full textbook.
- Original PandaPrep activities may teach these verified objectives while remaining explicitly distinct from Oxford exercise content.

### Gaps
- `contents-verified` means contents inspected, not every exercise and lesson page quality-reviewed.
- Only Introduction and Unit 1 A–D were inspected beyond the contents in this research pass. Detailed qualification is stored per entry.

## What supplementary references and availability limits matter?

### Takeaway
The contents establish five Student’s Book trainers and starts for supplemental banks. Detailed supplements are adjacent research scope; missing assets must remain unavailable. [Student’s Book contents](https://studylib.net/doc/28378135/solutions-pre-intermediate-3ed-students-book)

### Cited Findings
- Student’s Book trainers begin at 28, 50, 72, 94 and 106. Their formats are captured in JSON, including reading, listening, language-use and speaking. Writing is also shown in subsequent trainer task text, so do not interpret a compact contents line as proof that writing is absent. [Student’s Book](https://studylib.net/doc/28378135/solutions-pre-intermediate-3ed-students-book)
- Culture starts at 108, Vocabulary Builder at 117, Grammar Builder/Reference at 122, and extra speaking at 142. [Contents](https://studylib.net/doc/28378135/solutions-pre-intermediate-3ed-students-book)
- The official Workbook sample is a readable ten-page Unit 2 extract, corroborating the A–H skill sequence and review. [Publisher Workbook sample](https://www.oup.es/wp-content/uploads/2024/07/Solutions3ed-PreInt-WB.pdf)

### Inferences
- Distinguish an original audio transcript authored for PandaPrep from any Oxford transcript. A browser speech-synthesis facility is synthetic playback, not an official recording.

### Gaps
- No original audio asset was verified or downloaded. Every inventory audio entry is intentionally `unavailable`, with null asset/track identifier.
- Full Workbook, Culture Bank, Grammar Builder, Vocabulary Builder and cumulative-review detailed inspection remain separate from this Student’s Book mapping.
- Third-party OCR can misorder columns. For instance the contents garbles the 9F page label, while the Teacher’s Guide explicitly confirms 102–103; the JSON records that corroborating URL. [Teacher’s Guide](https://studylib.net/doc/27440618/solutions-pre-intermediate-3rd-teacher-book-compress)
