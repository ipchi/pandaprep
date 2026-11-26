import {useEffect,useRef,useState} from 'react';
import {Camera,Check,ImagePlus,LoaderCircle,Trash2} from 'lucide-react';
import {Modal} from './components';
import './StudyGroupPhoto.css';

async function preparePhoto(file:File):Promise<string>{
 if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('JPG, PNG yoki WebP rasm tanlang.');
 if(file.size>8*1024*1024)throw new Error('Rasm 8 MB dan oshmasin.');
 const source=await new Promise<string>((resolve,reject)=>{
  const reader=new FileReader();reader.onerror=()=>reject(new Error('Rasmni o‘qib bo‘lmadi.'));
  reader.onload=()=>resolve(String(reader.result));reader.readAsDataURL(file);
 });
 const image=await new Promise<HTMLImageElement>((resolve,reject)=>{
  const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('Bu rasm ochilmadi. Boshqa rasm tanlang.'));img.src=source;
 });
 if(!image.naturalWidth||!image.naturalHeight||image.naturalWidth*image.naturalHeight>40_000_000)throw new Error('Rasm o‘lchami juda katta yoki noto‘g‘ri.');
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;
 const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Brauzer rasmni tayyorlay olmadi.');
 ctx.fillStyle='#ffffff';ctx.fillRect(0,0,512,512);
 const edge=Math.min(image.naturalWidth,image.naturalHeight);
 ctx.drawImage(image,(image.naturalWidth-edge)/2,(image.naturalHeight-edge)/2,edge,edge,0,0,512,512);
 const result=canvas.toDataURL('image/jpeg',.84);
 if(!result.startsWith('data:image/jpeg;base64,')||result.length>350_000)throw new Error('Rasmni kichraytirib bo‘lmadi. Boshqa rasm tanlang.');
 return result;
}

export function GroupAvatar({photo,name,subject,className=''}:{photo?:string;name:string;subject?:string;className?:string}){
 const [broken,setBroken]=useState(false);
 useEffect(()=>setBroken(false),[photo]);
 return <span className={`sg-group-avatar ${className}`}>
  {photo&&!broken?<img src={photo} alt={`${name} guruh rasmi`} onError={()=>setBroken(true)}/>:<span aria-hidden="true">{subject==='sat-math'?'∑':subject==='reading-writing'?'Aa':'◇'}</span>}
 </span>;
}

export function GroupPhotoPicker({value,onChange,onBusyChange,disabled=false}:{value:string;onChange:(photo:string)=>void;onBusyChange?:(busy:boolean)=>void;disabled?:boolean}){
 const input=useRef<HTMLInputElement>(null),job=useRef(0);
 const [preparing,setPreparing]=useState(false),[error,setError]=useState('');
 useEffect(()=>()=>{job.current++},[]);
 async function choose(file?:File){
  if(!file)return;const current=++job.current;setPreparing(true);setError('');onBusyChange?.(true);
  try{const photo=await preparePhoto(file);if(current===job.current)onChange(photo)}
  catch(e){if(current===job.current)setError((e as Error).message)}
  finally{if(current===job.current){setPreparing(false);onBusyChange?.(false)}}
 }
 return <div className="sg-photo-picker" aria-busy={preparing}>
  <div className="sg-photo-preview">{value?<img src={value} alt="Tanlangan guruh rasmi"/>:<Camera size={34}/>}</div>
  <div className="sg-photo-picker-copy"><strong>Guruh rasmi <small>ixtiyoriy</small></strong><p>JPG, PNG yoki WebP · 8 MB gacha. Rasmning markaziy qismi olinadi.</p>
   <input ref={input} hidden type="file" accept="image/jpeg,image/png,image/webp" aria-label="Guruh rasmi fayli" disabled={disabled||preparing} onChange={event=>{const file=event.target.files?.[0];event.target.value='';void choose(file)}}/>
   <div className="sg-photo-actions"><button type="button" className="sg-photo-choose" disabled={disabled||preparing} onClick={()=>input.current?.click()}>{preparing?<LoaderCircle size={16} className="sg-photo-spinner"/>:<ImagePlus size={16}/>} {preparing?'Tayyorlanmoqda…':value?'Boshqa rasm tanlash':'Rasm tanlash'}</button>
   {value&&<button type="button" className="sg-photo-remove" disabled={disabled||preparing} onClick={()=>{setError('');onChange('')}}><Trash2 size={15}/> Rasmni olib tashlash</button>}</div>
  </div>{error&&<p className="sg-photo-error" role="alert">{error}</p>}
 </div>;
}

export function GroupPhotoDialog({photo,onSave,onClose}:{photo:string;onSave:(photo:string)=>Promise<void>;onClose:()=>void}){
 const [draft,setDraft]=useState(photo),[preparing,setPreparing]=useState(false),[saving,setSaving]=useState(false),[error,setError]=useState('');
 async function save(){setSaving(true);setError('');try{await onSave(draft);onClose()}catch(e){setError((e as Error).message);setSaving(false)}}
 return <Modal title="Guruh rasmi" onClose={()=>{if(!saving)onClose()}} className="sg-dialog sg-photo-dialog">
  <p>Saqlangan rasm guruhdagi barcha ishtirokchilarga ko‘rinadi.</p>
  <GroupPhotoPicker value={draft} onChange={setDraft} onBusyChange={setPreparing} disabled={saving}/>
  {error&&<p className="sg-photo-error" role="alert">{error}</p>}
  <div className="sg-photo-dialog-actions"><button type="button" className="sg-secondary" disabled={saving} onClick={onClose}>Bekor qilish</button><button type="button" className="sg-primary" disabled={preparing||saving||draft===photo} onClick={()=>void save()}>{saving?<LoaderCircle size={16} className="sg-photo-spinner"/>:<Check size={16}/>} {saving?'Saqlanmoqda…':'Rasmni saqlash'}</button></div>
 </Modal>;
}
