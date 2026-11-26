import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {QuizMusicManager,QUIZ_MASTER_SRC} from '../src/music-manager.mjs';
import {assetResponse} from '../server/serve.mjs';
const mp3=await readFile(new URL('../public/audio/quiz-master-382651.mp3',import.meta.url));assert.equal(createHash('sha256').update(mp3).digest('hex'),'e03a8fddd9e68a337297dcf5f9540ff36742440641e517f83a74aa7d38e641d9');
function response(range,method='GET'){const res={statusCode:200,headers:{},setHeader(k,v){this.headers[k]=v},end(body){this.body=body}};assetResponse({method,headers:range?{range}:{}},res,mp3,'.mp3');return res;}
assert.equal(response().headers['Content-Type'],'audio/mpeg');assert.equal(response().headers['Accept-Ranges'],'bytes');assert.equal(response('bytes=10-19').statusCode,206);assert.deepEqual(response('bytes=10-19').body,mp3.subarray(10,20));assert.deepEqual(response('bytes=-8').body,mp3.subarray(-8));assert.equal(response('bytes=10-19','HEAD').body,undefined);assert.equal(response('bytes=99999999-').statusCode,416);assert.equal(response('bytes=abc-def').statusCode,416);
let now=0,frames=new Map(),seq=0,count=0,plays=0,storage=new Map(),gain={value:0},contextResumed=0,fail=false;
const audio={src:'',currentTime:0,paused:true,volume:0,preload:'none',error:null,loop:false,play(){plays++;if(fail)return Promise.reject(new Error('autoplay'));this.paused=false;return Promise.resolve()},pause(){this.paused=true},addEventListener(){},removeAttribute(){},load(){}};
const env={createAudio:()=>{count++;return audio},storage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},createContext:()=>({resume:async()=>{contextResumed++},close:async()=>{},destination:{},createMediaElementSource:()=>({connect(){}}),createGain:()=>({gain,connect(){}})}),raf:fn=>{frames.set(++seq,fn);return seq},caf:id=>frames.delete(id),now:()=>now};
const tick=async()=>{await Promise.resolve();await Promise.resolve();await Promise.resolve()};
function advance(ms=500){now+=ms;const callbacks=[...frames.values()];frames.clear();callbacks.forEach(fn=>fn());}
const music=new QuizMusicManager(env);assert.equal(music.getSnapshot().volume,.25);assert.equal(count,0);
music.claim('quiz');assert.equal(count,0);assert.equal(plays,0);music.prepareGesture();await tick();assert.equal(count,1);assert.equal(audio.src,QUIZ_MASTER_SRC);assert.ok(audio.loop);assert.equal(audio.preload,'auto');advance();assert.equal(gain.value,.25);assert.equal(music.getSnapshot().playing,true);
const started=plays;audio.currentTime=42;music.claim('quiz');await tick();assert.equal(plays,started);assert.equal(audio.currentTime,42); // same owner = next question
music.setPaused(true);advance(250);assert.ok(audio.paused);assert.equal(audio.currentTime,42);music.setPaused(false);await tick();advance();assert.equal(audio.paused,false);assert.equal(audio.currentTime,42);
music.setVolume(.17);assert.equal(gain.value,.17);music.duck(true);advance(100);assert.ok(gain.value<.05);music.duck(false);advance();assert.equal(gain.value,.17);
music.setEnabled(false);advance(250);assert.equal(audio.paused,true);music.setEnabled(true);await tick();advance();assert.equal(audio.paused,false);assert.equal(count,1);
music.release('quiz');music.duck(false);music.setVolume(.17);advance(250);assert.equal(audio.paused,true);assert.equal(audio.currentTime,0);assert.equal(music.getSnapshot().playing,false); // late effect endings cannot cancel the stop fade
music.claim('old');await tick();advance();music.release('old');music.claim('new');await tick();music.release('old');advance();assert.equal(audio.paused,false);assert.equal(count,1); // stale cleanup cannot stop current owner
music.setHidden(true);assert.equal(audio.paused,true);assert.equal(frames.size,0);advance(250);music.setHidden(false);await tick();advance();assert.equal(audio.paused,false); // hidden tabs do not depend on a throttled animation frame to pause
music.claim('SAT',{silent:true});await tick();advance();assert.equal(audio.paused,true);assert.equal(music.getSnapshot().silent,true);assert.equal(music.getSnapshot().enabled,true); // default silence does not overwrite saved games preference
const satPlays=plays;music.prepareGesture();await tick();assert.equal(plays,satPlays);
const restored=new QuizMusicManager(env);assert.equal(restored.getSnapshot().enabled,true);assert.equal(restored.getSnapshot().volume,.17);music.dispose();assert.equal(audio.paused,true);assert.equal(frames.size,0);
fail=true;const blocked=new QuizMusicManager(env);blocked.claim('quiz');blocked.prepareGesture();await tick();assert.equal(blocked.getSnapshot().status,'blocked');assert.equal(blocked.getSnapshot().playing,false);blocked.dispose();
console.log('PASS music: exact original MP3 checksum, lazy load, singleton, gesture start, 25% gain, native looping, continuous questions, fade/pause/resume, immediate volume, effects ducking, off/on persistence, finish/leave, race-safe new session, page visibility, autoplay rejection and silent SAT');
