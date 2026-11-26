import {useEffect,useRef,useState} from 'react';
import {
  ArrowDown,ArrowLeft,ArrowUp,Check,Clock3,Copy,Crown,Eye,Gift,History,LoaderCircle,LockKeyhole,Maximize2,Pause,Play,
  Plus,RefreshCw,RotateCcw,Settings,Shield,Shuffle,SkipForward,Snowflake,
  Send,Smartphone,Sparkles,Swords,Tornado,Trophy,Undo2,Users,Wifi,WifiOff,X,Zap
} from 'lucide-react';
import destination from './destination-b1.json';
import {cefrLevels,cefrQuestionsByTopic,cefrTopics} from './cefr-grammar/index.mjs';
import type {CefrLevel} from './cefr-grammar/index.mjs';
import {grade9Questions,grade9QuestionsByTopic,grade9Subjects,grade9Topics} from './mystery-grid-grade9';
import {AnimalSkin} from './components';
import type {Animal} from './data';
import {api,navigate,useStore} from './store';
import {music,MusicControls,useQuizMusic} from './music';
import './MysteryGridBattle.css';
import './MysteryGridClassroom.css';
import './MysteryGridRemote.css';
import './MysteryGridRemotePolish.css';

type Source='grammar'|'grade9'|'destination'|'custom';
type Phase='setup'|'question'|'pick'|'event'|'target'|'complete';
type EventKind='tornado'|'redeem'|'capture'|'giving'|'shield'|'revenge'|'xray'|'swap'|'jackpot'|'second'|'freeze'|'empty';
type Team={id:string;name:string;color:string;animal:Animal;score:number;knowledge:number;correct:number;total:number;lost:number;shield:number;frozen:number};
type Tile={id:string;kind:EventKind;used:boolean};
type GrammarQuestion={id:string;topic:string;prompt:string;answers:string[];level:'easy'|'medium'|'hard';options?:string[]};
type Question={id:string;type:'write'|'choice'|'vocabulary';topic:string;prompt:string;answers:string[][];options?:string[];words?:{id:string;uzbek:string;english:string}[]};
type Log={id:string;title:string;detail:string;tone:'good'|'bad'|'neutral'};
type Game={phase:Phase;unlocked:boolean;teams:Team[];turn:number;tiles:Tile[];question:Question|null;questionEndsAt:number;usedQuestions:string[];selected:number|null;event:EventKind|null;opened:number;paused:boolean;extra:boolean;message:string;result:null|{correct:boolean;detail:string;wordResults?:boolean[]};source:Source;topics:string[];unit:number;level:'mixed'|'easy'|'medium'|'hard';custom:string;logs:Log[];winners:string[];tornadoPercent:number|null;tornadoApplied:boolean};
type RankingState={before:string[];next:Game|null;complete:boolean};
type DestinationEntry={id:string;unit:number;english:string;uzbek:string};
type DestinationUnit={id:number;title:string};
type RemoteQuestion={id:string;type:Question['type'];topic:string;prompt:string;options?:string[];words?:{id:string;uzbek:string;length:number}[]};
type RemoteResult=null|{correct:boolean;detail:string;wordResults?:boolean[];solutions?:string[]};
type RemoteState={phase:Exclude<Phase,'setup'>;paused:boolean;opened:number;turnTeamId:string|null;question:RemoteQuestion|null;questionEndsAt:number;tiles:{id:string;used:boolean}[];result:RemoteResult;message:string;teams:{id:string;score:number;correct:number;total:number}[];winners:string[];showRanking:boolean;rankingBefore:string[]};
type RemotePlayer={id:string;name:string;teamId:string;joinedAt:number;seenAt:number};
type RemoteSubmission={id:string;playerId:string;name:string;teamId:string;questionId:string;answer:string;wordAnswers:string[];at:number};
type RemoteRoom={code:string;host:boolean;revision:number;teams:{id:string;name:string;color:string;animal:Animal}[];players:RemotePlayer[];state:RemoteState|null;submissions:RemoteSubmission[];reveals?:{teamId:string;questionId:string;index:number}[];tilePick?:{playerId:string;teamId:string;tileId:string;at:number}|null;me?:RemotePlayer|null};

const COLORS=['#20a9ff','#ff4f72','#ffc337','#8a62ff','#27d49a','#ff8737'];
const TEAM_ANIMALS:Animal[]=['fox','frog','panda','koala','tiger','penguin'];
const TORNADO_VALUES=[10,20,30,40,50,60,70,80,90,100];
const CORRECT_REWARD=500;
const QUESTION_TIME=105_000;
const DEFAULT_EVENTS:Record<EventKind,number>={tornado:3,redeem:2,capture:2,giving:2,shield:2,revenge:2,xray:2,swap:3,jackpot:2,second:2,freeze:2,empty:1};
const META:Record<EventKind,{name:string;label:string;description:string;icon:string;tone:string}>={
  tornado:{name:'Tornado',label:'TORNADO',description:'G‘ildirak jamoa ballining 10–100% qismini olib ketadi.',icon:'🌪',tone:'storm'},
  redeem:{name:'Redeeming Points',label:'BALLNI QAYTARISH',description:'Oldin yo‘qotilgan ballar jamoaga qaytadi.',icon:'💎',tone:'cyan'},
  capture:{name:'Enemy Capture',label:'RAQIBDAN 25%',description:'Tanlangan raqib ballining 25% ini oling.',icon:'⚔',tone:'red'},
  giving:{name:'Giving 10%',label:'10% BERISH',description:'O‘z ballaringizning 10% ini raqibga bering.',icon:'🎁',tone:'pink'},
  shield:{name:'Shield',label:'QALQON',description:'Keyingi Tornado zarbasini to‘liq qaytaradi.',icon:'🛡',tone:'cyan'},
  revenge:{name:'Revenge',label:'QASOS 20%',description:'Tanlangan raqib ballining 20% ini oling.',icon:'🗡',tone:'red'},
  xray:{name:'X-Ray',label:'X-RAY',description:'Yopiq ikki katak ichini yashirin ko‘ring.',icon:'◉',tone:'purple'},
  swap:{name:'Swap',label:'ALMASHTIRISH',description:'Ballaringizni tanlangan raqib bilan almashtiring.',icon:'⇄',tone:'purple'},
  jackpot:{name:'Jackpot',label:'JACKPOT ×2',description:'Jamoaning hozirgi ballari ikki baravar bo‘ladi.',icon:'◆',tone:'gold'},
  second:{name:'Second Chance',label:'YANA BIR IMKON',description:'Yangi savolga javob berib qo‘shimcha katak oching.',icon:'↻',tone:'green'},
  freeze:{name:'Freeze',label:'MUZLATISH',description:'Tanlangan raqib keyingi navbatda katak ocha olmaydi.',icon:'❄',tone:'cyan'},
  empty:{name:'Empty',label:'BO‘SH',description:'Bu katakda hech narsa yo‘q.',icon:'◇',tone:'neutral'}
};
const GRAMMAR:GrammarQuestion[]=[
  {id:'ps1',topic:'Past Simple',prompt:'Yesterday, I ___ (go) to school.',answers:['went'],level:'easy'},
  {id:'ps2',topic:'Past Simple',prompt:'She ___ (not see) the message last night.',answers:["didn't see",'did not see'],level:'medium'},
  {id:'ps3',topic:'Past Simple',prompt:'___ you ___ (finish) your homework yesterday?',answers:['did you finish'],level:'medium'},
  {id:'ps4',topic:'Past Simple',prompt:'We ___ (buy) a new dictionary last week.',answers:['bought'],level:'easy'},
  {id:'ps5',topic:'Past Simple',prompt:'Choose the correct form: They ___ late for class.',answers:['were'],level:'easy',options:['was','were','are','be']},
  {id:'pp1',topic:'Present Perfect',prompt:'I ___ never ___ (visit) London.',answers:['have never visited'],level:'medium'},
  {id:'pp2',topic:'Present Perfect',prompt:'She ___ just ___ (finish) the project.',answers:['has just finished'],level:'medium'},
  {id:'pp3',topic:'Present Perfect',prompt:'Choose the correct word: Have you ___ eaten sushi?',answers:['ever'],level:'easy',options:['ever','yet','since','for']},
  {id:'pp4',topic:'Present Perfect',prompt:'They ___ (live) here since 2020.',answers:['have lived'],level:'medium'},
  {id:'pc1',topic:'Past Continuous',prompt:'At 8 p.m., I ___ (read) a book.',answers:['was reading'],level:'easy'},
  {id:'pc2',topic:'Past Continuous',prompt:'While we ___ (walk), it started to rain.',answers:['were walking'],level:'medium'},
  {id:'pc3',topic:'Past Continuous',prompt:'He ___ (not sleep) when I called.',answers:["wasn't sleeping",'was not sleeping'],level:'medium'},
  {id:'pr1',topic:'Present Simple',prompt:'My brother ___ (study) English every day.',answers:['studies'],level:'easy'},
  {id:'pr2',topic:'Present Simple',prompt:'Water ___ (boil) at 100°C.',answers:['boils'],level:'easy'},
  {id:'pr3',topic:'Present Simple',prompt:'___ she ___ (play) tennis on Fridays?',answers:['does she play'],level:'medium'},
  {id:'f1',topic:'Future Forms',prompt:'Look at those clouds! It ___ rain.',answers:["is going to",'is going to rain'],level:'easy'},
  {id:'f2',topic:'Future Forms',prompt:'I think people ___ live on Mars one day.',answers:['will'],level:'easy'},
  {id:'m1',topic:'Modal Verbs',prompt:'You ___ wear a seat belt. It is the law.',answers:['must','have to'],level:'easy'},
  {id:'m2',topic:'Modal Verbs',prompt:'___ I borrow your pen, please?',answers:['can','could','may'],level:'easy'},
  {id:'c1',topic:'Conditionals',prompt:'If it rains, we ___ (stay) at home.',answers:['will stay'],level:'medium'},
  {id:'c2',topic:'Conditionals',prompt:'If I ___ (be) you, I would apologize.',answers:['were'],level:'hard'},
  {id:'c3',topic:'Conditionals',prompt:'If she had studied, she ___ the exam.',answers:['would have passed'],level:'hard'}
];
const columns=['A','B','C','D','E'];
const grammarByTopic=new Map(cefrTopics.map(topic=>[topic.id,(cefrQuestionsByTopic.get(topic.id)||[]).map(question=>({
  id:question.id,
  topic:`${topic.level} · ${topic.title}`,
  prompt:question.passage,
  answers:[question.options[question.correct]],
  level:question.difficulty as GrammarQuestion['level'],
  options:question.options,
}))]));
const normalize=(value:string)=>value.toLowerCase().trim().replace(/[’‘]/g,"'").replace(/\s+/g,' ').replace(/[.!?]+$/,'');
const shuffle=<T,>(items:T[])=>{const copy=[...items];for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]]}return copy};
const id=()=>Math.random().toString(36).slice(2,9);
const safe=(value:number)=>Math.max(0,Math.round(value));
const ranked=(teams:Team[])=>[...teams].sort((a,b)=>b.score-a.score||b.knowledge-a.knowledge||a.name.localeCompare(b.name));
const eventList=(counts:Record<EventKind,number>)=>(Object.keys(counts) as EventKind[]).flatMap(kind=>Array.from({length:counts[kind]},()=>kind));
const parseCustom=(text:string):GrammarQuestion[]=>text.split('\n').map((line,index)=>{const [prompt,raw='']=line.split('|');const answers=raw.split(',').map(item=>item.trim()).filter(Boolean);return prompt?.trim()&&answers.length?{id:`custom-${index}-${prompt.trim()}`,topic:'Ustoz savoli',prompt:prompt.trim(),answers,level:'medium' as const}:null}).filter(Boolean) as GrammarQuestion[];
const blank=():Game=>({phase:'setup',unlocked:false,teams:[],turn:0,tiles:[],question:null,questionEndsAt:0,usedQuestions:[],selected:null,event:null,opened:0,paused:false,extra:false,message:'',result:null,source:'grammar',topics:[],unit:3,level:'mixed',custom:'',logs:[],winners:[],tornadoPercent:null,tornadoApplied:false});
const savedTornadoPercent=(game:Game)=>(game.tornadoPercent??Number(game.message.match(/\((\d+)%\)/)?.[1]||0))||null;
const tornadoWasApplied=(game:Game)=>game.tornadoApplied??/(yo‘qotdi|himoyalandi)/.test(game.message);
const invitationUrl=(code:string)=>{const url=new URL(window.location.href);url.search='';url.hash=`mystery-grid/${code}`;return url.href};
const remoteGameState=(game:Game,ranking:RankingState|null=null):RemoteState=>({
  phase:game.phase==='setup'?'question':game.phase,
  paused:game.paused,opened:game.opened,turnTeamId:game.teams[game.turn]?.id||null,
  question:game.question?{id:game.question.id,type:game.question.type,topic:game.question.topic,prompt:game.question.prompt,options:game.question.options,words:game.question.words?.map(({id,uzbek},index)=>({id,uzbek,length:game.question!.answers[index]?.[0]?.length||40}))}:null,
  questionEndsAt:game.questionEndsAt||0,tiles:game.tiles.map(({id,used})=>({id,used})),result:game.result?{...game.result,...(game.question?.type==='vocabulary'?{solutions:game.question.answers.map(item=>item[0])}:{})}:null,message:game.message,teams:game.teams.map(({id,score,correct,total})=>({id,score,correct,total})),winners:game.winners,showRanking:!!ranking,rankingBefore:ranking?.before||[]
});
const remoteSolutions=(game:Game)=>game.question?.type==='vocabulary'?game.question.answers.map(item=>item[0]):null;

