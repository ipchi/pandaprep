import {useEffect,useState} from 'react';
import {Check,Palette} from 'lucide-react';
import {AnimalSkin,Modal} from './components';
import {animals} from './data';
import type {Animal} from './data';

export const chatThemes=[
  {id:'midnight',name:'Yulduzli tun',detail:'To‘q ko‘k · sokin nuqtalar'},
  {id:'aurora',name:'Shimol yog‘dusi',detail:'Zumrad · yorug‘ to‘lqinlar'},
  {id:'lavender',name:'Lavanda',detail:'Binafsha · yumshoq halqalar'},
  {id:'paper',name:'Daftar',detail:'Moviy · katakli sahifa'},
  {id:'sunset',name:'Quyosh botishi',detail:'Shaftoli · iliq ranglar'},
  {id:'garden',name:'Yashil bog‘',detail:'Yashil · yengil yaproqlar'},
] as const;
type Theme=typeof chatThemes[number]['id'];
type Choices=Record<string,Theme>;
function readChoices(key:string):Choices{
  try{
    const value:unknown=JSON.parse(localStorage.getItem(key)||'{}');
    if(!value||typeof value!=='object'||Array.isArray(value))return {};
    return Object.fromEntries(Object.entries(value).filter(([,theme])=>chatThemes.some(item=>item.id===theme)));
  }catch{return {}}
}

export function useChatAppearance(profileId:string,conversation:string){
  const key=`pandaprep:chat-appearance:v1:${profileId}`;
  const [stored,setStored]=useState(()=>({key,choices:readChoices(key)}));
  const [notice,setNotice]=useState('');
  useEffect(()=>{
    setStored({key,choices:readChoices(key)});setNotice('');
    const sync=(event:StorageEvent)=>{if(event.key===key||event.key===null)setStored({key,choices:readChoices(key)})};
    window.addEventListener('storage',sync);
    return()=>window.removeEventListener('storage',sync);
  },[key]);
  const choices=stored.key===key?stored.choices:readChoices(key);
  const theme=choices[conversation]||'midnight';
  function selectTheme(value:Theme){
    const next={...readChoices(key),...choices,[conversation]:value};
    setStored({key,choices:next});setNotice('');
    try{localStorage.setItem(key,JSON.stringify(next))}
    catch{setNotice('Fon qo‘llandi, lekin brauzer uni saqlashga ruxsat bermadi.')}
  }
  return {theme,selectTheme,notice};
}

export function ChatAppearancePicker({theme,onSelect,onClose,notice}:{theme:Theme;onSelect:(theme:Theme)=>void;onClose:()=>void;notice:string}){
  return <Modal title="Suhbat fonini tanlang" onClose={onClose} className="sg-dialog sg-appearance-dialog">
    <p className="sg-appearance-intro">O‘zingizga mos kayfiyat. Tanlov faqat siz uchun, shu qurilmadagi ushbu suhbatda saqlanadi.</p>
    <div className="sg-theme-options" role="group" aria-label="Suhbat fonlari">
      {chatThemes.map(item=><button key={item.id} className="sg-theme-option" aria-pressed={theme===item.id} onClick={()=>onSelect(item.id)}>
        <span className="sg-theme-preview sg-wallpaper" data-chat-theme={item.id} aria-hidden="true"><i/><i/><i/>{theme===item.id&&<span className="sg-theme-check"><Check size={16}/></span>}</span>
        <strong>{item.name}</strong><small>{item.detail}</small>
      </button>)}
    </div>
    <div className="sg-appearance-footer"><span role="status"><Palette size={16}/>{notice||`${chatThemes.find(item=>item.id===theme)?.name} foni tanlandi`}</span><button className="sg-primary" onClick={onClose}><Check size={16}/> Tayyor</button></div>
  </Modal>
}

export function authorTone(id:string){return Array.from(id).reduce((hash,char)=>(hash*31+char.charCodeAt(0))>>>0,0)%6}

export function MessageAuthor({name,id,animal,cosmetic,role,mine,at,edited}:{name:string;id:string;animal?:string;cosmetic?:string;role?:string;mine:boolean;at:number;edited?:boolean}){
  const avatar=animals.includes(animal as Animal)?animal as Animal:'panda';
  return <>
    <span className="sg-author-avatar" data-author-tone={authorTone(id)} aria-hidden="true"><AnimalSkin animal={avatar} cosmetic={cosmetic}/></span>
    <span className="sg-author-identity"><strong>{name}</strong><span>{mine&&<small className="sg-self-label">Siz</small>}{role==='owner'?<small>Guruh egasi</small>:role==='admin'?<small>Admin</small>:<small>Ishtirokchi</small>}</span></span>
    <time dateTime={new Date(at).toISOString()} title={new Date(at).toLocaleString('uz-UZ')}>{edited&&<span>Tahrirlangan · </span>}{new Date(at).toLocaleTimeString('uz-UZ',{hour:'2-digit',minute:'2-digit'})}</time>
  </>
}
