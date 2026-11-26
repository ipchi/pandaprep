import type {PracticeScore} from './sat-exam.mjs';
import type {BookSelection} from './book.mjs';
import type {BookQuizItem,BookQuestionResult} from './book-quiz.mjs';
import type {TutorLesson,LearningError} from './tutor-engine.mjs';
import content from './content.json';
import {bookQuizSeeds} from './book-quiz-seeds.mjs';
import bookContent from './book-exercises.json';
import languageContent from './language-content.json';
import {cefrQuestions,cefrTopics} from './cefr-grammar/index.mjs';
import legacyLanguageContent from './legacy-language-content.json';
import animalAssets from './animal-assets.json';
export type Section = 'math' | 'rw';
export type Topic = {id:string; section:Section; title:string; subtitle:string; chapter:number; page:number|null; legacy:boolean;curriculum?:'en'|'ar'};
export type Question = {id:string; topic:string; section:Section; prompt:string; passage:string; options:string[]; correct:number; explanation:string; difficulty:string;interaction?:{kind:'formula'|'repair'|'missing'|'graph';tokens?:string[];expected?:string;steps?:string[];step?:number;values?:number[];lines?:string[]};curriculum?:'en'|'ar';book?:{id:string;page:number;exercise:number;image:string;kind:'choice'|'number';solutionPage:number;contextImage?:string;writtenFromChoice?:boolean;unit?:string;originalImage?:string;accepted?:string[];range?:number[]}};
export const topics = content.topics as Topic[];
export const bookQuestions=bookContent.questions as Question[];
export const questions = [...bookQuestions,...content.questions,...languageContent.questions,...cefrQuestions,...legacyLanguageContent.questions] as Question[];
const bookMetadata=bookQuestions.map(q=>({id:q.id,topic:q.topic,section:q.section,difficulty:q.difficulty,prompt:'',passage:'',options:[],correct:-1,explanation:'',book:q.book?{id:q.book.id,page:q.book.page,exercise:q.book.exercise,kind:q.book.kind}:undefined}));
export function loadPrivateBookQuestions(items:Question[]){for(const item of items){const existing=bookQuestions.find(q=>q.id===item.id);if(existing)Object.assign(existing,item)}}
export function clearPrivateBookQuestions(){for(const key of Object.keys(bookQuizSeeds))delete (bookQuizSeeds as unknown as Record<string,unknown>)[key];for(const item of bookMetadata){const existing=bookQuestions.find(q=>q.id===item.id);if(existing){for(const key of Object.keys(existing))delete (existing as unknown as Record<string,unknown>)[key];Object.assign(existing,{...item,options:[],book:item.book?{...item.book}:undefined})}}}
export const allTopics = [...content.topics,...languageContent.topics,...cefrTopics,...legacyLanguageContent.topics] as Topic[];
export type Animal = keyof typeof animalAssets.skins;
export const animals = Object.keys(animalAssets.skins) as Animal[];
export const animalNames = Object.fromEntries(animals.map(animal=>[animal,animalAssets.skins[animal].name])) as Record<Animal,string>;
export const sectionName = (s:Section) => s === 'math' ? 'Math' : 'Reading & Writing';
export type Answer = {qid:string; chosen:number; correct:boolean; at:string};
export type Run = {id:string; mode:string; title:string; ids:string[]; answers:Answer[]; index:number; complete:boolean; startedAt:number; deadline:number|null; drafts:Record<string,number>; flags:string[]; stage:number; modules:{start:number;end:number;seconds:number;title:string}[]; breakUntil:number|null; earned:number; satScore?:PracticeScore|null; assignmentId?:string};
export type TeacherGrade = {score:number;maxScore:5;feedback:string;at:string;submissionId:string};
export type ManualGrade = {id:string;studentToken:string;subjectId:string;title:string;score:number;feedback:string;at:string};
export type AssignmentResult = {token:string;run:string;percent:number|null;at:string;kind?:'book';answers?:Record<string,string>;grade?:TeacherGrade;choices?:Record<string,number>;questionResults?:BookQuestionResult[];correctCount?:number;total?:number;previousWork?:{answers:Record<string,string>;run:string;at:string;grade?:TeacherGrade}};
export type Assignment = {subjectId?:string;courseTitle?:string;id:string; title:string; topics:string[]; count:number; due:string;kind?:'book';book?:BookSelection;quiz?:BookQuizItem[];results:AssignmentResult[]};
export type StudentGrade = {classCode:string;className:string;assignmentId:string;title:string;book?:BookSelection;grade:TeacherGrade;awaitingReview:boolean;teacherName?:string;subject?:{id:string;label:string;tone:string};courseTitle?:string;submittedAt?:string;scorePercentage?:number|null;kind?:'test'|'assignment'|'manual';answers?:Record<string,string>;questionResults?:BookQuestionResult[]};
export type Classroom = {code:string;name:string;image?:string|null;teacher:boolean;members:{name:string;animal:Animal;token:string;stats:Record<string,{correct:number;total:number}>}[];assignments:Assignment[];manualGrades?:ManualGrade[]};
export type Profile = {role?:'student'|'teacher';interactivePractice?:import('./practice-types').PracticeProgress;nameBadge?:string|null;nameBadgeOwned?:string[];nameBadgeSpent?:number;nameBadgePromoRedeemedAt?:number|null;preferences?:{learningLanguage?:'sat'|'en'|'ar';language:'uz'|'ru'|'en';theme:'light'|'dark'};name:string;animal:Animal;preferredAnimal?:Animal;profileImage?:string|null;xp:number;bestStreak:number;daily:string|null;attempts:Answer[];mistakes:string[];history:{id:string;title:string;percent:number;correct:number;total:number;at:string;earned:number;satScore?:PracticeScore}[];run:Run|null;classCodes:string[];ownedClasses:string[];roomCode:string|null;cosmetic:string;unlocked:string[];questionRotation?:Record<string,string[]>;lessons?:Record<string,TutorLesson>;learningErrors?:LearningError[];learningAchievements?:string[]};
export const percent = (correct:number,total:number) => total ? Math.round(correct / total * 100) : 0;
export function stats(profile:Profile, topic?:string) { const a=profile.attempts.filter(a=>!topic || questions.find(q=>q.id===a.qid)?.topic===topic);return {total:a.length,correct:a.filter(a=>a.correct).length,percent:percent(a.filter(a=>a.correct).length,a.length)}; }
