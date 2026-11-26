import RankName from './RankName';
import {useState} from 'react';
import type {ReactNode} from 'react';
import {Modal} from './components';
import './RankGallery.css';
import RankBadge,{rankArtwork} from './RankBadge';
const names=['Asos','Marom','Ravon','Aniq','Teran','Ufq'],divisions=['V','IV','III','II','I'];
export default function RankGallery({name,roman,trigger}:{name:string;roman:string;trigger?:ReactNode}){const [open,setOpen]=useState(false);return <><button type="button" className="rank-gallery-trigger" onClick={()=>setOpen(true)}>{trigger||'Barcha darajalarni ko‘rish'}</button>{open&&<Modal title="Barcha darajalar" className="rank-gallery-modal" onClose={()=>setOpen(false)}><p>Darajalar yo‘li</p><div className="rank-gallery">{names.map((rank,i)=><section className={'rank-gallery-row material-'+i} key={rank}><RankBadge name={rank} className="rank-gallery-art"/><div><strong><RankName name={rank}/></strong><span className="rank-material-name">{rankArtwork[i].material}</span><div className="rank-gallery-divisions">{divisions.map(d=><span key={d} className={name===rank&&roman===d?'is-current':''}><RankName name={rank} roman={d} onlyDivision/></span>)}</div></div>{name===rank&&<small>Joriy darajangiz</small>}</section>)}</div></Modal>}</>}
