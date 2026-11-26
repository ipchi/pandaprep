// Isolated visual QA harness. Uses the real React app and API engine, never a deployed room.
import React from 'react';
import {createRoot} from 'react-dom/client';
import App from '../src/App';
import {getToken} from '../src/store';
import {makeApi,freshProfile} from '../server/core.mjs';
import content from '../src/content.json';
import animalAssets from '../src/animal-assets.json';
import '../src/styles.css';
import '../src/theme.css';

const data=new Map(),host=crypto.randomUUID(),me=getToken();let queue=Promise.resolve(),code='',viewAsHost=false;
const db={get:async(k:string)=>structuredClone(data.get(k)||null),change(k:string,fn:(value:any)=>any,initial:any=null){const op=queue.then(()=>{const value=fn(structuredClone(data.get(k)||initial));if(value)data.set(k,value);return structuredClone(value)});queue=op.catch(()=>{});return op}};
const handler=makeApi(db),hard=content.questions.filter(q=>q.difficulty==='hard').slice(0,3),skins=Object.keys(animalAssets.skins);
function seed(count=4,tied=false){
 code=String(100000+Math.floor(Math.random()*900000));const now=Date.now();
 const players=Array.from({length:count},(_,i)=>({id:crypto.randomUUID(),token:i===count-1?me:crypto.randomUUID(),name:count===4?['Laylo','Aziz','Jasur','Mohira, SAT sayohatchisi'][i]:i===count-1?'Mohira, SAT sayohatchisi':`SAT o‘quvchisi ${i+1}`,animal:skins[i],score:tied?0:count===4?[1500,1200,1000,750][i]:Math.max(0,2000-i*40),answers:[{chosen:hard[0].correct,correct:!tied,points:tied?0:count===4?[1500,1200,1000,750][i]:Math.max(0,2000-i*40),at:now-20000}]}));
 data.set('profile:'+me,{...freshProfile(),name:players[count-1].name,animal:players[count-1].animal,roomCode:code});
 data.set('room:'+code,{code,host,ids:hard.map(q=>q.id),players,revision:1,status:'question',round:1,seconds:15,deadline:now+120000,createdAt:now,reactions:[],auto:false,nextAt:null,topicTitle:'SAT natijalar tajribasi'});
 location.hash='room/'+code;
}
async function request(path:string,body?:object,token=host){return handler(new Request('https://pandaprep.test/api/'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})}))}
function closeRound(){const room=data.get('room:'+code),now=Date.now(),start=now-15000;room.deadline=now;const q=hard[room.round];room.players.forEach((p:any,i:number)=>{const elapsed=room.players.length===4?[12000,10000,4500,250][i]:i===room.players.length-1?250:10000;p.answers[room.round]={chosen:room.players.length===4&&i===0?(q.correct+1)%4:q.correct,at:start+elapsed}});room.revision++;}
const nativeFetch=window.fetch.bind(window);
window.fetch=((path:any,options:any={})=>{if(!String(path).startsWith('/api/'))return nativeFetch(path,options);const headers=new Headers(options.headers);headers.set('Authorization','Bearer '+(viewAsHost?host:me));return handler(new Request('https://pandaprep.test'+path,{...options,headers}))}) as typeof fetch;
seed();
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
const controls=document.getElementById('qa-controls')!;
const controlsToggle=document.createElement('button');controlsToggle.textContent='Hide test controls';controlsToggle.onclick=()=>{controls.hidden=true;showControls.hidden=false};
const showControls=document.createElement('button');showControls.textContent='QA';showControls.hidden=true;showControls.style.cssText='position:fixed;bottom:3px;left:3px;z-index:9999;font:9px system-ui;border:0;border-radius:12px;padding:3px 6px;color:#fff;background:#493165';showControls.onclick=()=>{controls.hidden=false;showControls.hidden=true};document.body.append(showControls);controls.append(controlsToggle);
for(const [label,action] of [
 ['Close round',()=>closeRound()],
 ['Next question',()=>request('rooms/'+code+'/next',{})],
 ['Finish game',()=>{const room=data.get('room:'+code);room.round=2;room.status='question';room.revision++;closeRound()}],
 ['Teacher view',()=>{viewAsHost=true}],
 ['Player view',()=>{viewAsHost=false}],
 ['Restart 4 players',()=>seed()],
 ['40 players',()=>seed(40)],
 ['One player',()=>seed(1,true)],
 ['Two tied players',async()=>{seed(2,true);const room=data.get('room:'+code);room.round=2;room.status='question';room.deadline=Date.now();room.players.forEach((p:any)=>{p.answers[2]={chosen:(hard[2].correct+1)%4,at:Date.now()-1000}});room.revision++}],
 ['Reload results',()=>location.reload()]
] as const){const button=document.createElement('button');button.textContent=label;button.onclick=()=>void action();controls.append(button)}