function createQuestion(game:Game):Question{
  if(game.source==='destination'){
    const pool=(destination.entries as DestinationEntry[]).filter(item=>item.unit===game.unit);
    const fresh=pool.filter(item=>!game.usedQuestions.includes(item.id));
    const words=shuffle(fresh.length>=5?fresh:pool).slice(0,5);
    return {id:`v-${words.map(item=>item.id).join('-')}`,type:'vocabulary',topic:`Destination B1 · Unit ${game.unit}`,prompt:'Har bir flashcard ichiga inglizcha tarjimani yozing',answers:words.map(item=>item.english.split(/[,;/]/).map(normalize)),words};
  }
  const selected=game.source==='custom'
    ?parseCustom(game.custom)
    :game.source==='grade9'
      ?game.topics.flatMap(topic=>grade9QuestionsByTopic.get(topic)||[])
      :game.topics.flatMap(topic=>grammarByTopic.get(topic)||GRAMMAR.filter(item=>item.topic===topic));
  const matching=game.level==='mixed'||game.source==='custom'?selected:selected.filter(item=>item.level===game.level);
  const pool=matching.length?matching:selected.length?selected:GRAMMAR;
  const fresh=pool.filter(item=>!game.usedQuestions.includes(item.id));
  const item=fresh.length?shuffle(fresh)[0]:pool.reduce((oldest,candidate)=>
    game.usedQuestions.lastIndexOf(candidate.id)<game.usedQuestions.lastIndexOf(oldest.id)?candidate:oldest
  );
  return {id:item.id,type:item.options?'choice':'write',topic:item.topic,prompt:item.prompt,answers:[item.answers.map(normalize)],options:item.options};
}
function Icon({kind,size=28}:{kind:EventKind;size?:number}){
  let glyph=<Sparkles size={size}/>;
  if(kind==='tornado')glyph=<Tornado size={size}/>;else if(kind==='shield')glyph=<Shield size={size}/>;else if(kind==='xray')glyph=<Eye size={size}/>;else if(kind==='freeze')glyph=<Snowflake size={size}/>;else if(kind==='capture'||kind==='revenge')glyph=<Swords size={size}/>;else if(kind==='swap')glyph=<Shuffle size={size}/>;else if(kind==='jackpot')glyph=<Trophy size={size}/>;else if(kind==='second')glyph=<RefreshCw size={size}/>;else if(kind==='giving'||kind==='redeem')glyph=<Gift size={size}/>;
  return <span className={`mgb-event-glyph kind-${kind}`} style={{'--icon-size':`${size}px`} as React.CSSProperties}>{glyph}<i/></span>;
}
function InventoryIcon({kind}:{kind:EventKind}){
  if(kind==='tornado')return <Tornado/>;
  if(kind==='shield')return <Shield/>;
  if(kind==='xray')return <Eye/>;
  if(kind==='freeze')return <Snowflake/>;
  if(kind==='capture'||kind==='revenge')return <Swords/>;
  if(kind==='swap')return <Shuffle/>;
  if(kind==='jackpot')return <Trophy/>;
  if(kind==='second')return <RefreshCw/>;
  if(kind==='giving'||kind==='redeem')return <Gift/>;
  return <Sparkles/>;
}
function EventInventory({tiles}:{tiles:Tile[]}){
  const items=(Object.keys(META) as EventKind[]).filter(kind=>kind!=='empty').map(kind=>({kind,remaining:tiles.filter(tile=>tile.kind===kind&&!tile.used).length})).filter(item=>item.remaining>0);
  const remaining=tiles.filter(tile=>!tile.used).length;
  return <aside className="mgb-event-inventory"><header><div><Sparkles/><span><small>SIRLI KATAKLAR</small><strong>Qolgan hodisalar</strong></span></div><b>{remaining}<small>/25</small></b></header><div className="mgb-inventory-progress"><i style={{width:`${remaining/25*100}%`}}/></div><div className="mgb-inventory-columns"><span>HODISA</span><b>QOLDI</b></div><div className="mgb-inventory-list">{items.map(({kind,remaining:left})=><article className={kind==='tornado'?'featured':''} key={kind}><i className={`kind-${kind}`}><InventoryIcon kind={kind}/></i><strong>{META[kind].name}</strong><b>{left}<small>ta</small></b></article>)}</div><footer><LockKeyhole/> Qaysi katakdaligi sir</footer></aside>;
}

export default function MysteryGridBattle({code}:{code?:string}){return code?<MysteryGridRemote code={code}/>:<MysteryGridHost/>}

