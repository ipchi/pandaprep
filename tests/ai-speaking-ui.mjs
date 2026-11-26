import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';
import {makeAuthenticatedApi} from '../server/auth.mjs';

// JSDOM exercises actual app routes and the authenticated request handler.
// Browser media primitives are stubbed only to test missing-key handling;
// no successful AI answer or provider response is fabricated here.
const bundle = await build({entryPoints: ['src/main.tsx'], bundle: true, write: false, format: 'iife', platform: 'browser', loader: {'.css': 'empty'}, define: {'process.env.NODE_ENV': '"production"'}});
const records = new Map();
let queue = Promise.resolve();
const db = {
  get: async key => structuredClone(records.get(key) ?? null),
  keys: async (prefix = '') => [...records.keys()].filter(key => key.startsWith(prefix)).sort(),
  change(key, fn, initial = null) {
    const operation = queue.then(async () => {
      const next = await fn(structuredClone(records.get(key) ?? initial));
      if (next !== null) records.set(key, structuredClone(next));
      return structuredClone(next);
    });
    queue = operation.catch(() => {});
    return operation;
  },
};
const handler = makeAuthenticatedApi(db, {speakingOptions: {key: ''}});
const dom = new JSDOM('<div id="root"></div>', {url: 'https://panda.test/#interactive', runScripts: 'outside-only', pretendToBeVisual: true});
const w = dom.window, d = w.document, errors = [];
let micRequests = 0;
w.scrollTo = () => {};
w.HTMLElement.prototype.scrollIntoView = () => {};
w.HTMLCanvasElement.prototype.getContext = () => null;
w.HTMLDialogElement.prototype.showModal = function () {this.open = true;};
w.HTMLDialogElement.prototype.close = function () {this.open = false;};
w.HTMLMediaElement.prototype.pause = function () {this.__testPaused = true;};
w.HTMLMediaElement.prototype.play = function () {this.__testPaused = false; return Promise.resolve();};
w.Audio = function () {return {paused: true, volume: 0, currentTime: 0, pause() {this.paused = true;}, play() {this.paused = false; return Promise.resolve();}, addEventListener() {}, removeAttribute() {}, load() {}};};
w.AudioContext = class {
  state = 'running';
  resume() {return Promise.resolve();}
  close() {this.state = 'closed'; return Promise.resolve();}
};
w.MediaRecorder = class {static isTypeSupported() {return true;}};
Object.defineProperty(w.navigator, 'mediaDevices', {value: {getUserMedia() {micRequests++; throw new Error('Unexpected microphone request before server configuration.');}}});
w.fetch = (path, options = {}) => {
  // Bridge the JSDOM AbortSignal into Node's Request implementation.
  const {signal, ...init} = options;
  const controller = new AbortController();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener('abort', () => controller.abort(), {once: true});
  return handler(new Request(new URL(path, w.location.href), {...init, signal: controller.signal}));
};
w.addEventListener('error', event => errors.push(event.message));
const tick = () => new Promise(resolve => setTimeout(resolve, 20));
async function waitFor(predicate, message) {
  for (let attempt = 0; attempt < 100 && !predicate(); attempt++) await tick();
  assert.ok(predicate(), message + ': ' + (d.querySelector('.panda-call-notice')?.textContent || d.body.textContent.slice(-300)));
}

