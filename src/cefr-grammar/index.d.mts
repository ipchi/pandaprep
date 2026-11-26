import type {Question,Topic} from '../data';

export type CefrLevel = 'A1' | 'A2' | 'B1';
export type CefrTopic = Topic & {
  curriculum: 'en';
  level: CefrLevel;
  group: 'verbs' | 'syntax';
  section: 'rw';
  rule: string;
  pattern: string;
  points: string[];
  examples: {target: string; meaning: string; reason: string}[];
  mistake: {wrong: string; correct: string; reason: string};
  productionTask?: undefined;
};
export const cefrLevels: {id: CefrLevel; title: string}[];
export const formulaKey: string;
export const cefrTopics: CefrTopic[];
export const cefrQuestions: Question[];
export const cefrQuestionsByTopic: Map<string, Question[]>;