function MysteryGridHost(){
  const {toast}=useStore();
  const [game,setGame]=useState<Game>(()=>{try{const saved=localStorage.getItem('pandaprep:mystery-grid:v3');if(!saved)return blank();const value=JSON.parse(saved) as Game;return {...value,questionEndsAt:value.questionEndsAt||(value.phase==='question'&&!value.result?Date.now()+QUESTION_TIME:0),teams:(value.teams||[]).map((team,index)=>({...team,animal:team.animal||TEAM_ANIMALS[index%TEAM_ANIMALS.length]}))}}catch{return blank()}});
  const [names,setNames]=useState(['Blue Dragons','Red Rockets','Golden Stars']);
  const [teamAnimals,setTeamAnimals]=useState<Animal[]>(['fox','tiger','panda']);
  const [startScore,setStartScore]=useState(1000);
  const [source,setSource]=useState<Source>('grade9');
  const [topics,setTopics]=useState<string[]>([]);
  const [unit,setUnit]=useState(3);
  const [level,setLevel]=useState<Game['level']>('mixed');
  const [custom,setCustom]=useState(()=>localStorage.getItem('pandaprep:mystery-custom')||'');
  const [counts,setCounts]=useState<Record<EventKind,number>>(DEFAULT_EVENTS);
  const [answer,setAnswer]=useState('');
  const [wordAnswers,setWordAnswers]=useState(['','','','','']);
  const [flippedWords,setFlippedWords]=useState<number[]>([]);
  const [modal,setModal]=useState(()=>Boolean(game.event&&(game.phase==='event'||game.phase==='target')));
  const [teacher,setTeacher]=useState(false);
  const [target,setTarget]=useState<EventKind|null>(()=>game.phase==='target'?game.event:null);
  const [xray,setXray]=useState<number[]>([]);
  const [privateView,setPrivateView]=useState(false);
  const [tornadoResult,setTornadoResult]=useState<number|null>(()=>game.event==='tornado'?savedTornadoPercent(game):null);
  const [spinning,setSpinning]=useState(false);
  const [confetti,setConfetti]=useState(false);
  const [ranking,setRanking]=useState<RankingState|null>(null);
  const [roomCode,setRoomCode]=useState(()=>{const saved=localStorage.getItem('pandaprep:mystery-room-code')||'';return /^\d{6}$/.test(saved)?saved:''});
  const [remoteRoom,setRemoteRoom]=useState<RemoteRoom|null>(null);
  const [onlineBusy,setOnlineBusy]=useState(false);
  const [onlineError,setOnlineError]=useState('');
  const snapshots=useRef<Game[]>([]);
  const rankBefore=useRef<string[]>(ranked(game.teams).map(team=>team.id));
  const timer=useRef<number|undefined>(undefined);
  const effectTimers=useRef<number[]>([]);
  const adoptedSubmission=useRef('');
  const adoptedTilePick=useRef(0);
  const current=game.teams[game.turn];
  const totalEvents=Object.values(counts).reduce((sum,value)=>sum+value,0);
  useQuizMusic(game.phase!=='setup'&&game.phase!=='complete'?`mystery-grid:${roomCode}`:null,{paused:game.paused});
  useEffect(()=>{localStorage.setItem('pandaprep:mystery-grid:v3',JSON.stringify(game))},[game]);
  useEffect(()=>{setAnswer('');setWordAnswers(['','','','','']);setFlippedWords([])},[game.question?.id]);
  useEffect(()=>{if(game.phase==='event'&&game.event==='tornado'){const percent=savedTornadoPercent(game);if(percent&&!tornadoWasApplied(game)){setTornadoResult(percent);setSpinning(false);setGame(value=>{if(tornadoWasApplied(value))return value;const active=value.teams[value.turn];let loss=0;const teams=value.teams.map((team,index)=>index!==value.turn?team:team.shield>0?{...team,shield:team.shield-1}:{...team,score:team.score-(loss=safe(team.score*percent/100)),lost:team.lost+loss});return {...value,teams,tornadoApplied:true,message:active.shield>0?`${active.name} Shield bilan himoyalandi!`:`${active.name} ${loss} ball yo‘qotdi (${percent}%).`}})}}},[]);
  useEffect(()=>()=>{window.clearTimeout(timer.current);effectTimers.current.forEach(value=>window.clearTimeout(value))},[]);
  useEffect(()=>{if(game.phase==='complete'){setConfetti(true);const t=window.setTimeout(()=>setConfetti(false),7000);return()=>window.clearTimeout(t)}},[game.phase]);
  useEffect(()=>{if(game.phase==='question'&&!game.result&&!ranking)rankBefore.current=ranked(game.teams).map(team=>team.id)},[game.phase,game.question?.id,ranking]);
  useEffect(()=>{
    if(!roomCode||game.phase==='setup')return;
    const sync=window.setTimeout(()=>void api<RemoteRoom>(`mystery-rooms/${roomCode}/sync`,{state:remoteGameState(game,ranking),solutions:remoteSolutions(game)}).then(room=>{setRemoteRoom(room);setOnlineError('')}).catch(error=>setOnlineError((error as Error).message)),120);
    return()=>window.clearTimeout(sync);
  },[roomCode,game,ranking]);
  useEffect(()=>{
    if(!roomCode||game.phase==='setup')return;
    let active=true,timer=0;
    const poll=()=>void api<RemoteRoom>(`mystery-rooms/${roomCode}`).then(room=>{if(active){setRemoteRoom(room);setOnlineError('')}}).catch(error=>{if(active)setOnlineError((error as Error).message)}).finally(()=>{if(active)timer=window.setTimeout(poll,650)});
    poll();return()=>{active=false;window.clearTimeout(timer)};
  },[roomCode,game.phase==='setup']);
  useEffect(()=>{
    const latest=[...(remoteRoom?.submissions||[])].filter(item=>item.questionId===game.question?.id&&item.teamId===current?.id).sort((a,b)=>b.at-a.at)[0];
    if(!latest||latest.id===adoptedSubmission.current||game.result)return;
    adoptedSubmission.current=latest.id;
    if(game.question?.type==='vocabulary')setWordAnswers([...latest.wordAnswers,'','','','',''].slice(0,5));else setAnswer(latest.answer);
  },[remoteRoom?.submissions,game.question?.id,current?.id,game.result]);
  useEffect(()=>{
    const pick=remoteRoom?.tilePick;
    if(!pick||pick.at===adoptedTilePick.current||pick.teamId!==current?.id||game.phase!=='pick')return;
    const index=game.tiles.findIndex(tile=>tile.id===pick.tileId);
    adoptedTilePick.current=pick.at;
    if(index>=0&&!game.tiles[index].used)reveal(index);
  },[remoteRoom?.tilePick,game.phase,current?.id,game.tiles]);
  useEffect(()=>{
    if(game.phase!=='question'||game.result||game.paused||!game.questionEndsAt)return;
    const timeout=window.setTimeout(()=>check(false,true),Math.max(0,game.questionEndsAt-Date.now()));
    return()=>window.clearTimeout(timeout);
  },[game.phase,game.question?.id,game.questionEndsAt,game.result,game.paused]);

  const remember=()=>{snapshots.current.push(structuredClone(game));if(snapshots.current.length>30)snapshots.current.shift()};
  const later=(action:()=>void,delay:number)=>{const value=window.setTimeout(()=>{effectTimers.current=effectTimers.current.filter(item=>item!==value);action()},delay);effectTimers.current.push(value)};
  const clearEffects=()=>{effectTimers.current.forEach(value=>window.clearTimeout(value));effectTimers.current=[]};
  const log=(base:Game,title:string,detail:string,tone:Log['tone']='neutral'):Game=>({...base,logs:[{id:id(),title,detail,tone},...base.logs].slice(0,12)});
  const withQuestion=(base:Game,advance:boolean):Game=>{
    const turn=advance?(base.turn+1)%base.teams.length:base.turn;
    const draft={...base,turn,phase:'question' as Phase,unlocked:false,question:null,questionEndsAt:Date.now()+QUESTION_TIME,selected:null,event:null,result:null,message:'',extra:false,tornadoPercent:null,tornadoApplied:false};
    const question=createQuestion(draft);
    return {...draft,question,usedQuestions:[...draft.usedQuestions,...(question.words?.map(word=>word.id)||[question.id])].slice(-200)};
  };
  async function start(){
    if(totalEvents!==25||names.length<2)return;
    music.prepareGesture();
    const teams=names.map((name,index):Team=>({id:id(),name:name.trim(),color:COLORS[index],animal:teamAnimals[index]||TEAM_ANIMALS[index%TEAM_ANIMALS.length],score:safe(startScore),knowledge:0,correct:0,total:0,lost:0,shield:0,frozen:0}));
    const events=shuffle(eventList(counts));
    const base:Game={...blank(),phase:'question',teams,tiles:events.map((kind,index)=>({id:`${columns[index%5]}${Math.floor(index/5)+1}`,kind,used:false})),source,topics,unit,level,custom};
    base.question=createQuestion(base);base.questionEndsAt=Date.now()+QUESTION_TIME;base.usedQuestions=base.question.words?.map(word=>word.id)||[base.question.id];
    setOnlineBusy(true);setOnlineError('');
    try{
      const room=await api<RemoteRoom>('mystery-rooms/create',{teams:teams.map(({id,name,color,animal})=>({id,name,color,animal})),state:remoteGameState(base),solutions:remoteSolutions(base)});
      snapshots.current=[];adoptedSubmission.current='';setRoomCode(room.code);setRemoteRoom(room);setGame(base);
      localStorage.setItem('pandaprep:mystery-room-code',room.code);localStorage.setItem('pandaprep:mystery-custom',custom);
    }catch(error){const message=(error as Error).message;setOnlineError(message);toast(message)}finally{setOnlineBusy(false)}
  }
  function check(override=false,timedOut=false){
    if(!game.question||game.phase!=='question'||game.paused)return;
    let correct=override,detail='',wordResults:boolean[]|undefined;
    if(game.question.type==='vocabulary'){
      if(!override&&!timedOut&&wordAnswers.some(value=>!value.trim()))return;
      const remoteFlips=(remoteRoom?.reveals||[]).filter(item=>item.questionId===game.question?.id&&item.teamId===current.id).map(item=>item.index);
      const revealed=new Set([...flippedWords,...remoteFlips]);
      wordResults=wordAnswers.map((value,index)=>!revealed.has(index)&&game.question!.answers[index].includes(normalize(value)));
      const count=wordResults.filter(Boolean).length;
      correct=!timedOut&&(override||count>=4);detail=`${timedOut?'Vaqt tugadi · ':''}${count}/5 ta to‘g‘ri`;
    }else{correct=!timedOut&&(override||game.question.answers[0].includes(normalize(answer)));detail=correct?'Javob to‘g‘ri':`${timedOut?'Vaqt tugadi · ':''}To‘g‘ri javob: ${game.question.answers[0][0]}`}
    remember();window.clearTimeout(timer.current);
    const correcting=override&&game.result?.correct===false;
    const teams=game.teams.map((team,index)=>index===game.turn?{...team,total:team.total+(correcting?0:1),correct:team.correct+(correct?1:0),knowledge:team.knowledge+(correct?CORRECT_REWARD:0),score:team.score+(correct?CORRECT_REWARD:0)}:team);
    if(correct){
      if(current.frozen>0){
        const thawed=teams.map((team,index)=>index===game.turn?{...team,frozen:team.frozen-1}:team);
        const scored=log({...game,teams:thawed,result:{correct:true,detail:`${detail} · +${CORRECT_REWARD} ball`,wordResults}},'Freeze ishladi',`${current.name} to‘g‘ri javob berdi, ammo katak ocholmadi.`);
        setGame(scored);timer.current=window.setTimeout(()=>setRanking({before:rankBefore.current,next:withQuestion(scored,true),complete:false}),game.question.type==='vocabulary'?3200:1100);
      }else{
        const scored={...game,teams,result:{correct:true,detail:`${detail} · +${CORRECT_REWARD} ball`,wordResults},message:`+${CORRECT_REWARD} ball! Kataklar ochildi. Faqat bittasini tanlang.`};
        if(game.question.type==='vocabulary'){setGame(scored);timer.current=window.setTimeout(()=>setGame({...scored,phase:'pick',unlocked:true}),3200)}
        else setGame({...scored,phase:'pick',unlocked:true});
      }
    }else{
      const scored={...game,teams,unlocked:false,result:{correct:false,detail,wordResults},message:'Kataklar qulfligicha qoldi. Reyting tayyorlanmoqda…'};
      setGame(scored);
      timer.current=window.setTimeout(()=>setRanking({before:rankBefore.current,next:withQuestion(scored,true),complete:false}),game.question.type==='vocabulary'?3800:1800);
    }
  }
  function reveal(index:number){
    if(game.phase!=='pick'||!game.unlocked||game.tiles[index].used||game.paused)return;
    remember();const kind=game.tiles[index].kind;
    const base={...game,phase:'event' as Phase,unlocked:false,tiles:game.tiles.map((tile,i)=>i===index?{...tile,used:true}:tile),selected:index,event:kind,opened:game.opened+1,result:null,message:META[kind].description,tornadoPercent:null,tornadoApplied:false};
    setGame(base);setModal(true);setTarget(null);setXray([]);setPrivateView(false);setTornadoResult(null);setSpinning(false);
    if(kind==='tornado')applyEvent(base,kind);else later(()=>applyEvent(base,kind),400);
  }
  function applyEvent(base:Game,kind:EventKind){
    if(['capture','giving','revenge','swap','freeze'].includes(kind)){setTarget(kind);setGame({...base,phase:'target',message:'Raqib jamoani tanlang.'});return}
    if(kind==='xray'){setTarget(kind);setGame({...base,phase:'target',message:'Ko‘rish uchun ikki yopiq katakni tanlang.'});return}
    if(kind==='tornado'){
      setTornadoResult(null);setSpinning(false);setGame({...base,tornadoPercent:null,tornadoApplied:false,message:'Markazdagi AYLANTIRISH tugmasini bosing.'});return;
    }
    let teams=base.teams,detail=META[kind].description;
    if(kind==='redeem')teams=teams.map((team,index)=>index===base.turn?{...team,score:team.score+team.lost,lost:0}:team);
    if(kind==='shield')teams=teams.map((team,index)=>index===base.turn?{...team,shield:team.shield+1}:team);
    if(kind==='jackpot')teams=teams.map((team,index)=>index===base.turn?{...team,score:team.score*2}:team);
    if(kind==='second'){
      const next={...base,teams,phase:'question' as Phase,questionEndsAt:Date.now()+QUESTION_TIME,event:null,extra:true,message:'Qo‘shimcha savol tayyor!'};next.question=createQuestion(next);next.usedQuestions=[...next.usedQuestions,next.question.id];setGame(log(next,'Second Chance',`${current.name} qo‘shimcha savol oldi.`,'good'));setModal(false);return;
    }
    setGame(log({...base,teams,message:detail},META[kind].name,`${current.name}: ${detail}`,kind==='empty'?'neutral':'good'));
  }
  function spinTornado(){
    if(game.event!=='tornado'||spinning||tornadoResult!==null)return;
    const percent=TORNADO_VALUES[Math.floor(Math.random()*TORNADO_VALUES.length)];
    setTornadoResult(percent);setSpinning(true);setGame(value=>({...value,tornadoPercent:percent,tornadoApplied:false,message:'Baraban aylanmoqda…'}));
    later(()=>setGame(value=>{
        if(value.tornadoApplied)return value;
        const active=value.teams[value.turn];let loss=0;
        const teams=value.teams.map((team,index)=>index!==value.turn?team:team.shield>0?{...team,shield:team.shield-1}:{...team,score:team.score-(loss=safe(team.score*percent/100)),lost:team.lost+loss});
        const detail=active.shield>0?`${active.name} Shield bilan himoyalandi!`:`${active.name} ${loss} ball yo‘qotdi (${percent}%).`;
        return log({...value,teams,message:detail,tornadoApplied:true},'Tornado',detail,active.shield>0?'good':'bad');
      }),3000);later(()=>setSpinning(false),3150);
  }
  function chooseTarget(index:number){
    if(!target||target==='xray'||index===game.turn)return;remember();
    const a=game.teams[game.turn],b=game.teams[index];let teams=[...game.teams],amount=0,detail='';
    if(target==='capture'||target==='revenge'){amount=safe(b.score*(target==='capture'?.25:.2));teams=teams.map((team,i)=>i===game.turn?{...team,score:team.score+amount}:i===index?{...team,score:team.score-amount,lost:team.lost+amount}:team);detail=`${a.name} ${b.name}dan ${amount} ball oldi.`}
    if(target==='giving'){amount=safe(a.score*.1);teams=teams.map((team,i)=>i===game.turn?{...team,score:team.score-amount,lost:team.lost+amount}:i===index?{...team,score:team.score+amount}:team);detail=`${a.name} ${b.name}ga ${amount} ball berdi.`}
    if(target==='swap'){teams=teams.map((team,i)=>i===game.turn?{...team,score:b.score}:i===index?{...team,score:a.score}:team);detail=`${a.name} va ${b.name} ballarini almashtirdi.`}
    if(target==='freeze'){teams=teams.map((team,i)=>i===index?{...team,frozen:team.frozen+1}:team);detail=`${b.name} keyingi navbatga muzlatildi.`}
    setGame(log({...game,teams,phase:'event',message:detail},META[target].name,detail,target==='giving'?'bad':'good'));setTarget(null);
  }
  function finishOrNext(){clearEffects();setModal(false);setTarget(null);setPrivateView(false);setXray([]);const base=game.event==='xray'?log(game,'X-Ray',`${current.name} ikkita katakni yashirin ko‘rdi.`,'good'):game;setGame(base);setRanking({before:rankBefore.current,next:base.opened===25?null:withQuestion(base,true),complete:base.opened===25})}
  function finish(value=game){clearEffects();const high=Math.max(...value.teams.map(team=>team.score));setModal(false);setTeacher(false);setGame({...value,phase:'complete',question:null,winners:value.teams.filter(team=>team.score===high).map(team=>team.id)})}
  function skip(){remember();clearEffects();setModal(false);setGame(withQuestion(log(game,'Navbat o‘tkazildi',`${current.name} navbati ustoz tomonidan o‘tkazildi.`),true))}
  function undo(){const value=snapshots.current.pop();if(value){window.clearTimeout(timer.current);clearEffects();setGame(value);setModal(value.phase==='event'||value.phase==='target');setTarget(value.phase==='target'?value.event:null)}}
  function togglePause(){
    if(game.paused)music.prepareGesture();
    setGame({...game,paused:!game.paused});
  }
  function reset(){if(!window.confirm('Joriy o‘yinni yopib, yangi o‘yin sozlamalariga qaytasizmi?'))return;clearEffects();localStorage.removeItem('pandaprep:mystery-grid:v2');localStorage.removeItem('pandaprep:mystery-grid:v3');localStorage.removeItem('pandaprep:mystery-room-code');snapshots.current=[];setModal(false);setTeacher(false);setRoomCode('');setRemoteRoom(null);setGame(blank())}
  if(game.phase==='setup')return <Setup names={names} setNames={setNames} animals={teamAnimals} setAnimals={setTeamAnimals} startScore={startScore} setStartScore={setStartScore} source={source} setSource={setSource} topics={topics} setTopics={setTopics} unit={unit} setUnit={setUnit} level={level} setLevel={setLevel} custom={custom} setCustom={setCustom} counts={counts} setCounts={setCounts} total={totalEvents} busy={onlineBusy} error={onlineError} onStart={start}/>;
  if(game.phase==='complete')return <Victory game={game} confetti={confetti} onReset={reset}/>;
  const leader=Math.max(...game.teams.map(team=>team.score));
  return <main className={`mgb-classroom ${game.paused?'paused':''}`}>
    <div className="mgb-classroom-topline">
      <button onClick={()=>navigate('live')}><ArrowLeft/> Mavzular</button>
      <div><Sparkles/><b>Mystery Grid Battle</b><span>Bitta doska · hamma birga</span></div>
      <div className="mgb-classroom-tools"><button className="mgb-room-code" title="Telefon havolasini nusxalash" onClick={()=>void navigator.clipboard?.writeText(invitationUrl(roomCode)).then(()=>toast('Telefon havolasi nusxalandi.'))}><Wifi/><span>{roomCode}</span><small>{remoteRoom?.players.length||0} ulandi</small><Copy/></button><span>{game.opened}/25 katak</span><button onClick={()=>setTeacher(true)} aria-label="Ustoz boshqaruvi"><Settings/></button><button onClick={()=>document.documentElement.requestFullscreen?.()} aria-label="Butun ekran"><Maximize2/></button></div>
    </div>
    <section className="mgb-connect-banner"><div><Smartphone/><span><small>TELEFONDAN ULANISH</small><strong>{roomCode.slice(0,3)} {roomCode.slice(3)}</strong></span></div><div className="mgb-connect-link"><small>Taklif havolasi</small><b>{invitationUrl(roomCode)}</b></div><span className="mgb-connected-count"><Wifi/>{remoteRoom?.players.length||0} o‘yinchi ulandi</span><button onClick={()=>void navigator.clipboard?.writeText(invitationUrl(roomCode)).then(()=>toast('Telefon havolasi nusxalandi.'))}><Copy/>LINKNI NUSXALASH</button></section>
    <section className="mgb-classroom-scores">{game.teams.map((team,index)=><article key={team.id} className={index===game.turn?'on-turn':''}>
      <AnimalSkin animal={team.animal||TEAM_ANIMALS[index%TEAM_ANIMALS.length]}/>
      <div><strong>{team.name}{team.score===leader&&<Crown/>}</strong><span>{index===game.turn?'SIZNING NAVBATINGIZ':`${team.correct} savol ishlangan`}</span></div>
      <b><AnimatedScore value={team.score}/><small>ball</small></b>
      <em>{team.shield>0&&<Shield/>}{team.frozen>0&&<Snowflake/>}</em>
    </article>)}</section>
    <div className="mgb-classroom-stage">{game.phase==='question'?<section className="mgb-classroom-question">
      <div className="mgb-classroom-reward"><span>TO‘G‘RI JAVOB UCHUN</span><b>{CORRECT_REWARD} ball</b></div>
      <div className="mgb-classroom-question-card"><div className="mgb-classroom-question-heading"><span>INGLIZ TILI · {current.name.toUpperCase()}</span><LockKeyhole/> Javobdan oldin kataklar yopiq{!game.result&&<QuestionTimer endsAt={game.questionEndsAt}/>}</div><QuestionPanel game={game} answer={answer} setAnswer={setAnswer} wordAnswers={wordAnswers} setWordAnswers={setWordAnswers} onFlip={index=>setFlippedWords(value=>value.includes(index)?value:[...value,index])} onCheck={()=>check()} onOverride={()=>check(true)}/><RemoteAnswerInbox submissions={(remoteRoom?.submissions||[]).filter(item=>item.questionId===game.question?.id&&item.teamId===current.id)} question={game.question} onUse={submission=>{adoptedSubmission.current=submission.id;if(game.question?.type==='vocabulary')setWordAnswers([...submission.wordAnswers,'','','','',''].slice(0,5));else setAnswer(submission.answer)}}/></div>
    </section>:<section className="mgb-classroom-board">
      <div className="mgb-classroom-instruction"><h1>{current.name}, {game.unlocked?'katak tanlang!':'hodisani yakunlang'}</h1><p>{game.unlocked?'Savolga to‘g‘ri javob berdingiz. Faqat bitta katakni oching.':game.message}</p></div>
      <div className="mgb-classroom-grid-shell"><div className="mgb-classroom-cols">{columns.map(column=><b key={column}>{column}</b>)}</div><div className="mgb-classroom-grid-row"><div className="mgb-classroom-rows">{[1,2,3,4,5].map(row=><b key={row}>{row}</b>)}</div><div className="mgb-classroom-grid">{game.tiles.map((tile,index)=><button key={tile.id} disabled={(!game.unlocked&&target!=='xray')||tile.used||game.paused} className={`tile-color-${index%5} ${tile.used?'used':''} ${game.unlocked&&!tile.used?'available':''} ${xray.includes(index)?'xray':''}`} onClick={()=>target==='xray'?setXray(value=>value.includes(index)?value.filter(i=>i!==index):value.length<2?[...value,index]:value):reveal(index)}>{tile.used?<Check/>:<><span>{tile.id}</span><strong>?</strong></>}</button>)}</div></div></div>
      <div className="mgb-classroom-progress"><span><LockKeyhole/> Javobsiz katak ochilmaydi</span><div><i style={{width:`${game.opened/25*100}%`}}/></div><b>{25-game.opened} ta qoldi</b></div>
    </section>}<EventInventory tiles={game.tiles}/></div>
    <div className="mgb-classroom-controls"><button onClick={skip}><SkipForward/>Navbat</button><button onClick={togglePause}>{game.paused?<Play/>:<Pause/>}{game.paused?'Davom':'Pauza'}</button><button onClick={undo} disabled={!snapshots.current.length}><Undo2/>Qaytarish</button><button onClick={()=>setTeacher(true)}><Settings/>Ustoz</button></div>
    {modal&&game.event&&<EventModal game={game} target={target} xray={xray} onXray={index=>setXray(value=>value.includes(index)?value.filter(i=>i!==index):value.length<2?[...value,index]:value)} privateView={privateView} setPrivateView={setPrivateView} tornadoResult={tornadoResult} spinning={spinning} onSpin={spinTornado} onTarget={chooseTarget} onNext={finishOrNext}/>} 
    {ranking&&<RankingScreen game={game} before={ranking.before} onContinue={()=>{const state=ranking;setRanking(null);if(state.complete)finish(game);else if(state.next)setGame(state.next)}}/>}
    {teacher&&<Teacher game={game} onClose={()=>setTeacher(false)} onSkip={skip} onUndo={undo} onPause={togglePause} onFinish={()=>finish()} onReset={reset}/>}
    {onlineError&&<div className="mgb-online-error"><WifiOff/>{onlineError}</div>}{game.paused&&<div className="mgb-pause"><Pause/><h2>O‘yin pauzada</h2><p>Ustoz davom ettirganda arena yana ochiladi.</p><button onClick={togglePause}><Play/>Davom ettirish</button></div>}
  </main>;
}

