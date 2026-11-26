import grammar from './language-content.json';
import {cefrTopics} from './cefr-grammar/index.mjs';
import {questions,topics as satTopics} from './data';
import type {Topic} from './data';
import type {LearningLanguage} from './preferences';
export const courseNames={sat:'SAT',en:'Ingliz tili',ar:'Arab tili'};
export const grammarGroups={en:{verbs:'Zamonlar va fe’llar',syntax:'Gap tuzilishi va grammatika'},ar:{verbs:'Sarf · fe’l shakllari',syntax:'Nahv · gap tuzilishi'}};
export const grammarTopics=[...cefrTopics,...grammar.topics];
export function courseTopics(language:LearningLanguage):Topic[]{return language==='sat'?satTopics:grammarTopics.filter(t=>t.curriculum===language) as Topic[]}
export function courseQuestions(language:LearningLanguage){const ids=new Set(courseTopics(language).map(t=>t.id));return questions.filter(q=>ids.has(q.topic))}
