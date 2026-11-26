import './RankBadge.css';
export const rankArtwork=[{name:'Asos',material:'Silver',image:'/ranks/asos.png'},{name:'Marom',material:'Emerald',image:'/ranks/marom.png'},{name:'Ravon',material:'Sapphire',image:'/ranks/ravon.png'},{name:'Aniq',material:'Amethyst',image:'/ranks/aniq.png'},{name:'Teran',material:'Royal Gold',image:'/ranks/teran.png'},{name:'Ufq',material:'Legendary',image:'/ranks/ufq.png'}];
export default function RankBadge({name,roman,className=''}:{name:string;roman?:string;className?:string}){
 const rank=rankArtwork.find(rank=>rank.name===name)||rankArtwork[0];
 return <span className={'rank-artwork '+className} role="img" aria-label={`${rank.name}${roman?' '+roman:''} · ${rank.material}`}><img src={rank.image} alt="" loading="lazy"/>{roman&&<b className="rank-artwork-division">{roman}</b>}</span>
}
