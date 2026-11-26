import test from 'node:test';
import assert from 'node:assert/strict';
import {ABLoopEngine,analyzePronunciation,annotationSegments,validateAnnotations,parseTranscript,parseVideoUrl,parseTimestamp,activeCue,compareWords} from '../src/shadowing/core.mjs';
function fixture(){let now=0,seekCount=0;const state={time:0,duration:100,playing:false,buffering:false,seeking:false,ended:false,rate:1},events=[];const adapter={snapshot:async()=>({...state}),seek:async n=>{state.time=n;seekCount++},play:async()=>{state.playing=true},pause:async()=>{state.playing=false}};const engine=new ABLoopEngine(adapter,{now:()=>now,onRepetition:e=>events.push(e)});const advance=async(seconds,extra={})=>{now+=seconds*1000;state.time+=seconds;Object.assign(state,extra);await engine.tick({...state})};return {engine,state,events,advance,adapter,get seeks(){return seekCount}}}
for(const count of [5,30])test(`exactly ${count} full A–B completions, then pause`,async()=>{const f=fixture();f.engine.configure({a:12,b:13,target:count,duration:100});await f.engine.start();for(let i=0;i<count*15;i++)await f.advance(.1);assert.equal(f.engine.state.completed,count);assert.equal(f.events.length,count);assert.equal(f.engine.state.status,'completed');assert.equal(f.state.playing,false);assert.equal(f.seeks,count);await f.advance(10);assert.equal(f.events.length,count)});
test('pause, buffering, manual seeking and unlimited mode do not manufacture repetitions',async()=>{const f=fixture();f.engine.configure({a:1,b:2,target:null});await f.engine.start();await f.advance(.3);await f.engine.pause();await f.advance(5);assert.equal(f.events.length,0);await f.engine.resume();await f.advance(.9,{buffering:true});assert.equal(f.events.length,0);await f.advance(0,{buffering:false});assert.equal(f.events.length,0);await f.advance(.1);assert.equal(f.events.length,1);f.state.time+=20;await f.advance(0);assert.equal(f.events.length,1,'manual jump beyond B restarts without credit');await f.engine.stop();assert.equal(f.engine.state.status,'stopped');assert.equal(f.state.playing,false)});
test('invalid intervals and counts are rejected; restore presets and reset preserve intent',()=>{const f=fixture();for(const config of [{a:-1,b:3},{a:3,b:2},{a:1,b:1.01},{a:0,b:101,duration:100},{a:0,b:2,target:0},{a:0,b:2,target:1.5},{a:0,b:2,gap:-1}])assert.throws(()=>f.engine.configure(config));const preset={a:72,b:79,target:30,gap:2};f.engine.configure(preset);assert.deepEqual({a:f.engine.state.a,b:f.engine.state.b,target:f.engine.state.target,gap:f.engine.state.gap},preset);f.engine.state.completed=7;f.engine.configure({...preset,reset:false});assert.equal(f.engine.state.completed,7);f.engine.reset();assert.equal(f.engine.state.completed,0)});
test('destroying during a gap cancels stale seeks and playback',async()=>{const f=fixture();let release;f.engine.delay=()=>new Promise(r=>release=r);f.engine.configure({a:0,b:1,target:5,gap:2});await f.engine.start();for(let i=0;i<9;i++)await f.advance(.1);const pending=f.advance(.1);for(let i=0;i<10&&!release;i++)await Promise.resolve();const seeks=f.seeks;f.engine.destroy();release();await pending;assert.equal(f.seeks,seeks);assert.equal(f.state.playing,false)});
test('five verified silent letters preserve spelling and have American IPA',()=>{const text='know lamb island write listen',analysis=analyzePronunciation(text);const silent=analysis.annotations.filter(a=>a.ruleId==='silent');assert.deepEqual(silent.map(a=>text.slice(a.start,a.end)),['k','b','s','w','t']);assert.deepEqual(silent.map(a=>a.ipa),['noʊ','læm','ˈaɪlənd','raɪt','ˈlɪsən']);assert.equal(annotationSegments(text,analysis.annotations).map(s=>s.text).join(''),text);assert.equal(analyzePronunciation('kite lamp issue winter list').annotations.filter(a=>a.ruleId==='silent').length,0);assert.equal(analysis.annotations.some(a=>a.ruleId==='elision'),false)});
test('context, pronunciation exceptions and overlapping corrections remain safe',()=>{const text="Don't you know what if water natural HAVE TO word?",a=analyzePronunciation(text).annotations;assert.ok(a.some(x=>x.ruleId==='coalesce'));assert.ok(a.some(x=>x.ruleId==='flap'));assert.ok(!a.some(x=>x.ruleId==='intonation'||x.ruleId==='elision'));const corrected=[...a,{id:'manual',cueId:'text',start:0,end:2,ruleId:'stress',source:'user',corrected:true}];assert.equal(annotationSegments(text,corrected).map(s=>s.text).join(''),text);assert.equal(validateAnnotations(text,corrected).at(-1).corrected,true);assert.throws(()=>validateAnnotations(text,[{start:0,end:999,ruleId:'silent'}]));assert.equal(analyzePronunciation('city attic attack potato').annotations.length,0,'unsupported words are not arbitrarily colored')});
test('SRT/VTT, plain text, timestamp text and synchronization use real timings only',()=>{const srt='1\n00:01,000 --> 00:03,500\nWhat if?\n\n2\n00:04,000 --> 00:06,000\nI know.';const cues=parseTranscript(srt);assert.equal(cues.length,2);assert.equal(activeCue(cues,2),0);assert.equal(activeCue(cues,3.7),-1);assert.equal(activeCue(cues,7,2),1);assert.equal(parseTranscript('WEBVTT\n\n00:01.000 --> 00:02.000\nHello')[0].start,1);assert.ok(parseTranscript('Hello. I know.').every(c=>c.start===null&&c.end===null));assert.equal(parseTranscript('[00:01] Hello\n[00:03] World').at(-1).end,null);assert.throws(()=>parseTranscript('1\n00:04 --> 00:01\nWrong'));assert.ok(Number.isNaN(parseTimestamp('01:99')))});
test('provider allowlist handles YouTube variants, Vimeo and direct video without spoofed domains',()=>{for(const url of ['https://youtu.be/dQw4w9WgXcQ?t=1m12s','https://m.youtube.com/watch?v=dQw4w9WgXcQ&t=72','https://www.youtube.com/shorts/dQw4w9WgXcQ'])assert.equal(parseVideoUrl(url).id,'dQw4w9WgXcQ');assert.equal(parseVideoUrl('https://youtu.be/dQw4w9WgXcQ?t=1m12s').start,72);assert.equal(parseVideoUrl('https://vimeo.com/12345678').provider,'vimeo');assert.equal(parseVideoUrl('https://example.org/video.mp4?token=ok').provider,'html5');for(const u of ['javascript:alert(1)','https://youtube.com.evil.test/watch?v=dQw4w9WgXcQ','https://evil.test/watch?v=dQw4w9WgXcQ','https://user:password@example.org/a.mp4'])assert.throws(()=>parseVideoUrl(u))});
test('STT comparison reports missing and extra words without an accent score',()=>{const r=compareWords('I know the word','I know a word now');assert.deepEqual(r.missing,['the']);assert.deepEqual(r.extra,['a','now']);assert.equal('score'in r,false)});

