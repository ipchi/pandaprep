import {useEffect,useRef,useState} from 'react';
import {ExternalLink,Pause,PictureInPicture2,Play,RotateCcw,X} from 'lucide-react';
import {navigate} from './store';
import {MODE_LABELS,useSavedPomodoro} from './PomodoroStudio';
import './PomodoroFloatingTimer.css';

type DocumentPiP= {requestWindow:(options:{width:number;height:number})=>Promise<Window>;window?:Window|null};
type VideoPiP=HTMLVideoElement&{requestPictureInPicture?:()=>Promise<unknown>};

const format=(seconds:number)=>`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;
const documentPiP=()=>((window as Window&{documentPictureInPicture?:DocumentPiP}).documentPictureInPicture);

export default function PomodoroFloatingTimer(){
 const timer=useSavedPomodoro(),{saved,remaining,startTimer,pauseTimer,resetTimer}=timer;
 const [internalOpen,setInternalOpen]=useState(false),pipWindow=useRef<Window|null>(null),canvas=useRef<HTMLCanvasElement|null>(null),video=useRef<VideoPiP|null>(null),animation=useRef(0);
 const controls=useRef({status:saved.timer.status,startTimer,pauseTimer,resetTimer});controls.current={status:saved.timer.status,startTimer,pauseTimer,resetTimer};
 const mode=saved.timer.mode,status=saved.timer.status,progress=1-remaining/Math.max(1,saved.timer.duration);
 const supportsDocument=typeof window!=='undefined'&&Boolean(documentPiP()?.requestWindow);
 const supportsVideo=typeof document!=='undefined'&&Boolean(document.pictureInPictureEnabled&&HTMLVideoElement.prototype.requestPictureInPicture);

 function returnToApp(){navigate('pomodoro');window.focus()}
 function markup(){return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>${PIP_CSS}</style></head><body><main><header><img src="/logo.png" alt=""><div><b>PANDA FOCUS</b><span id="mode"></span></div><button id="back" title="PandaPrep'ga qaytish">↗</button></header><strong id="time"></strong><div class="track"><i id="bar"></i></div><footer><button id="restart" title="Qayta boshlash">↻</button><button id="toggle"></button><span id="state"></span></footer></main></body></html>`}
 function wire(win:Window){
  win.document.getElementById('toggle')!.onclick=()=>controls.current.status==='running'?controls.current.pauseTimer():controls.current.startTimer();
  win.document.getElementById('restart')!.onclick=()=>controls.current.resetTimer();
  win.document.getElementById('back')!.onclick=returnToApp;
 }
 async function openDocumentPiP(){
  const api=documentPiP();if(!api)return false;
  try{if(pipWindow.current&&!pipWindow.current.closed){pipWindow.current.focus();return true}const win=await api.requestWindow({width:320,height:190});pipWindow.current=win;win.document.open();win.document.write(markup());win.document.close();wire(win);win.addEventListener('pagehide',()=>{pipWindow.current=null},{once:true});updateDocument(win);return true}catch{return false}
 }
 function updateDocument(win=pipWindow.current){if(!win||win.closed)return;const doc=win.document;const set=(id:string,value:string)=>{const el=doc.getElementById(id);if(el)el.textContent=value};set('time',format(remaining));set('mode',MODE_LABELS[mode].short);set('state',status==='running'?'Ishlayapti':status==='paused'?'Pauzada':'Tayyor');set('toggle',status==='running'?'Ⅱ':status==='paused'?'▶ Davom':'▶ Boshlash');const bar=doc.getElementById('bar');if(bar)bar.style.width=`${Math.max(0,Math.min(100,progress*100))}%`}
 async function openVideoPiP(){
  if(!supportsVideo)return false;
  try{const c=canvas.current||document.createElement('canvas');canvas.current=c;c.width=640;c.height=380;drawCanvas();const stream=(c as HTMLCanvasElement&{captureStream:(fps?:number)=>MediaStream}).captureStream(2);const v=video.current||document.createElement('video') as VideoPiP;video.current=v;v.muted=true;v.playsInline=true;v.srcObject=stream;await v.play();await v.requestPictureInPicture?.();return true}catch{return false}
 }
 function drawCanvas(){const c=canvas.current;if(!c)return;const ctx=c.getContext('2d');if(!ctx)return;const gradient=ctx.createLinearGradient(0,0,c.width,c.height);gradient.addColorStop(0,'#1747d1');gradient.addColorStop(1,'#7138f5');ctx.fillStyle=gradient;ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#fff';ctx.font='800 27px system-ui';ctx.fillText('🐼  PANDA FOCUS',34,55);ctx.globalAlpha=.78;ctx.font='600 22px system-ui';ctx.fillText(MODE_LABELS[mode].short,35,91);ctx.globalAlpha=1;ctx.font='900 112px system-ui';ctx.textAlign='center';ctx.fillText(format(remaining),320,230);ctx.fillStyle='#ffffff35';ctx.fillRect(35,280,570,16);ctx.fillStyle='#8ee7ff';ctx.fillRect(35,280,570*Math.max(0,Math.min(1,progress)),16);ctx.font='600 22px system-ui';ctx.fillStyle='#fff';ctx.fillText(status==='running'?'Ishlayapti':status==='paused'?'Pauzada':'Tayyor',320,340);ctx.textAlign='start'}
 async function open(){if(await openDocumentPiP())return;if(await openVideoPiP())return;setInternalOpen(true)}
 useEffect(()=>{const handler=()=>void open();window.addEventListener('pandaprep-pomodoro-pip',handler);return()=>window.removeEventListener('pandaprep-pomodoro-pip',handler)},[saved,remaining]);
 useEffect(()=>{updateDocument();drawCanvas()},[remaining,mode,status,progress]);
 useEffect(()=>()=>{cancelAnimationFrame(animation.current);if(video.current){video.current.pause();video.current.srcObject=null}try{pipWindow.current?.close()}catch{}},[]);
 const showFallback=internalOpen||(!supportsDocument&&!supportsVideo&&status!=='idle');
 if(!showFallback)return null;
 return <aside className="panda-floating-timer" aria-label="Panda Focus floating taymer"><button className="pft-close" onClick={()=>setInternalOpen(false)} aria-label="Floating taymerni yopish"><X size={15}/></button><div className="pft-brand"><img src="/logo.png" alt=""/><div><b>PANDA FOCUS</b><span>{MODE_LABELS[mode].short}</span></div><PictureInPicture2 size={18}/></div><strong>{format(remaining)}</strong><div className="pft-progress"><i style={{width:`${progress*100}%`}}/></div><div className="pft-actions"><button onClick={resetTimer} aria-label="Qayta boshlash"><RotateCcw size={17}/></button><button className="primary" onClick={status==='running'?pauseTimer:startTimer}>{status==='running'?<Pause size={17}/>:<Play size={17}/>} {status==='running'?'Pauza':status==='paused'?'Davom':'Boshlash'}</button><button onClick={returnToApp} aria-label="PandaPrep'ga qaytish"><ExternalLink size={17}/></button></div></aside>
}

const PIP_CSS=`*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden}body{font-family:Inter,system-ui;background:#1747d1;color:#fff}main{height:100%;padding:15px 18px;background:radial-gradient(circle at 85% 5%,#8c6cff88,transparent 40%),linear-gradient(135deg,#123da9,#6536e7);display:flex;flex-direction:column}header{display:flex;align-items:center;gap:9px}header img{width:30px;height:30px;object-fit:contain;border-radius:9px;background:#fff}header div{display:flex;flex-direction:column;flex:1}header b{font-size:12px;letter-spacing:1.5px}header span,#state{font-size:9px;opacity:.72}button{border:0;color:#fff;background:#ffffff1d;border-radius:10px;min-width:34px;height:30px;cursor:pointer;font-weight:800}#time{font-size:48px;text-align:center;letter-spacing:-2px;line-height:1;margin:16px 0 12px}.track{height:6px;background:#ffffff2c;border-radius:9px;overflow:hidden}.track i{display:block;height:100%;background:linear-gradient(90deg,#8ee7ff,#fff);border-radius:inherit;transition:width .4s linear}footer{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:13px}#toggle{min-width:92px;background:#fff;color:#3e42be}#state{margin-left:5px}`;
