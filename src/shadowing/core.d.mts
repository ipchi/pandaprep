export type Annotation={id:string;cueId:string;start:number;end:number;ruleId:string;ipa:string;source:string;confidence:string;explanation:string;corrected:boolean};
export type Cue={source?:string;timing?:string;interim?:boolean;annotationMode?:'automatic'|'edited';id:string;text:string;originalText:string;start:number|null;end:number|null;annotations:Annotation[]};
export type VideoSource={provider:'youtube'|'vimeo'|'html5';id:string;url:string;start:number;thumbnail?:string;uploaded?:boolean;title?:string};
export type PlayerSnapshot={time:number;duration:number;playing:boolean;buffering:boolean;seeking:boolean;ended:boolean;rate:number;volume:number;rates:number[]|null;title:string};
export type PlayerAdapter={captureAudio?:()=>Promise<MediaStream>;snapshot:()=>Promise<PlayerSnapshot>;seek:(n:number)=>Promise<void>;play:()=>Promise<void>;pause:()=>Promise<void>;speed:(n:number)=>Promise<void>;volume:(n:number)=>Promise<void>;destroy:()=>void;fullscreen:()=>Promise<void>};
export type LoopState={status:string;completed:number;target:number|null;a:number;b:number;gap:number;error?:string};
export const SAMPLE_TEXT:string;
export const RULES:{id:string;name:string;short:string;color:string;ipa:string;example:string;description:string;exceptions:string}[];
export function analyzePronunciation(text:string,cueId?:string):{text:string;annotations:Annotation[];tokens:{word:string;key:string;start:number;end:number;ipa:string|null}[];notice:string};
export function validateAnnotations(text:string,annotations:unknown):Annotation[];
export function annotationSegments(text:string,annotations:Annotation[]):{start:number;end:number;text:string;annotations:Annotation[]}[];
export function parseTimestamp(value:string|number):number;
export function formatTimestamp(value:number):string;
export function parseTranscript(raw:string):Cue[];
export function activeCue(cues:Cue[],time:number,offset?:number):number;
export function parseVideoUrl(url:string):VideoSource;
export class ABLoopEngine{
 constructor(adapter:Pick<PlayerAdapter,'snapshot'|'seek'|'play'|'pause'>,options?:{onChange?:(s:LoopState)=>void;onRepetition?:(r:{completed:number;a:number;b:number})=>void;now?:()=>number;delay?:(ms:number)=>Promise<void>});
 state:LoopState;configure(config:{a:number;b:number;target?:number|null;gap?:number;reset?:boolean;duration?:number}):LoopState;start(reset?:boolean):Promise<void>;tick(snapshot?:PlayerSnapshot):Promise<void>;pause():Promise<void>;resume():Promise<void>;stop():Promise<void>;manualSeek():void;reset():LoopState;destroy():void;
}
export function compareWords(reference:string,spoken:string):{missing:string[];extra:string[];note:string};