test('paused iframe seeks need play before buffering clears; all requested repetitions still finish',async()=>{
 for(const count of [5,30]){
  const f=fixture();let pausedSeek=false;
  f.adapter.pause=async()=>{f.state.playing=false;pausedSeek=true};
  const seek=f.adapter.seek;
  f.adapter.seek=async time=>{await seek(time);f.state.buffering=pausedSeek};
  f.adapter.play=async()=>{f.state.playing=true;f.state.buffering=false;f.state.ended=false};
  f.engine.delay=async()=>{};
  f.engine.configure({a:12,b:13,target:count,duration:100});await f.engine.start();
  for(let i=0;i<count*12;i++)await f.advance(.1);
  assert.equal(f.engine.state.status,'completed',f.engine.state.error);
  assert.equal(f.events.length,count);assert.equal(f.state.playing,false);assert.equal(f.seeks,count);
 }
});

test('a loop can restart from the actual end of a video without counting a stale ended state',async()=>{
 const f=fixture(),seek=f.adapter.seek;
 f.adapter.seek=async time=>{await seek(time);f.state.seeking=true;f.state.buffering=true};
 f.adapter.play=async()=>{f.state.playing=true;f.state.ended=false;f.state.buffering=false;f.state.seeking=false};
 f.engine.delay=async()=>{};
 f.engine.configure({a:99,b:100,target:5,duration:100});await f.engine.start();
 for(let repeat=0;repeat<5;repeat++){
  for(let step=0;step<9;step++)await f.advance(.1);
  await f.advance(.1,{ended:true,playing:false});
 }
 assert.equal(f.events.length,5);assert.equal(f.engine.state.status,'completed');assert.equal(f.state.playing,false);
});

test('pause/resume during a repetition gap cannot leave the restarted loop blocked by the old watcher',async()=>{
 const f=fixture(),releases=[];f.engine.delay=()=>new Promise(resolve=>releases.push(resolve));
 f.engine.configure({a:0,b:1,target:5,gap:2});await f.engine.start();
 const first=f.advance(1);for(let i=0;i<20&&releases.length<1;i++)await Promise.resolve();assert.equal(f.engine.state.completed,1);
 await f.engine.pause();await f.engine.resume();
 const second=f.advance(1);for(let i=0;i<20&&releases.length<2;i++)await Promise.resolve();assert.equal(f.engine.state.completed,2,'the resumed loop still observes its next completion');
 await f.engine.pause();const seeks=f.seeks;releases.forEach(release=>release());await Promise.all([first,second]);assert.equal(f.seeks,seeks);assert.equal(f.engine.state.status,'paused');assert.equal(f.state.playing,false);
});

test('resuming an already-completed target does not play or count an extra repetition',async()=>{
 const f=fixture();f.engine.configure({a:0,b:1,target:1});await f.engine.start();await f.advance(1);const seeks=f.seeks;
 await f.engine.pause();await f.engine.resume();assert.equal(f.engine.state.status,'completed');assert.equal(f.seeks,seeks);assert.equal(f.events.length,1);assert.equal(f.state.playing,false);
});

test('stop while seek is pending prevents a late play request',async()=>{
 const f=fixture();let release,plays=0;f.adapter.seek=()=>new Promise(resolve=>release=resolve);f.adapter.play=async()=>{plays++};
 f.engine.configure({a:0,b:1,target:5});const pending=f.engine.start();await Promise.resolve();await f.engine.stop();release();await pending;assert.equal(plays,0);assert.equal(f.engine.state.status,'stopped');
});