function RemoteAnswerInbox({submissions,question,onUse}:{submissions:RemoteSubmission[];question:Question|null;onUse:(submission:RemoteSubmission)=>void}){
  if(!question)return null;
  const ordered=[...submissions].sort((a,b)=>b.at-a.at);
  return <aside className="mgb-answer-inbox"><header><span><Smartphone/>Telefon javoblari</span><b>{ordered.length}</b></header>{ordered.length?<div>{ordered.map(submission=><button type="button" key={submission.id} onClick={()=>onUse(submission)}><span><strong>{submission.name}</strong><small>{new Date(submission.at).toLocaleTimeString('uz-UZ',{hour:'2-digit',minute:'2-digit'})}</small></span><em>{question.type==='vocabulary'?submission.wordAnswers.join(' · '):submission.answer}</em><span>ISHLA</span></button>)}</div>:<p><Wifi/> Faol jamoa javobni telefonidan yozadi. Kelgan javob avtomatik joylanadi.</p>}</aside>;
}

function MysteryGridRemote({code}:{code:string}){
  const {profile,toast}=useStore();
  const [room,setRoom]=useState<RemoteRoom|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [name,setName]=useState(profile?.name==='O‘quvchi'?'':profile?.name||''),[teamId,setTeamId]=useState('');
  const [answer,setAnswer]=useState(''),[wordAnswers,setWordAnswers]=useState(['','','','','']),[sentQuestion,setSentQuestion]=useState('');
  const [revealedWords,setRevealedWords]=useState<Record<number,string>>({});
  const wordInputs=useRef<Array<HTMLInputElement|null>>([]);
  const questionId=room?.state?.question?.id||'';
  useEffect(()=>{setAnswer('');setWordAnswers(['','','','','']);setSentQuestion('');setRevealedWords({})},[questionId]);
  useEffect(()=>{
    let active=true,timer=0;
    const poll=()=>void api<RemoteRoom>(`mystery-rooms/${code}`).then(value=>{if(active){setRoom(value);setError('');setTeamId(current=>current||value.me?.teamId||value.teams[0]?.id||'')}}).catch(reason=>{if(active)setError((reason as Error).message)}).finally(()=>{if(active)timer=window.setTimeout(poll,650)});
    poll();return()=>{active=false;window.clearTimeout(timer)};
  },[code]);
  async function join(){if(!name.trim()||!teamId)return;setBusy(true);try{setRoom(await api<RemoteRoom>(`mystery-rooms/${code}/join`,{name:name.trim(),teamId}));setError('')}catch(reason){setError((reason as Error).message)}finally{setBusy(false)}}
  async function submit(){const question=room?.state?.question;if(!question)return;const missing=question.type==='vocabulary'?wordAnswers.filter(value=>!value.trim()).length:answer.trim()?0:1;if(missing){setError(question.type==='vocabulary'?`${missing} ta flashcard javobi hali yozilmadi.`:'Avval javobingizni yozing.');return}setBusy(true);try{const next=await api<RemoteRoom>(`mystery-rooms/${code}/answer`,{questionId:question.id,answer,wordAnswers});setRoom(next);setSentQuestion(question.id);setError('');toast('Javob katta ekranga yuborildi.')}catch(reason){setError((reason as Error).message)}finally{setBusy(false)}}
  async function revealWord(index:number){try{const next=await api<RemoteRoom&{reveal?:{index:number;answer:string}}>(`mystery-rooms/${code}/reveal`,{index});setRoom(next);if(next.reveal)setRevealedWords(value=>({...value,[next.reveal!.index]:next.reveal!.answer}))}catch(reason){setError((reason as Error).message)}}
  async function pickTile(tileId:string){setBusy(true);try{const next=await api<RemoteRoom>(`mystery-rooms/${code}/pick`,{tileId});setRoom(next);setError('');toast(`${tileId} katak katta ekranga yuborildi.`)}catch(reason){setError((reason as Error).message)}finally{setBusy(false)}}
  if(error&&!room)return <main className="mgb-remote"><section className="mgb-remote-error"><WifiOff/><h1>Xonaga ulanib bo‘lmadi</h1><p>{error}</p><button onClick={()=>navigate('live')}>Do‘stlar bilan sahifasiga qaytish</button></section></main>;
  if(!room)return <main className="mgb-remote"><section className="mgb-remote-loading"><LoaderCircle/><p>#{code} xonaga ulanmoqda…</p></section></main>;
  const me=room.me,team=room.teams.find(item=>item.id===me?.teamId),state=room.state,active=!!me&&state?.turnTeamId===me.teamId;
  const scoreById=new Map((state?.teams||[]).map(item=>[item.id,item]));
  if(!me)return <main className="mgb-remote"><header><img src="/logo.png" alt=""/><span><b>Mystery Grid</b><small>TELEFON CONTROLLER</small></span><strong>#{code}</strong></header><section className="mgb-remote-join"><Smartphone/><span>JAMOAGA QO‘SHILISH</span><h1>Telefoningizni arenaga ulang</h1><p>Ismingizni kiriting va katta ekrandagi jamoangizni tanlang.</p><label>Ismingiz<input autoFocus value={name} maxLength={40} onChange={event=>setName(event.target.value)} placeholder="Masalan: Ali"/></label><div className="mgb-remote-teams">{room.teams.map(item=><button type="button" key={item.id} className={teamId===item.id?'selected':''} style={{'--team':item.color} as React.CSSProperties} onClick={()=>setTeamId(item.id)}><AnimalSkin animal={item.animal}/><span><strong>{item.name}</strong><small>{room.players.filter(player=>player.teamId===item.id).length} o‘yinchi</small></span>{teamId===item.id&&<Check/>}</button>)}</div><button className="mgb-remote-primary" disabled={busy||name.trim().length<2||!teamId} onClick={()=>void join()}>{busy?<LoaderCircle className="mgb-spin"/>:<Wifi/>}ULANISH</button>{error&&<small className="mgb-remote-alert"><WifiOff/>{error}</small>}</section></main>;
  if(!state)return <main className="mgb-remote"><RemoteHeader code={code} team={team}/><section className="mgb-remote-wait"><LoaderCircle/><h1>O‘yin tayyorlanmoqda</h1><p>Boshlovchi katta ekranda arenani ochishini kuting.</p></section></main>;
  if(state.phase==='complete')return <main className="mgb-remote"><RemoteHeader code={code} team={team}/><section className="mgb-remote-finish"><Trophy/><span>O‘YIN YAKUNLANDI</span><h1>{state.winners.includes(me.teamId)?'Siz g‘olibsiz! 🎉':'Ajoyib o‘yin!'}</h1><div>{[...room.teams].sort((a,b)=>(scoreById.get(b.id)?.score||0)-(scoreById.get(a.id)?.score||0)).map((item,index)=><article key={item.id} className={item.id===me.teamId?'mine':''}><b>{index+1}</b><AnimalSkin animal={item.animal}/><strong>{item.name}</strong><em>{scoreById.get(item.id)?.score||0}</em></article>)}</div></section></main>;
  if(state.paused)return <main className="mgb-remote"><RemoteHeader code={code} team={team}/><section className="mgb-remote-wait"><Pause/><h1>O‘yin pauzada</h1><p>Ustoz davom ettirganda telefon paneli ochiladi.</p></section></main>;
  if(state.showRanking)return <main className="mgb-remote"><RemoteHeader code={code} team={team}/><RemoteRanking room={room} state={state} myTeamId={me.teamId}/></main>;
  const question=state.question,submitted=sentQuestion===question?.id;
  const orderedTeams=[...room.teams].sort((a,b)=>(scoreById.get(b.id)?.score||0)-(scoreById.get(a.id)?.score||0));
  return <main className="mgb-remote"><RemoteHeader code={code} team={team}/><div className="mgb-remote-score-strip">{room.teams.map(item=>{const rank=orderedTeams.findIndex(teamItem=>teamItem.id===item.id)+1;return <article className={`${item.id===state.turnTeamId?'active ':''}${item.id===me.teamId?'mine':''}`} style={{'--team':item.color} as React.CSSProperties} key={item.id}><AnimalSkin animal={item.animal}/><span><strong>{item.name}{rank===1&&<Crown/>}</strong><small>{item.id===state.turnTeamId?'HOZIRGI NAVBAT':`${rank}-O‘RIN`}</small></span><b>{scoreById.get(item.id)?.score||0}<small>ball</small></b></article>})}</div>{!active?<section className="mgb-remote-wait"><Users/><span>HOZIRGI NAVBAT</span><h1>{room.teams.find(item=>item.id===state.turnTeamId)?.name}</h1><p>Sizning jamoangiz navbatini kuting. Savol katta ekranda ketmoqda.</p>{state.phase==='pick'&&<RemoteGrid tiles={state.tiles} disabled/>}</section>:state.phase!=='question'||!question?<section className="mgb-remote-wait"><Sparkles/><span>SIRLI KATAK</span><h1>{state.phase==='pick'?'Katakni tanlang!':'Hodisa ochilmoqda'}</h1><p>{state.message||'Katta ekranga qarang.'}</p>{state.phase==='pick'&&<RemoteGrid tiles={state.tiles} busy={busy} onPick={tileId=>void pickTile(tileId)}/>}</section>:<section className="mgb-remote-question"><div className="mgb-remote-question-top"><span className="mgb-remote-topic">{question.topic}</span>{!state.result&&<QuestionTimer endsAt={state.questionEndsAt}/>}</div><h1>{question.prompt}</h1>{question.type==='vocabulary'?<div className="mgb-remote-words">{question.words?.map((word,index)=>{const solution=state.result?.solutions?.[index],revealed=revealedWords[index];return <article className={state.result?.wordResults?.[index]===false?'wrong-word':state.result?.wordResults?.[index]===true?'correct-word':''} key={word.id}><span><b>{index+1}</b>{word.uzbek}</span>{revealed&&!state.result?<div className="mgb-remote-flipped"><small>INGLIZCHASI</small><strong>{revealed}</strong><button onClick={()=>setRevealedWords(value=>{const next={...value};delete next[index];return next})}>Kartani yopish</button></div>:<><input ref={input=>{wordInputs.current[index]=input}} autoFocus={index===0} value={wordAnswers[index]} maxLength={word.length} onChange={event=>{const value=event.target.value;setWordAnswers(wordAnswers.map((item,i)=>i===index?value:item));if(value.length>=word.length&&index<4)window.setTimeout(()=>wordInputs.current[index+1]?.focus(),0)}} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();if(index<4)wordInputs.current[index+1]?.focus();else void submit()}}} placeholder="Inglizcha tarjima" autoComplete="off" autoCapitalize="none" spellCheck={false} disabled={!!state.result}/>{state.result&&solution&&<SpellingFeedback value={wordAnswers[index]} expected={solution}/>} {!state.result&&<button className="mgb-remote-flip" type="button" onClick={()=>void revealWord(index)}><Eye/>Bilmayman · o‘girish</button>}</>}</article>})}</div>:question.type==='choice'?<div className="mgb-remote-options">{question.options?.map((option,index)=><button className={answer===option?'selected':''} key={option} onClick={()=>setAnswer(option)}><b>{String.fromCharCode(65+index)}</b>{option}{answer===option&&<Check/>}</button>)}</div>:<label className="mgb-remote-write"><span>JAVOBINGIZ</span><input autoFocus value={answer} onChange={event=>setAnswer(event.target.value)} onKeyDown={event=>event.key==='Enter'&&answer.trim()&&void submit()} placeholder="Javobni shu yerga yozing…" autoComplete="off"/></label>}{state.result?<div className={`mgb-remote-result ${state.result.correct?'correct':'wrong'}`}>{state.result.correct?<Check/>:<X/>}<span><strong>{state.result.correct?'To‘g‘ri!':'Bu safar xato'}</strong><small>{state.result.detail}</small></span></div>:<button type="button" className={`mgb-remote-submit ${submitted?'sent':''}`} disabled={busy} onClick={()=>void submit()}>{busy?<LoaderCircle className="mgb-spin"/>:submitted?<Check/>:<Send/>}{submitted?'JAVOB YUBORILDI · O‘ZGARTIRISH MUMKIN':'JAVOBNI YUBORISH'}</button>}{error&&<small className="mgb-remote-alert"><WifiOff/>{error}</small>}</section>}</main>;
}

