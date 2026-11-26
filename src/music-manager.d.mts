export const QUIZ_MASTER_SRC:string;
export type MusicState={enabled:boolean;volume:number;playing:boolean;status:'idle'|'ready'|'playing'|'silent'|'blocked'|'error'|'paused';silent:boolean;paused:boolean};
export class QuizMusicManager{
 constructor(env?:Record<string,unknown>);
 subscribe:(fn:()=>void)=>()=>void;
 getSnapshot:()=>MusicState;
 prepareGesture():void;
 claim(owner:string,options?:{silent?:boolean}):void;
 release(owner:string):void;
 setEnabled(enabled:boolean):void;
 setVolume(value:number):void;
 setPaused(paused:boolean):void;
 setHidden(hidden:boolean):void;
 duck(on:boolean):void;
 dispose():void;
}
