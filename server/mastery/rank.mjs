export const ranks=['Asos','Marom','Ravon','Aniq','Teran','Ufq'];
export const divisions=['V','IV','III','II','I'];
export function advanceRank(division,points,correct,total,outcome,policy='ranked'){
 if(!Number.isInteger(division)||division<0||division>29||!Number.isInteger(points)||points<0||points>21||!Number.isInteger(correct)||!Number.isInteger(total)||total<=0||correct<0||correct>total||!['win','draw','loss'].includes(outcome))throw Error('Invalid ranked result');
 const delta=policy==='solo'?(correct*100>total*55?7:1):(correct*4<total*3?-7:outcome==='win'?3:outcome==='loss'?1:0);
 let next=Math.max(0,points+delta),level=division;
 while(next>=21&&level<29){next-=21;level++}
 if(level===29)next=Math.min(21,next);
 return {division:level,points:next,delta,promoted:level>division};
}
export function rankView(division,points){return {division,points,name:ranks[Math.floor(division/5)],roman:divisions[division%5],stars:Math.floor(points/7),small:points%7}}
