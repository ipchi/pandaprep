import a1 from './a1.mjs';
import a2 from './a2.mjs';
import b1 from './b1.mjs';

export const cefrLevels = [
  {id: 'A1', title: 'Boshlang‘ich'},
  {id: 'A2', title: 'Boshlang‘ichdan yuqori'},
  {id: 'B1', title: 'O‘rta'},
];

export const formulaKey = 'S — ega · O — to‘ldiruvchi · N — ot · Adj — sifat · Adv — ravish · V — fe’l · V1 — asosiy shakl · V2 — o‘tgan zamon shakli · V3 — past participle · V-ing — fe’lning -ing shakli · (+) — tasdiq · (−) — inkor · (?) — so‘roq';

export const cefrTopics = [];
export const cefrQuestions = [];
export const cefrQuestionsByTopic = new Map();

// Each topic starts with its lesson metadata and ends with four cloze templates.
// A question row is passage | correct answer | distractor | distractor | distractor.
// Alternatives in {…/…/…/…} are expanded in parallel across the passage and answers.
for (const [level, source] of [['A1', a1], ['A2', a2], ['B1', b1]]) {
  source.trim().split(/\n\s*\n/).forEach((block, topicIndex) => {
    const [header, pattern, target, meaning, rule, ...templates] = block.split('\n');
    const [slug, group, title, subtitle] = header.split('|');
    const id = `en-cefr-${level.toLowerCase()}-${slug}`;
    const topicQuestions = templates.flatMap((line, templateIndex) =>
      Array.from({length: 4}, (_, variant) => {
        const expand = field => field.replace(/\{([^{}]+)\}/g, (_, alternatives) => alternatives.split('/')[variant]);
        const [passage, answer, ...distractors] = line.split('|').map(expand);
        const options = [...distractors];
        const correct = (topicIndex + templateIndex + variant) % 4;
        options.splice(correct, 0, answer);
        return {
          id: `${id}-${templateIndex + 1}-${variant + 1}`,
          topic: id,
          section: 'rw',
          curriculum: 'en',
          prompt: 'Bo‘sh joyga mos javobni tanlang.',
          passage,
          options,
          correct,
          explanation: `«${answer}» to‘g‘ri. ${rule}`,
          difficulty: ['easy', 'medium', 'medium', 'hard'][templateIndex],
        };
      })
    );
    const worked = topicQuestions[0];
    const fill = answer => worked.passage.replace('___', () => answer);
    cefrTopics.push({
      id, title, subtitle, level, pattern, rule,
      curriculum: 'en',
      section: 'rw',
      group: group === 'v' ? 'verbs' : 'syntax',
      chapter: topicIndex + 1,
      page: null,
      legacy: false,
      points: [formulaKey],
      examples: [{target, meaning, reason: rule}],
      mistake: {
        wrong: fill(worked.options.find((_, index) => index !== worked.correct)),
        correct: fill(worked.options[worked.correct]),
        reason: worked.explanation,
      },
    });
    cefrQuestionsByTopic.set(id, topicQuestions);
    cefrQuestions.push(...topicQuestions);
  });
}
