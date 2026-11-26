import type {BookSelection} from './book.mjs';
export type BookQuizItem={number:number;prompt:string;options:string[];_bookAnswer?:number;explanation?:string};
export type BookQuestionResult={number:number;chosen:number;correct:number;isCorrect:boolean;explanation:string};
export function normalizeBookQuiz(book:BookSelection,value:unknown):BookQuizItem[];
export function publicBookQuiz(quiz:BookQuizItem[]):BookQuizItem[];
export function scoreBookQuiz(quiz:BookQuizItem[],choices:unknown):{choices:Record<string,number>;questionResults:BookQuestionResult[];correctCount:number;total:number;percent:number};
