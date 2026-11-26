import './RankName.css';
const styles:Record<string,{name:string;i:string;v:string}>={Asos:{name:'𝗔𝘀𝗼𝘀',i:'𝗜',v:'𝗩'},Marom:{name:'𝙈𝙖𝙧𝙤𝙢',i:'𝙄',v:'𝙑'},Ravon:{name:'𝑹𝒂𝒗𝒐𝒏',i:'𝑰',v:'𝑽'},Aniq:{name:'𝕬𝖓𝖎𝖖',i:'Ⅰ',v:'Ⅴ'},Teran:{name:'𝕿𝖊𝖗𝖆𝖓',i:'Ⅰ',v:'Ⅴ'},Ufq:{name:'𝖀𝕱𝕼',i:'Ⅰ',v:'Ⅴ'}};
export default function RankName({name,roman='',onlyDivision=false}:{name:string;roman?:string;onlyDivision?:boolean}){
 const style=styles[name],division=['Aniq','Teran','Ufq'].includes(name)?({I:'Ⅰ',II:'Ⅱ',III:'Ⅲ',IV:'Ⅳ',V:'Ⅴ'}[roman]||roman):style?Array.from(roman,c=>c==='I'?style.i:c==='V'?style.v:c).join(''):roman;
 return <span className={'styled-rank-name styled-rank-'+name.toLowerCase()} role="img" aria-label={onlyDivision?roman:`${name} ${roman}`.trim()}>{onlyDivision?division:<>{style?.name||name}{roman?' '+division:''}</>}</span>
}
