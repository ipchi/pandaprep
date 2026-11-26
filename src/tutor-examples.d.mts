import type {TutorSkill} from './tutor-engine.mjs';
export type ExampleKind='slope'|'rate'|'intercept'|'evaluate'|'table'|'reverse'|'transfer';
export type ExampleContext={skill:TutorSkill;conceptType?:string;stage?:string;questionId?:string;prompt?:string};
export type TutorExample={id:string;kind:ExampleKind;sceneId:string;title:string;story:string;steps:string[];focus:string;model:{m:number;b:number;x:number;unit:string};result:number;data?:{x:number;y:number}[]};
export const exampleKinds:ExampleKind[];
export function exampleKind(context:ExampleContext):ExampleKind;
export function createTutorExample(context:ExampleContext,ordinal?:number):TutorExample;
export class TutorExamplePicker{constructor(storage?:Storage|null);next(context:ExampleContext):TutorExample;}
