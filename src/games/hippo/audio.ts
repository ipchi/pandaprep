import type {HippoSettings} from './types';
// Original synthesized effects: no external audio requests or copyrighted recordings.
export function makeHippoAudio(getSettings:()=>HippoSettings){
 let context:AudioContext|null=null,ambience:ReturnType<typeof setInterval>|undefined;
 function play(kind:string){
  if(localStorage.getItem('pandaprep-sound')==='off')return;
  const s=getSettings();if(!s.master||!s.effects)return;
  try{context??=new AudioContext();void context.resume();const notes=kind==='correct'?[523,659,880]:kind==='won'?[392,523,659,784,1046]:kind==='blaster'?[420,130]:kind==='jump'?[200,420]:kind==='hurt'||kind==='wrong'?[160,110]:kind==='freeze'?[880,1320,660]:kind==='lost'?[294,247,196]:[440,660];
   notes.forEach((frequency,i)=>{const o=context!.createOscillator(),g=context!.createGain(),at=context!.currentTime+i*.075;o.type=kind==='blaster'?'sawtooth':'sine';o.frequency.setValueAtTime(frequency,at);o.frequency.exponentialRampToValueAtTime(Math.max(30,frequency*.7),at+.15);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(s.master*s.effects*.065,at+.008);g.gain.exponentialRampToValueAtTime(.001,at+.18);o.connect(g);g.connect(context!.destination);o.start(at);o.stop(at+.2);});
  }catch{}
 }
 function start(){play('menu');if(ambience)return;ambience=setInterval(()=>{const s=getSettings();if(document.hidden||!context||localStorage.getItem('pandaprep-sound')==='off'||!s.music||!s.master)return;try{const o=context.createOscillator(),g=context.createGain(),at=context.currentTime;o.type='sine';o.frequency.value=[98,130.81,146.83][Math.floor(Math.random()*3)];g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(s.master*s.music*.025,at+.4);g.gain.exponentialRampToValueAtTime(.001,at+2);o.connect(g);g.connect(context.destination);o.start(at);o.stop(at+2.1);}catch{}},2400);}
 return {play,start,dispose(){clearInterval(ambience);void context?.close();context=null;}};
}
