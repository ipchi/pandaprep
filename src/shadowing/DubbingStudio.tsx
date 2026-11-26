import {useEffect,useState} from 'react';
import {AudioLines,Download,Film,UploadCloud} from 'lucide-react';
import {getProfileId,getToken} from '../store';
import './DubbingStudio.css';

const phases:Record<string,string>={
 upload:'Fayllar yuklanmoqda',probing:'Media tekshirilmoqda',
 rendering:'Ovoz aralashtirilmoqda va MP4 render qilinmoqda',
 completed:'MP4 tayyor',failed:'Render to‘xtadi',
};
async function request(path='',init?:RequestInit){
 const response=await fetch('/api/dubbing'+path,{
  ...init,headers:{Authorization:'Bearer '+getToken()},cache:'no-store',
 });
 if(!response.ok){
  const body=await response.json().catch(()=>null);
  throw Error(body?.error||'Dublyaj serveriga ulanib bo‘lmadi.');
 }
 return response;
}

export default function DubbingStudio(){
 const storage='pandaprep-dub:'+getProfileId();
 const [id,setId]=useState(()=>localStorage.getItem(storage)||'');
 const [video,setVideo]=useState<File>();
 const [voice,setVoice]=useState<File>();
 const [preview,setPreview]=useState('');
 const [output,setOutput]=useState('');
 const [start,setStart]=useState(0);
 const [end,setEnd]=useState('');
 const [gain,setGain]=useState(.2);
 const [allowed,setAllowed]=useState(false);
 const [phase,setPhase]=useState('');
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 useEffect(()=>{
  if(!video){setPreview('');return}
  const url=URL.createObjectURL(video);
  setPreview(url);
  return()=>URL.revokeObjectURL(url);
 },[video]);
 useEffect(()=>()=>{if(output)URL.revokeObjectURL(output)},[output]);
 useEffect(()=>{
  if(!id||busy||phase==='completed'||phase==='failed')return;
  const controller=new AbortController();
  async function check(){
   try{
    const {phase:next,error:message}=await (await request('/'+id,{signal:controller.signal})).json();
    if(!controller.signal.aborted){setPhase(next);setError(message||'')}
   }catch(e){if(!controller.signal.aborted)setError((e as Error).message)}
  }
  void check();
  const timer=setInterval(()=>void check(),1800);
  return()=>{controller.abort();clearInterval(timer)};
 },[id,busy,phase]);
 function selectVideo(file?:File){
  if(!file)return;
  setVideo(file);setStart(0);setEnd('');setOutput('');
 }
 async function submit(){
  if(!video||!voice||!allowed)return;
  setError('');setId('');setPhase('upload');setOutput('');setBusy(true);
  try{
   const {id:job}=await (await request('',{method:'POST'})).json();
   await request('/'+job+'/video',{method:'PUT',body:video});
   await request('/'+job+'/voice',{method:'PUT',body:voice});
   const query=new URLSearchParams({start:String(start),end,gain:String(gain)});
   await request('/'+job+'/render?'+query,{method:'POST'});
   localStorage.setItem(storage,job);
   setId(job);setPhase('probing');
  }catch(e){setError((e as Error).message);setPhase('')}
  finally{setBusy(false)}
 }
 async function loadResult(download:boolean){
  setError('');
  try{
   const url=output||URL.createObjectURL(await (await request('/'+id+'/download')).blob());
   if(!output)setOutput(url);
   if(download){
    const anchor=document.createElement('a');
    anchor.href=url;anchor.download='pandaprep-uzbek.mp4';anchor.click();
   }
  }catch(e){setError((e as Error).message)}
 }
 const processing=busy||phase==='probing'||phase==='rendering';
 return <section className="pss-card dub-studio">
  <header><AudioLines size={26}/><div><h2>Dublyaj Studio</h2><p>Video oralig‘ini tanlang va tayyor o‘zbekcha ovozni original fon bilan aralashtiring.</p></div></header>
  <div className="dub-grid">
   <div>
    {preview&&<video key={preview} src={preview} controls preload="metadata" onLoadedMetadata={e=>setEnd(String(Math.floor(e.currentTarget.duration*1000)/1000))}/>}
    <label className="dub-drop" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!processing)selectVideo(e.dataTransfer.files[0])}}>
     <UploadCloud size={24}/><span>{video?.name||'Video tanlang yoki shu yerga tashlang'}</span>
     <input type="file" accept=".mp4,.mov,.webm,.mkv" disabled={processing} onChange={e=>selectVideo(e.target.files?.[0])}/>
    </label>
   </div>
   <form onSubmit={e=>{e.preventDefault();void submit()}}>
    <fieldset disabled={processing}>
     <label>O‘zbekcha ovoz (MP3 yoki WAV)<input required type="file" accept=".mp3,.wav" onChange={e=>setVoice(e.target.files?.[0])}/></label>
     <p>Ovoz fayli tanlangan video oralig‘ining boshidan qo‘yiladi. Original nutq va fon birgalikda pasaytiriladi.</p>
     <div className="dub-times">
      <label>Boshlanish (soniya)<input required type="number" min="0" step=".001" value={start} onChange={e=>setStart(Number(e.target.value))}/></label>
      <label>Tugash (soniya)<input required type="number" min=".001" step=".001" value={end} onChange={e=>setEnd(e.target.value)}/></label>
     </div>
     <label>Original audio balandligi · {Math.round(gain*100)}%<input type="range" min="0" max="1" step=".01" value={gain} onChange={e=>setGain(Number(e.target.value))}/></label>
     <label className="dub-permission"><input required type="checkbox" checked={allowed} onChange={e=>setAllowed(e.target.checked)}/> Ushbu video va audiodan foydalanishga ruxsatim bor.</label>
     <button type="submit" disabled={!video||!voice||!allowed||Number(end)<=start}><Film size={17}/> MP4 yaratish</button>
    </fieldset>
   </form>
  </div>
  {phase&&<p role="status">{phases[phase]||phase}</p>}
  {error&&<p role="alert">{error}</p>}
  {phase==='completed'&&<div className="dub-result">
   {output?<video src={output} controls/>:<button onClick={()=>void loadResult(false)}>Natijani ko‘rish</button>}
   <button onClick={()=>void loadResult(true)}><Download size={17}/> MP4 yuklab olish</button>
  </div>}
 </section>;
}