function RemoteHeader({code,team}:{code:string;team?:RemoteRoom['teams'][number]}){return <header className="mgb-remote-header"><div><img src="/logo.png" alt=""/><span><b>Mystery Grid</b><small>LIVE ARENA</small></span></div><span className="mgb-remote-team" style={{'--team':team?.color||'#1687ff'} as React.CSSProperties}>{team&&<AnimalSkin animal={team.animal}/>}<b>{team?.name||'Jamoa'}</b></span><strong>#{code}</strong></header>}
function QuestionTimer({endsAt}:{endsAt:number}){
  const [now,setNow]=useState(Date.now());
  useEffect(()=>{setNow(Date.now());const interval=window.setInterval(()=>setNow(Date.now()),250);return()=>window.clearInterval(interval)},[endsAt]);
  const left=Math.max(0,endsAt-now),seconds=Math.ceil(left/1000),progress=Math.max(0,Math.min(1,left/QUESTION_TIME));
  return <div className={`mgb-question-timer ${seconds<=10?'danger':seconds<=30?'warning':''}`} style={{'--timer-progress':`${progress*360}deg`} as React.CSSProperties}><Clock3/><span><small>VAQT</small><b>{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')}</b></span></div>;
}
function RemoteGrid({tiles,disabled=false,busy=false,onPick}:{tiles:RemoteState['tiles'];disabled?:boolean;busy?:boolean;onPick?:(tileId:string)=>void}){
  return <div className="mgb-remote-grid" aria-label="Sirli kataklar">{tiles.map((tile,index)=><button type="button" className={`tile-color-${index%5} ${tile.used?'used':''}`} disabled={disabled||busy||tile.used} onClick={()=>onPick?.(tile.id)} key={tile.id}>{tile.used?<Check/>:<><span>{tile.id}</span><b>?</b></>}</button>)}</div>;
}
function RemoteRanking({room,state,myTeamId}:{room:RemoteRoom;state:RemoteState;myTeamId:string}){
  const scores=new Map(state.teams.map(item=>[item.id,item.score]));
  const teams=[...room.teams].sort((a,b)=>(scores.get(b.id)||0)-(scores.get(a.id)||0)||a.name.localeCompare(b.name));
  return <section className="mgb-remote-ranking"><header><Trophy/><span>ROUND RANKING</span><h1>Jamoalar reytingi</h1><p>Ballar yangilandi · boshlovchini kuting</p></header><div>{teams.map((team,index)=>{const old=state.rankingBefore.indexOf(team.id),movement=old<0?0:old-index;return <article className={`${index===0?'leader ':''}${team.id===myTeamId?'mine':''}`} style={{'--team':team.color} as React.CSSProperties} key={team.id}><b>{index+1}</b><AnimalSkin animal={team.animal}/><span><strong>{team.name}{index===0&&<Crown/>}</strong><small>{movement>0?<><ArrowUp/>{movement} O‘RIN YUQORIGA</>:movement<0?<><ArrowDown/>{Math.abs(movement)} O‘RIN PASTGA</>:'O‘RNI SAQLANDI'}</small></span><em>{scores.get(team.id)||0}<small>ball</small></em></article>})}</div><footer><span><i style={{width:`${state.opened/25*100}%`}}/></span><b>{state.opened}/25 katak ochildi</b></footer></section>;
}
function SpellingFeedback({value,expected}:{value:string;expected:string}){return <div className="mgb-spelling-feedback"><small>Qayerda xato qildingiz:</small><div>{Array.from({length:Math.max(value.length,expected.length)},(_,index)=>{const typed=(value[index]||'').toLowerCase(),correct=(expected[index]||'').toLowerCase(),wrong=typed!==correct;return <i className={wrong?'wrong':'correct'} key={index}><b>{typed||'_'}</b>{wrong&&<span>{correct||'—'}</span>}</i>})}</div><p>Qizil — siz yozgan harf. Pastdagi harf — to‘g‘ri variant.</p></div>}

function Setup(p:{names:string[];setNames:(v:string[])=>void;animals:Animal[];setAnimals:(v:Animal[])=>void;startScore:number;setStartScore:(v:number)=>void;source:Source;setSource:(v:Source)=>void;topics:string[];setTopics:(v:string[])=>void;unit:number;setUnit:(v:number)=>void;level:Game['level'];setLevel:(v:Game['level'])=>void;custom:string;setCustom:(v:string)=>void;counts:Record<EventKind,number>;setCounts:(v:Record<EventKind,number>)=>void;total:number;busy:boolean;error:string;onStart:()=>void}){
  const [grammarLevel,setGrammarLevel]=useState<CefrLevel>('A1');
  const [grammarQuery,setGrammarQuery]=useState('');
  const [gradeSubject,setGradeSubject]=useState(grade9Subjects[0].id);
  const [gradeQuery,setGradeQuery]=useState('');
  const displayedTopics=cefrTopics.filter(topic=>topic.level===grammarLevel&&
    `${topic.title} ${topic.subtitle}`.toLowerCase().includes(grammarQuery.trim().toLowerCase()));
  const displayedGradeTopics=grade9Topics.filter(topic=>topic.subject===gradeSubject&&topic.title.toLowerCase().includes(gradeQuery.trim().toLowerCase()));
  const gradeQuestionCount=p.topics.reduce((sum,topic)=>sum+(grade9QuestionsByTopic.get(topic)?.length||0),0);
  return <main className="mgb-setup"><header><button onClick={()=>navigate('live')}><ArrowLeft/>Do‘stlar bilan</button><div><img src="/logo.png" alt=""/><b>Panda</b>Prep</div><button onClick={()=>document.documentElement.requestFullscreen?.()}><Maximize2/>Butun ekran</button></header><section className="mgb-setup-hero"><span>CLASSROOM GAME SHOW</span><h1>Mystery Grid <em>Battle</em></h1><p>Bilim bilan katakni oching. Strategiya bilan g‘alaba qozoning.</p></section><div className="mgb-setup-grid">
    <section className="mgb-setup-card"><Title number="01" title="Jamoalarni tayyorlang" text="Nom, hayvon avatar va boshlang‘ich ball"/><div className="mgb-team-editor">{p.names.map((name,index)=><div className="mgb-team-row" key={index} style={{'--team':COLORS[index]} as React.CSSProperties}><div className="mgb-team-avatar"><AnimalSkin animal={p.animals[index]||TEAM_ANIMALS[index]}/></div><label><i>{index+1}</i><input aria-label={`${index+1}-jamoa nomi`} value={name} onChange={event=>p.setNames(p.names.map((item,i)=>i===index?event.target.value:item))}/>{p.names.length>2&&<button aria-label="Jamoani o‘chirish" onClick={()=>{p.setNames(p.names.filter((_,i)=>i!==index));p.setAnimals(p.animals.filter((_,i)=>i!==index))}}><X/></button>}</label><div className="mgb-animal-picker" aria-label={`${name} avatari`}>{TEAM_ANIMALS.map(animal=><button type="button" aria-label={`${animal} avatari`} aria-pressed={p.animals[index]===animal} className={p.animals[index]===animal?'selected':''} key={animal} onClick={()=>p.setAnimals(p.animals.map((value,i)=>i===index?animal:value))}><AnimalSkin animal={animal}/></button>)}</div></div>)}</div><div className="mgb-setup-row"><button disabled={p.names.length>=6} onClick={()=>{p.setNames([...p.names,`${p.names.length+1}-jamoa`]);p.setAnimals([...p.animals,TEAM_ANIMALS[p.names.length%TEAM_ANIMALS.length]])}}><Plus/>Jamoa qo‘shish</button><label>Boshlang‘ich ball<input type="number" min="0" step="100" value={p.startScore} onChange={event=>p.setStartScore(Number(event.target.value))}/></label></div></section>
    <section className="mgb-setup-card mgb-question-lab"><Title number="02" title="Savollarni tanlang" text="Har navbatda yangi savol avtomatik ochiladi"/><div className="mgb-source-tabs"><button className={p.source==='grade9'?'active':''} onClick={()=>{p.setSource('grade9');p.setTopics([])}}>🎓 9-sinf fanlari</button><button className={p.source==='grammar'?'active':''} onClick={()=>{p.setSource('grammar');p.setTopics([])}}>Grammar</button><button className={p.source==='destination'?'active':''} onClick={()=>p.setSource('destination')}>Destination B1</button><button className={p.source==='custom'?'active':''} onClick={()=>p.setSource('custom')}>Ustoz savollari</button></div>{p.source==='grade9'&&<div className="mgb-grade9-lab"><div className="mgb-grade9-banner"><div><span>9-SINF BILIM ARENASI</span><strong>Fanni tanlang, mavzularni jamlang!</strong><small>{grade9Subjects.length} ta fan · {grade9Topics.length} ta mavzu · {grade9Questions.length} ta savol</small></div><i>?</i></div><div className="mgb-subject-grid" role="tablist" aria-label="9-sinf fanlari">{grade9Subjects.map((subject,index)=><button type="button" role="tab" aria-selected={gradeSubject===subject.id} className={gradeSubject===subject.id?'active':''} style={{'--subject-index':index} as React.CSSProperties} onClick={()=>{setGradeSubject(subject.id);setGradeQuery('')}} key={subject.id}><i>{subject.icon}</i><span>{subject.title}</span><small>{grade9Topics.filter(topic=>topic.subject===subject.id).length} mavzu</small><Check/></button>)}</div><div className="mgb-topic-toolbar"><label><span>Mavzuni qidiring</span><input type="search" value={gradeQuery} onChange={event=>setGradeQuery(event.target.value)} placeholder={`${grade9Subjects.find(subject=>subject.id===gradeSubject)?.title} mavzulari...`}/></label><button type="button" onClick={()=>{const ids=displayedGradeTopics.map(topic=>topic.id);const all=ids.every(topic=>p.topics.includes(topic));p.setTopics(all?p.topics.filter(topic=>!ids.includes(topic)):[...new Set([...p.topics,...ids])])}}>{displayedGradeTopics.every(topic=>p.topics.includes(topic.id))?<><X/>Barchasini yechish</>:<><Check/>Barchasini tanlash</>}</button></div><div className="mgb-grade-topic-grid">{displayedGradeTopics.map((topic,index)=>{const checked=p.topics.includes(topic.id),count=grade9QuestionsByTopic.get(topic.id)?.length||0;return <label className={checked?'checked':''} style={{'--topic-index':index} as React.CSSProperties} key={topic.id}><input type="checkbox" checked={checked} onChange={()=>p.setTopics(checked?p.topics.filter(item=>item!==topic.id):[...p.topics,topic.id])}/><i>{String(index+1).padStart(2,'0')}</i><span><strong>{topic.title}</strong><small>{count} ta savol</small></span><b>{checked?<Check/>:'+'}</b></label>})}</div>{!displayedGradeTopics.length&&<p role="status">Bu nomdagi mavzu topilmadi.</p>}<div className="mgb-grade-summary"><div><b>{p.topics.length}</b><span>mavzu tanlandi</span></div><div><b>{gradeQuestionCount}</b><span>savol o‘yinga tayyor</span></div><label>Qiyinlik<select value={p.level} onChange={event=>p.setLevel(event.target.value as Game['level'])}><option value="mixed">Aralash</option><option value="easy">Oson</option><option value="medium">O‘rta</option><option value="hard">Qiyin</option></select></label><button type="button" disabled={!p.topics.length} onClick={()=>p.setTopics([])}>Tanlovni tozalash</button></div></div>}{p.source==='grammar'&&<><div className="mgb-source-tabs" role="group" aria-label="Grammatika darajasi">{cefrLevels.map(({id,title})=><button key={id} type="button" className={grammarLevel===id?'active':''} aria-pressed={grammarLevel===id} onClick={()=>{setGrammarLevel(id);setGrammarQuery('')}}>{id} · {title}</button>)}</div><label className="field mgb-select">Mavzuni qidirish<input type="search" value={grammarQuery} onChange={event=>setGrammarQuery(event.target.value)}/></label><div className="mgb-topics mgb-unit-picker">{displayedTopics.map(topic=><label className={p.topics.includes(topic.id)?'checked':''} key={topic.id} title={topic.subtitle}><input type="checkbox" checked={p.topics.includes(topic.id)} onChange={()=>p.setTopics(p.topics.includes(topic.id)?p.topics.filter(item=>item!==topic.id):[...p.topics,topic.id])}/><Check/>{topic.title}</label>)}</div>{!displayedTopics.length&&<p role="status">Mavzu topilmadi.</p>}<div className="mgb-setup-row"><span>{p.topics.length} ta mavzu tanlandi</span><button type="button" disabled={!p.topics.length} onClick={()=>p.setTopics([])}>Tozalash</button></div><label className="mgb-select">Qiyinlik<select value={p.level} onChange={event=>p.setLevel(event.target.value as Game['level'])}><option value="mixed">Aralash</option><option value="easy">Oson</option><option value="medium">O‘rta</option><option value="hard">Qiyin</option></select></label></>}{p.source==='destination'&&<div className="mgb-destination"><strong className="mgb-unit-label">Destination B1 Unitini tanlang</strong><div className="mgb-unit-picker">{(destination.units as DestinationUnit[]).map(item=><button type="button" className={p.unit===item.id?'active':''} aria-pressed={p.unit===item.id} onClick={()=>p.setUnit(item.id)} key={item.id}><b>UNIT {item.id}</b><span>{item.title}</span>{p.unit===item.id&&<Check/>}</button>)}</div><p><Check/>Unit {p.unit} tanlandi. Shu bo‘limning tekshirilgan lug‘atidan beshta flashcard chiqadi.</p></div>}{p.source==='custom'&&<div className="mgb-custom"><label>Har qatorga <b>savol | javob</b> yozing<textarea value={p.custom} onChange={event=>p.setCustom(event.target.value)} placeholder={'What is the past of “see”? | saw\nTranslate “muvaffaqiyat” | success, achievement'}/></label><small>{parseCustom(p.custom).length} ta savol tayyor</small></div>}</section>
    <section className="mgb-setup-card mgb-events"><Title number="03" title="Sirli kataklar" text="Jami aynan 25 ta bo‘lishi kerak"/><div>{(Object.keys(p.counts) as EventKind[]).map(kind=><label key={kind}><span><Icon kind={kind} size={18}/>{META[kind].name}</span><input type="number" min="0" max="25" value={p.counts[kind]} onChange={event=>p.setCounts({...p.counts,[kind]:Math.max(0,Number(event.target.value)||0)})}/></label>)}</div><footer className={p.total===25?'valid':'invalid'}><span>Kataklar jami</span><strong>{p.total} / 25</strong></footer></section>
    <section className="mgb-ready"><div><span>HAMMASI TAYYOR</span><h2>Arenani ochamizmi?</h2><p>O‘yin boshlanganda telefonlar uchun 6 xonali kod yaratiladi.</p>{p.error&&<small className="mgb-setup-online-error"><WifiOff/>{p.error}</small>}</div><div className="mgb-mini-grid">{Array.from({length:25},(_,i)=><i key={i}>?</i>)}</div><button disabled={p.busy||p.total!==25||p.names.some(name=>!name.trim())||((p.source==='grammar'||p.source==='grade9')&&!p.topics.length)||(p.source==='custom'&&!parseCustom(p.custom).length)} onClick={p.onStart}>{p.busy?<LoaderCircle className="mgb-spin"/>:<Play/>}{p.busy?'XONA YARATILMOQDA…':'O‘YINNI BOSHLASH'}</button></section>
  </div></main>;
}
function Title({number,title,text}:{number:string;title:string;text:string}){return <div className="mgb-setup-title"><span>{number}</span><div><h2>{title}</h2><p>{text}</p></div></div>}
function AnimatedScore({value}:{value:number}){
  const [shown,setShown]=useState(value);
  const previous=useRef(value);
  useEffect(()=>{
    const from=previous.current,to=value;if(from===to){setShown(to);return}
    previous.current=to;
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){setShown(to);return}
    const started=performance.now(),duration=Math.min(950,Math.max(420,Math.abs(to-from)*.9));let frame=0;
    const tick=(now:number)=>{const progress=Math.min(1,(now-started)/duration),eased=1-Math.pow(1-progress,3);setShown(Math.round(from+(to-from)*eased));if(progress<1)frame=requestAnimationFrame(tick)};
    frame=requestAnimationFrame(tick);return()=>cancelAnimationFrame(frame);
  },[value]);
  return <span className="mgb-animated-score" aria-label={`${value} ball`}>{shown.toLocaleString('uz-UZ')}</span>;
}
function LetterBoxes({value,expected,onChange,checked=false}:{value:string;expected:string;onChange:(value:string)=>void;checked?:boolean}){
  const input=useRef<HTMLInputElement>(null),length=expected.length;let offset=0;
  return <div className="mgb-letter-answer" onClick={()=>input.current?.focus()}>
    <div className="mgb-letter-boxes" aria-hidden="true">{expected.split(' ').map((word,wordIndex)=>{const start=offset;offset+=word.length+1;return <span className="mgb-letter-word" style={{'--letters':word.length} as React.CSSProperties} key={`${word}-${wordIndex}`}>{Array.from({length:word.length},(_,index)=>{const typed=(value[start+index]||'').toLowerCase(),correct=word[index].toLowerCase(),wrong=checked&&typed!==correct;return <i className={`${typed?'filled ':''}${checked?(wrong?'letter-wrong':'letter-correct'):''}`} data-expected={wrong?correct:undefined} title={wrong?`Bu joyda “${correct}” bo‘lishi kerak`:undefined} key={index}>{typed}</i>})}</span>})}</div>
    <input ref={input} value={value} maxLength={length} aria-label={`${length} harfli inglizcha tarjima`} autoComplete="off" autoCapitalize="none" spellCheck={false} onChange={event=>onChange(event.target.value.slice(0,length))}/>
  </div>;
}
function RankingScreen({game,before,onContinue}:{game:Game;before:string[];onContinue:()=>void}){
  const teams=ranked(game.teams),changed=teams.some((team,index)=>before.indexOf(team.id)!==index);
  return <div className="mgb-ranking"><section><header><span>ROUND RANKING</span><h2>{changed?'Reyting yangilandi!':'Jamoalar reytingi'}</h2><p>Ballar hisoblandi · keyingi navbatga tayyorlaning</p></header><div className="mgb-ranking-list">{teams.map((team,index)=>{const old=before.indexOf(team.id),movement=old<0?0:old-index;return <article key={team.id} className={`${index===0?'leader ':''}${movement>0?'moved-up':movement<0?'moved-down':'stayed'}`} style={{'--team':team.color,'--rank-shift':`${movement*92}px`} as React.CSSProperties}><b>{index+1}</b><AnimalSkin animal={team.animal||TEAM_ANIMALS[index%TEAM_ANIMALS.length]}/><div><strong>{team.name}{index===0&&<Crown/>}</strong><small className={movement?'changed':''}>{movement>0?<><ArrowUp strokeWidth={4}/><b>{movement} O‘RIN YUQORIGA</b></>:movement<0?<><ArrowDown strokeWidth={4}/><b>{Math.abs(movement)} O‘RIN PASTGA</b></>:<><i>—</i><b>O‘RNI SAQLANDI</b></>}</small></div><em><AnimatedScore value={team.score}/><small>ball</small></em></article>})}</div><footer><span>{game.opened}/25 katak ochildi</span><button onClick={onContinue}>{game.opened===25?'Yakuniy natija':'Keyingi savol'} <ArrowLeft className="mgb-next-arrow"/></button></footer></section></div>;
}
function QuestionPanel({game,answer,setAnswer,wordAnswers,setWordAnswers,onFlip,onCheck,onOverride}:{game:Game;answer:string;setAnswer:(v:string)=>void;wordAnswers:string[];setWordAnswers:(v:string[])=>void;onFlip:(index:number)=>void;onCheck:()=>void;onOverride:()=>void}){
  const [flipped,setFlipped]=useState<number[]>([]);useEffect(()=>setFlipped([]),[game.question?.id]);
  const q=game.question;if(game.phase==='pick')return <div className="mgb-unlocked"><Zap/><h3>Kataklar ochildi!</h3><p>Markazdagi yopiq kataklardan bittasini tanlang.</p></div>;if(game.phase==='event'||game.phase==='target')return <div className="mgb-unlocked"><Sparkles/><h3>Sirli hodisa</h3><p>{game.message}</p></div>;if(!q)return null;
  return <div className="mgb-question"><span>{q.topic}</span><h3>{q.prompt}</h3>{q.type==='vocabulary'?<div className="mgb-flashcards">{q.words?.map((word,index)=>{const status=game.result?.wordResults?.[index],isFlipped=flipped.includes(index);return <label className={status===true?'answer-correct':status===false?'answer-wrong':''} key={word.id}><b>{index+1}</b><strong>{word.uzbek}</strong>{status!==undefined&&<span className="mgb-word-status">{status?<><Check/>TO‘G‘RI</>:<><X/>XATO · HARFLARNI TEKSHIRING</>}</span>}{isFlipped?<div className="mgb-flipped-answer"><small>INGLIZCHASI · XATO HISOBLANADI</small><strong>{q.answers[index][0]}</strong><button type="button" onClick={event=>{event.preventDefault();setFlipped(value=>value.filter(item=>item!==index))}}><Eye/>Kartani yopish</button></div>:<><LetterBoxes value={wordAnswers[index]} expected={q.answers[index][0]} checked={status!==undefined} onChange={value=>setWordAnswers(wordAnswers.map((item,i)=>i===index?value:item))}/>{status===undefined&&<button type="button" className="mgb-flip-card" onClick={event=>{event.preventDefault();onFlip(index);setFlipped(value=>value.includes(index)?value:[...value,index])}}><Eye/>Bilmayman · kartani o‘girish</button>}</>}</label>})}</div>:q.type==='choice'?<div className="mgb-choices">{q.options?.map(option=><button className={answer===option?'selected':''} key={option} onClick={()=>setAnswer(option)}>{option}</button>)}</div>:<input className="mgb-answer" value={answer} onChange={event=>setAnswer(event.target.value)} onKeyDown={event=>event.key==='Enter'&&onCheck()} placeholder="Javobni yozing…"/>}{game.result?<div className={`mgb-result ${game.result.correct?'correct':'wrong'}`}>{game.result.correct?<Check/>:<X/>}<div><strong>{game.result.correct?'To‘g‘ri!':'Bu safar xato'}</strong><small>{game.result.detail}</small></div>{!game.result.correct&&<button onClick={onOverride}>To‘g‘ri deb qabul qilish</button>}</div>:<button className="mgb-check" disabled={q.type==='vocabulary'?wordAnswers.some(value=>!value.trim()):!answer.trim()} onClick={onCheck}><Check/>{q.type==='vocabulary'?'5 ta javobni birga tekshirish':'Javobni tekshirish'}</button>}</div>;
}
function EventScore({team,active=false}:{team:Team;active?:boolean}){
  const previous=useRef(team.score),[delta,setDelta]=useState(0);
  useEffect(()=>{const change=team.score-previous.current;previous.current=team.score;if(!change)return;setDelta(change);const timer=window.setTimeout(()=>setDelta(0),1600);return()=>window.clearTimeout(timer)},[team.score]);
  return <article className={`${active?'active ':''}${delta>0?'gaining':delta<0?'losing':''}`} style={{'--team':team.color} as React.CSSProperties}><AnimalSkin animal={team.animal}/><span><strong>{team.name}</strong><b><AnimatedScore value={team.score}/> <small>ball</small></b></span>{delta!==0&&<em>{delta>0?'+':''}{delta.toLocaleString('uz-UZ')}</em>}</article>;
}
function EventScores({game,single=false}:{game:Game;single?:boolean}){const teams=single?[game.teams[game.turn]]:game.teams;return <div className={`mgb-event-team-scores ${single?'single':''}`}>{teams.map((team,index)=><EventScore key={team.id} team={team} active={single||index===game.turn}/>)}</div>}
function EventModal({game,target,xray,onXray,privateView,setPrivateView,tornadoResult,spinning,onSpin,onTarget,onNext}:{game:Game;target:EventKind|null;xray:number[];onXray:(index:number)=>void;privateView:boolean;setPrivateView:(v:boolean)=>void;tornadoResult:number|null;spinning:boolean;onSpin:()=>void;onTarget:(i:number)=>void;onNext:()=>void}){
  const kind=game.event!,meta=META[kind],needsTarget=target&&target!=='xray',tornadoPending=kind==='tornado'&&(tornadoResult===null||spinning);
  if(kind==='tornado'){
    const selectedIndex=tornadoResult===null?0:TORNADO_VALUES.indexOf(tornadoResult),spinAngle=1440-selectedIndex*36;
    return <div className="mgb-tornado-screen"><div className="mgb-storm-cloud one"/><div className="mgb-storm-cloud two"/><span className="mgb-lightning">ϟ</span><header><span>THE</span><h2>TORNADO</h2><p>OMAD BARABANI</p></header><div className="mgb-spin-stage"><div className="mgb-wheel-bulbs"/><div className="mgb-pointer"/><div className={`mgb-native-wheel ${tornadoResult!==null?'has-result':''}`} style={{'--spin-angle':`${spinAngle}deg`} as React.CSSProperties}>{TORNADO_VALUES.map((value,index)=><b key={value} style={{transform:`rotate(${index*36}deg)`}}><span>{value}%</span></b>)}</div><button className="mgb-spin-button" disabled={spinning||tornadoResult!==null} onClick={onSpin}><Tornado/>{spinning?'AYLANMOQDA':'AYLANTIRISH'}<small>BOSING</small></button></div><div className="mgb-tornado-result"><small>{tornadoPending?(spinning?'BARABAN AYLANMOQDA':'OMADINGIZNI SINANG'):'TUSHGAN NATIJA'}</small><strong>{tornadoPending?'?':`${tornadoResult}%`}</strong><EventScores game={game} single/><p>{tornadoResult===null?'Markazdagi tugmani bosing — baraban 10% dan 100% gacha natija tanlaydi.':spinning?'Baraban to‘xtashini kuting…':game.message}</p><button disabled={tornadoPending} onClick={onNext}>Reytingni ko‘rish</button></div></div>;
  }
  return <div className={`mgb-event-overlay tone-${meta.tone}`}><section><div className="mgb-event-icon"><Icon kind={kind} size={58}/><i/></div><span>MYSTERY TILE REVEALED</span><h2>{meta.name}</h2><p>{needsTarget?'Hodisa uchun raqib jamoani tanlang.':target==='xray'?'Quyidan ikki yopiq katakni tanlang.':game.message}</p>{target!=='xray'&&<EventScores game={game}/>} {needsTarget&&<div className="mgb-targets">{game.teams.map((team,index)=>index!==game.turn&&<button key={team.id} style={{'--team':team.color} as React.CSSProperties} onClick={()=>onTarget(index)}><AnimalSkin animal={team.animal}/><div><strong>{team.name}</strong><small>Tanlash</small></div></button>)}</div>}{target==='xray'&&<><div className="mgb-xray-grid">{game.tiles.map((tile,index)=><button key={tile.id} disabled={tile.used} className={xray.includes(index)?'selected':''} onClick={()=>onXray(index)}>{tile.used?<Check/>:tile.id}</button>)}</div><div className="mgb-xray"><strong>{xray.length}/2 katak tanlandi</strong><button disabled={xray.length!==2} onClick={()=>setPrivateView(true)}><Eye/>Faqat jamoaga ko‘rsatish</button></div></>}{privateView&&<div className="mgb-private"><button onClick={()=>setPrivateView(false)}><X/></button><span>FAQAT {game.teams[game.turn].name.toUpperCase()} UCHUN</span><div>{xray.map(index=><article key={index}><b>{game.tiles[index].id}</b><Icon kind={game.tiles[index].kind}/><strong>{META[game.tiles[index].kind].name}</strong></article>)}</div><p>Nomlarni eslab qoling. Yopilganda kataklar yana sirli bo‘ladi.</p></div>}{!needsTarget&&target!=='xray'&&<button className="mgb-continue" onClick={onNext}>{game.opened===25?'Natijalarni ko‘rish':'Reytingni ko‘rish'}</button>}{target==='xray'&&xray.length===2&&<button className="mgb-continue" onClick={onNext}>Reytingni ko‘rish</button>}</section></div>;
}
function Teacher({game,onClose,onSkip,onUndo,onPause,onFinish,onReset}:{game:Game;onClose:()=>void;onSkip:()=>void;onUndo:()=>void;onPause:()=>void;onFinish:()=>void;onReset:()=>void}){return <div className="mgb-teacher"><section><header><div><small>TEACHER COMMAND CENTER</small><h2>Ustoz boshqaruvi</h2></div><button onClick={onClose}><X/></button></header><MusicControls pauseLocked={game.paused}/><div className="mgb-auto-score"><Sparkles/><div><strong>Ballar avtomatik hisoblanadi</strong><p>Har bir to‘g‘ri javob jamoaga +{CORRECT_REWARD} ball beradi.</p></div></div><div className="mgb-teacher-actions"><button onClick={onSkip}><SkipForward/>Navbat</button><button onClick={onUndo}><Undo2/>Qaytarish</button><button onClick={onPause}>{game.paused?<Play/>:<Pause/>}{game.paused?'Davom':'Pauza'}</button><button onClick={onFinish}><Trophy/>Yakunlash</button></div><div className="mgb-knowledge"><h3>Bilim natijalari</h3>{game.teams.map(team=><div key={team.id}><i style={{background:team.color}}/>{team.name}<b>{team.correct}/{team.total}</b><small>{team.knowledge} bilim balli</small></div>)}</div><footer><button className="danger" onClick={onReset}><RotateCcw/>Yangi o‘yin</button><button onClick={onClose}>Arenaga qaytish</button></footer></section></div>}
function Victory({game,confetti,onReset}:{game:Game;confetti:boolean;onReset:()=>void}){const sorted=[...game.teams].sort((a,b)=>b.score-a.score);return <main className="mgb-victory">{confetti&&<div className="mgb-confetti">{Array.from({length:50},(_,i)=><i key={i} style={{'--i':i} as React.CSSProperties}/>)}</div>}<button className="mgb-back" onClick={()=>navigate('live')}><ArrowLeft/>Do‘stlar bilan</button><section><span>MYSTERY GRID CHAMPION</span><div className="mgb-trophy"><Trophy/><i/></div><h1>{sorted.filter(team=>game.winners.includes(team.id)).map(team=>team.name).join(' & ')}</h1><p>Arena g‘olibi!</p><div className="mgb-final">{sorted.map((team,index)=><article key={team.id} className={index===0?'winner':''}><b>{index+1}</b><span style={{background:team.color}}>{team.name.slice(0,1)}</span><div><strong>{team.name}</strong><small>{team.correct}/{team.total} to‘g‘ri · {team.knowledge} bilim balli</small></div><em>{team.score}</em></article>)}</div><div className="mgb-learning"><Sparkles/><div><strong>Bilim va omad alohida saqlandi</strong><p>Bilim balli faqat to‘g‘ri javoblardan. Umumiy ballga sirli hodisalar ham ta’sir qilgan.</p></div></div><button className="mgb-new" onClick={onReset}><RefreshCw/>Yangi o‘yin</button></section></main>}
