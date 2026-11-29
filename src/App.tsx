import gameFlags from './game-flags.json';
import {useEffect,useState} from 'react';
import {Shell} from './components';
import {Provider,navigate,useRoute,useStore} from './store';
import PandaRoutes from './PandaRoutes';
import {stats} from './data';
import {PreferencesProvider,usePreferences} from './preferences';
import {t as tr} from './i18n';
import {installSound} from './sound';
import {installMusic} from './music';
import {isPremiumRouteEnabled} from './feature-flags';
import './LaunchSplash.css';
import ContentProtection from './ContentProtection';
import PomodoroFloatingTimer from './PomodoroFloatingTimer';

function LaunchSplash(){
 const [visible,setVisible]=useState(true);
 useEffect(()=>{
  const timer=window.setTimeout(()=>setVisible(false),3000);
  return()=>window.clearTimeout(timer);
 },[]);
 if(!visible)return null;
 return <div className="launch-splash" role="status" aria-label="PandaPrep yuklanmoqda">
  <img src="/pandaprep-launch.png" alt="PandaPrep o‘quv platformasi" fetchPriority="high" decoding="async"/>
 </div>;
}
function WebTools(){const {profile}=useStore();useEffect(()=>{type Tool={name:string;description:string;inputSchema:object;annotations:{readOnlyHint:boolean};execute:(input:unknown)=>unknown};const ctx=(document as unknown as {modelContext?:{registerTool:(tool:Tool,options:{signal:AbortSignal})=>unknown}}).modelContext;if(!ctx?.registerTool)return;const a=new AbortController();const routes=['home','topics','tutor','practice','live','mistakes','exam','teacher','avatar','about','settings','rankings','profile','shop','wallet','premium','museum','season','panda-room','supporters'].filter(isPremiumRouteEnabled);const tools:Tool[]=[{name:'read_sat_progress',description:'Read the current learner’s actual SAT practice percentages and saved mistake count.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true},execute:()=>profile?{name:profile.name,...stats(profile),mistakes:profile.mistakes.length,xp:profile.xp}:null},{name:'open_sat_screen',description:'Open a SAT screen. Does not submit answers or start an exam.',inputSchema:{type:'object',properties:{screen:{type:'string',enum:routes}},required:['screen'],additionalProperties:false},annotations:{readOnlyHint:false},execute:input=>{if(!input||typeof input!=='object'||!('screen'in input)||typeof input.screen!=='string'||!routes.includes(input.screen))throw new Error('Choose a valid screen.');navigate(input.screen);return {screen:input.screen}}}];for(const t of tools)try{void Promise.resolve(ctx.registerTool(t,{signal:a.signal})).catch(()=>{})}catch{}return()=>a.abort()},[profile]);return null}
function Surface(){
 useEffect(installSound,[]);useEffect(installMusic,[]);
 const requestedRoute=useRoute(),route=isPremiumRouteEnabled(requestedRoute)&&requestedRoute.split('/')[0]!=='mastery'&&(gameFlags.hippo||!requestedRoute.startsWith('games/i-hate-hippo'))?requestedRoute:'home';
 const {authReady,profile}=useStore();const {preferences}=usePreferences();
 useEffect(()=>{if(requestedRoute!==route)navigate(route)},[requestedRoute,route]);
 useEffect(()=>{document.title=route.startsWith('mystery-grid')?'PandaPrep · Mystery Grid Battle':preferences.learningLanguage==='sat'?tr('PandaPrep · SATni o‘ynab o‘rgan'):preferences.learningLanguage==='en'?'PandaPrep · Ingliz tilini o‘rgan':'PandaPrep · Arab tilini o‘rgan';document.documentElement.classList.toggle('board-route',route==='board');document.documentElement.classList.toggle('mystery-route',route.startsWith('mystery-grid'));return()=>{document.documentElement.classList.remove('board-route');document.documentElement.classList.remove('mystery-route')}},[route,preferences.language,preferences.learningLanguage]);
 if(!authReady)return <div className="auth-loading" role="status">{tr('PandaPrep tayyorlanmoqda...')}</div>;
 const protectedPage=['sat-panda-math','sat-kaplan-math'].includes(route)||(['game','results'].includes(route)&&!!profile?.run?.ids.some(id=>id.startsWith('book-')))||(route==='mistakes'&&!!profile?.mistakes.some(id=>id.startsWith('book-')));
 return <Shell route={route}><ContentProtection active={protectedPage}><PandaRoutes route={route}/></ContentProtection><WebTools/><PomodoroFloatingTimer/></Shell>
}
export default function App(){return <><LaunchSplash/><PreferencesProvider><Provider><Surface/></Provider></PreferencesProvider></>}
