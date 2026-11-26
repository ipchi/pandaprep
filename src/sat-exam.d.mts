import type {Question,Run} from './data';
export type SectionScore = {correct:number;total:number;score:number};
export type PracticeScore = {method:'practice-linear-v1';rw:SectionScore|null;math:SectionScore|null;total:number|null};
export function isSatExam(mode:unknown):boolean;
export function examModules(mode:unknown,count?:number):Run['modules'];
export function practiceScore(run:Run|null|undefined,questions:Question[]):PracticeScore|null;
