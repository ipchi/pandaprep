import {useEffect,useRef,useState} from 'react';
import {ChevronUp,ChevronRight,Settings,UserRound,LogIn} from 'lucide-react';
import {AnimalSkin} from './components';
import NameBadge from './NameBadge';
import {getToken,useStore} from './store';
export default function MobileAccountPanel({drawerOpen,onNavigate}:{drawerOpen:boolean;onNavigate:()=>void}){
 const {profile}=useStore(),[expanded,setExpanded]=useState(false),root=useRef<HTMLDivElement>(null);
 useEffect(()=>{setExpanded(false)},[drawerOpen]);
 return <div ref={root} className="mobile-profile-footer"><div id="mobile-account-options" className="mobile-account-options" hidden={!expanded}><a href="#profile" onClick={onNavigate}><UserRound size={18}/> Mening profilim<ChevronRight size={16}/></a><a href="#settings" onClick={onNavigate}><Settings size={18}/> Sozlamalar<ChevronRight size={16}/></a><a href={getToken().startsWith('pp_')?'#settings':'#login'} onClick={onNavigate}><LogIn size={18}/>{getToken().startsWith('pp_')?'Akkaunt boshqaruvi':'Akkauntga kirish'}<ChevronRight size={16}/></a></div><button className="mobile-account-trigger" aria-expanded={expanded} aria-controls="mobile-account-options" onClick={()=>setExpanded(!expanded)}><AnimalSkin animal={profile?.animal} image={profile?.profileImage} cosmetic={profile?.cosmetic}/><span><strong className="user-name-with-badge"><span className="user-name-text">{profile?.name||'O‘quvchi'}</span><NameBadge badge={profile?.nameBadge}/></strong><small>{Math.floor((profile?.xp||0)/200)+1}-daraja · PandaPrep</small></span><ChevronUp size={18} className={expanded?'expanded':''}/></button></div>
}