try {
  w.eval(bundle.outputFiles[0].text);
  await waitFor(() => d.querySelector('.ip-subject-grid'), 'Panda Lab language selector appears');
  for (const language of ['en', 'ar']) {
    w.location.hash = 'interactive';
    await waitFor(() => d.querySelector('.ip-subject-grid'), 'Panda Lab selector remains available');
    d.querySelector(`.ip-subject-card[href="#interactive/${language}"]`).click();
    await waitFor(() => d.querySelector('.ip-speaking-entry'), 'Selected language has a Speaking Club');
    d.querySelector('.ip-speaking-entry').click();
    await waitFor(() => d.querySelector('.club-panda-entry'), 'Existing Speaking Club offers Panda AI');
    assert.ok(d.querySelector('.club-mode-grid'), 'Existing peer conversation feature is preserved');
    d.querySelector('.club-panda-entry').click();
    await waitFor(() => d.querySelector('dialog.panda-call[open]'), 'Immersive teacher opens as an accessible modal');
    assert.equal(d.querySelector('.panda-call').getAttribute('dir'), language === 'ar' ? 'rtl' : 'ltr');
    assert.equal(d.querySelector('.panda-call').getAttribute('lang'), language);
    assert.equal(d.querySelector('.panda-call-clock strong').textContent, '10:00');
    assert.equal(micRequests, 0, 'Navigation must not request microphone permission');
    const video = d.querySelector('.panda-call-video');
    assert.equal(video.getAttribute('src'), '/tutor/panda-teacher.mp4');
    assert.equal(video.getAttribute('poster'), '/tutor/panda-teacher-poster.jpg');
    assert.equal(video.loop, true);
    assert.equal(video.playsInline, true);
    assert.equal(video.__testPaused, true, 'Video must be paused before actual AI audio');
    assert.ok(!video.hasAttribute('autoplay'));
    assert.equal(d.body.style.overflow, 'hidden');
    const toggle = d.querySelector('.panda-call-panel-toggle');
    if (d.querySelector('.panda-call-panel')) d.querySelector('.panda-call-panel>header button').click();
    await waitFor(() => !d.querySelector('.panda-call-panel'), 'Panel closes');
    toggle.click();
    await waitFor(() => d.querySelector('.panda-call-panel'), 'Panel opens');
    assert.equal(toggle.getAttribute('aria-expanded'), 'true');
    d.querySelector('.panda-call-panel>header button').click();
    await waitFor(() => !d.querySelector('.panda-call-panel'), 'Panel close control works');
    d.querySelector('.panda-call-start').click();
    await tick();
    await waitFor(() => d.querySelector('.panda-call.is-idle .panda-call-notice.is-error')?.textContent.includes('GEMINI_API_KEY'), 'Missing provider key is reported truthfully after the retry settles');
    assert.equal(micRequests, 0, 'Missing credentials must be reported before requesting the microphone');
    assert.equal(d.querySelector('.panda-call-clock strong').textContent, '10:00');
    assert.equal(video.__testPaused, true);
    assert.equal(d.querySelector('.panda-call').classList.contains('is-idle'), true);
    d.querySelector('.panda-call-back').click();
    await waitFor(() => !d.querySelector('.panda-call'), 'Back ends and closes the teacher');
    assert.equal(w.location.hash, `#interactive/${language}/club`);
    assert.equal(d.documentElement.classList.contains('panda-voice-open'), false);
    assert.equal(d.body.style.overflow, '');
  }
  const css = await readFile(new URL('../src/AISpeakingTeacher.css', import.meta.url), 'utf8');
  assert.ok(css.includes('object-fit:contain'), 'Original video is not cropped');
  assert.ok(css.includes('height:100dvh'), 'Call accommodates dynamic mobile viewport');
  assert.ok(css.includes('safe-area-inset-bottom'), 'Call respects device safe areas');
  assert.ok(css.includes('max-width:360px'), 'Narrow viewport rules are present');
  assert.ok(css.includes('prefers-reduced-motion'), 'Reduced motion preference is respected');
  assert.ok(css.includes('overflow:auto'), 'Long transcripts and subtitles have internal scrolling');
  assert.deepEqual(errors, []);
  // Isolated view tests use a labeled hook fixture to verify media state and
  // control wiring. They do not represent a live AI/audio integration test.
  const viewBundle = await build({
    stdin: {contents: 'import {createRoot} from "react-dom/client"; import Teacher from "./src/AISpeakingTeacher"; createRoot(document.getElementById("root")).render(<Teacher language="en"/>);', resolveDir: process.cwd(), loader: 'tsx'},
    bundle: true, write: false, format: 'iife', platform: 'browser', jsx: 'automatic', loader: {'.css': 'empty'},
    define: {'process.env.NODE_ENV': '"production"'},
    plugins: [{name: 'panda-view-state-fixture', setup(builder) {
      builder.onResolve({filter: /speaking\/usePandaCall$/}, () => ({path: 'fixture', namespace: 'panda-view-state-fixture'}));
      builder.onLoad({filter: /.*/, namespace: 'panda-view-state-fixture'}, () => ({contents: 'import {useState} from "react"; export function usePandaCall(){ const [value,setValue]=useState(window.__pandaViewFixture); window.__setPandaViewFixture=setValue; return value; }', resolveDir: process.cwd()}));
    }}],
  });
  const viewDom = new JSDOM('<div id="root"></div>', {url: 'https://panda.test/#interactive/en/club/ai', runScripts: 'outside-only', pretendToBeVisual: true});
  const view = viewDom.window, doc = view.document, events = [];
  try {
    view.HTMLElement.prototype.scrollIntoView = () => {};
    view.scrollTo = () => {};
    view.HTMLDialogElement.prototype.showModal = function () {this.open = true;};
    view.HTMLDialogElement.prototype.close = function () {this.open = false;};
    view.HTMLMediaElement.prototype.pause = function () {this.__testPaused = true;};
    view.HTMLMediaElement.prototype.play = function () {this.__testPaused = false; return Promise.resolve();};
    let fixture = {state: 'idle', session: null, remaining: 600, muted: false, level: 0, error: '', notice: '', transcript: [], pendingAudio: false, endingReason: '', start: async () => events.push('start'), end: () => events.push('end'), toggleMute: () => events.push('mute'), interrupt: () => events.push('interrupt'), resumeAudio: async () => events.push('resume'), sendText: async text => events.push(['text', text]), submitSpeech: () => events.push('submit')};
    view.__pandaViewFixture = fixture;
    view.eval(viewBundle.outputFiles[0].text);
    for (let attempt = 0; attempt < 50 && !doc.querySelector('.panda-call-video'); attempt++) await tick();
    const video = doc.querySelector('.panda-call-video');
    assert.ok(video);
    video.dispatchEvent(new view.Event('loadeddata'));
    doc.querySelector('.panda-call-start').click();
    await tick();
    assert.ok(events.includes('start'));
    const update = async change => {fixture = {...fixture, ...change}; view.__setPandaViewFixture(fixture); await tick();};
    await update({state: 'speaking', transcript: [{id: 'reply', role: 'assistant', text: 'Fixture subtitle for view testing.'}]});
    assert.equal(video.__testPaused, false, 'Speaking audio state starts the original video');
    assert.ok(doc.querySelector('.panda-call-subtitle').textContent.includes('Fixture subtitle'));
    doc.querySelector('.panda-call-main-controls>button:last-child').click();
    await tick();
    assert.equal(doc.querySelector('.panda-call-subtitle').textContent.includes('Fixture subtitle'), false, 'Subtitle toggle changes visible text');
    doc.querySelector('.panda-call-turn-control button').click();
    assert.ok(events.includes('interrupt'));
    await update({state: 'listening'});
    assert.equal(video.__testPaused, true, 'Listening immediately pauses the video');
    doc.querySelector('.panda-call-mute').click();
    assert.ok(events.includes('mute'));
    doc.querySelector('.panda-call-turn-control button').click();
    assert.ok(events.includes('submit'));
    if (!doc.querySelector('.panda-call-panel')) {doc.querySelector('.panda-call-panel-toggle').click(); await tick();}
    const input = doc.querySelector('.panda-call-compose input');
    Object.getOwnPropertyDescriptor(view.HTMLInputElement.prototype, 'value').set.call(input, 'Teach me the present perfect.');
    input.dispatchEvent(new view.Event('input', {bubbles: true}));
    await tick();
    doc.querySelector('.panda-call-compose').dispatchEvent(new view.Event('submit', {bubbles: true, cancelable: true}));
    await tick();
    assert.ok(events.some(event => Array.isArray(event) && event[0] === 'text' && event[1] === 'Teach me the present perfect.'));
    assert.equal(input.value, '');
    await update({state: 'thinking'});
    assert.equal(video.__testPaused, true, 'Thinking never animates the talking video');
    await update({state: 'speaking', pendingAudio: true});
    assert.equal(video.__testPaused, true, 'Blocked audio keeps the talking video still');
    doc.querySelector('.panda-call-resume').click();
    await tick();
    assert.ok(events.includes('resume'));
    await update({state: 'listening', pendingAudio: false});
    doc.querySelector('.panda-call-end').click();
    assert.ok(events.includes('end'));
    const startsBeforeEnd = events.filter(event => event === 'start').length;
    await update({state: 'ended', endingReason: 'timeout', remaining: 0});
    assert.equal(events.filter(event => event === 'start').length, startsBeforeEnd, 'Ended calls do not automatically restart');
    assert.equal(video.__testPaused, true, 'Ended calls stop the video');
    assert.equal(doc.querySelector('.panda-call-clock strong').textContent, '00:00');
    assert.ok(doc.querySelector('.panda-call-welcome').textContent.includes('Your practice time is complete'));
    doc.querySelector('.panda-call-start').click();
    await tick();
    assert.equal(events.filter(event => event === 'start').length, startsBeforeEnd + 1, 'Restart requires an explicit start click');
  } finally {view.close();}
  console.log('PASS AI speaking UI: Panda Lab → English/Arabic → existing club → AI; localized modal, exact paused video, 10:00 timer, panel/back controls, no premature mic permission, actual missing-provider error and cleanup. Responsive CSS checked structurally; visual/mobile/live AI require browser/device QA.');
  console.log('PASS isolated teacher view fixture: video follows speaking/listening/thinking/ended/blocked-audio states; start, mute, interrupt, send speech, typed send, subtitles, resume audio, end and explicit restart controls are wired.');
} finally {w.close();}
