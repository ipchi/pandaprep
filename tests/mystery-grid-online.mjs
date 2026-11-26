import assert from 'node:assert/strict';
import {makeApi} from '../server/core.mjs';

const records=new Map(),db={get:async key=>structuredClone(records.get(key)||null),change:async(key,fn,initial=null)=>{const next=fn(structuredClone(records.get(key)||initial));records.set(key,structuredClone(next));return structuredClone(next)}};
const handler=makeApi(db),host=crypto.randomUUID(),player=crypto.randomUUID(),other=crypto.randomUUID();
async function call(token,path,body,status=200){const response=await handler(new Request('http://test/api/'+path,{method:body===undefined?'GET':'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})}));assert.equal(response.status,status,`${path}: ${await response.clone().text()}`);return response.json()}

const teams=[{id:'blue',name:'Blue Dragons',color:'#20a9ff',animal:'fox'},{id:'red',name:'Red Rockets',color:'#ff4f72',animal:'tiger'}];
const initial={phase:'question',turnTeamId:'blue',opened:0,paused:false,questionEndsAt:Date.now()+105000,tiles:Array.from({length:25},(_,index)=>({id:`${String.fromCharCode(65+index%5)}${Math.floor(index/5)+1}`,used:false})),question:{id:'ps1',type:'write',topic:'Past Simple',prompt:'Yesterday I ___ home.'},teams:teams.map(team=>({id:team.id,score:1000,correct:0,total:0}))};
const created=await call(host,'mystery-rooms/create',{teams,state:initial});
assert.match(created.code,/^\d{6}$/);assert.equal(created.host,true);
assert.equal((await call(player,`mystery-rooms/${created.code}`)).submissions.length,0);
await call(player,`mystery-rooms/${created.code}/join`,{name:'Ali',teamId:'blue'});
await call(other,`mystery-rooms/${created.code}/join`,{name:'Vali',teamId:'red'});
await call(other,`mystery-rooms/${created.code}/answer`,{questionId:'ps1',answer:'went'},409);
await call(player,`mystery-rooms/${created.code}/answer`,{questionId:'ps1',answer:'went'});
const hostView=await call(host,`mystery-rooms/${created.code}`);
assert.equal(hostView.submissions[0].answer,'went');assert.equal(hostView.players.length,2);
const playerView=await call(player,`mystery-rooms/${created.code}`);assert.equal(playerView.submissions.length,0);
await call(host,`mystery-rooms/${created.code}/sync`,{state:{...initial,phase:'pick',result:{correct:true,detail:'Javob to‘g‘ri'}}});
await call(player,`mystery-rooms/${created.code}/pick`,{tileId:'A1'});
assert.equal((await call(host,`mystery-rooms/${created.code}`)).tilePick.tileId,'A1');
await call(player,`mystery-rooms/${created.code}/answer`,{questionId:'ps1',answer:'again'},409);
await call(other,`mystery-rooms/${created.code}/sync`,{state:initial},403);
const vocabulary={...initial,question:{id:'v1',type:'vocabulary',topic:'Destination B1',prompt:'Tarjimalarni yozing',words:[1,2,3,4,5].map(index=>({id:'w'+index,uzbek:'so‘z '+index}))},result:null};
const solutions=['challenge','achieve','careful','journey','success'];
await call(host,`mystery-rooms/${created.code}/sync`,{state:vocabulary,solutions});
const beforeReveal=await call(player,`mystery-rooms/${created.code}`);assert.equal(beforeReveal.state.result,null);assert.equal(beforeReveal.state.question.solutions,undefined);
const revealed=await call(player,`mystery-rooms/${created.code}/reveal`,{index:0});assert.deepEqual(revealed.reveal,{index:0,answer:'challenge'});
const revealedHost=await call(host,`mystery-rooms/${created.code}`);assert.deepEqual(revealedHost.reveals,[{teamId:'blue',questionId:'v1',index:0}]);
await call(host,`mystery-rooms/${created.code}/sync`,{state:{...vocabulary,result:{correct:false,detail:'4/5 ta to‘g‘ri',wordResults:[false,true,true,true,true]}},solutions});
const reviewed=await call(player,`mystery-rooms/${created.code}`);assert.deepEqual(reviewed.state.result.solutions,solutions);assert.deepEqual(reviewed.state.result.wordResults,[false,true,true,true,true]);
console.log('Mystery Grid online relay tests passed');
