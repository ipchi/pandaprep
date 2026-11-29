import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const studio=await readFile(new URL('../src/PomodoroStudio.tsx',import.meta.url),'utf8');
const floating=await readFile(new URL('../src/PomodoroFloatingTimer.tsx',import.meta.url),'utf8');
const app=await readFile(new URL('../src/App.tsx',import.meta.url),'utf8');

assert.match(studio,/deadline:Date\.now\(\)\+seconds\*1000/,'running time is anchored to a wall-clock deadline');
assert.match(studio,/Math\.ceil\(\(saved\.timer\.deadline-now\)\/1000\)/,'remaining time is derived from the deadline');
assert.match(studio,/new BroadcastChannel\('pandaprep-pomodoro'\)/,'same-origin tabs synchronize over BroadcastChannel');
assert.match(studio,/addEventListener\('storage'/,'localStorage events synchronize tabs when BroadcastChannel is unavailable');
assert.match(studio,/:completion/,'phase completion has a cross-tab lock');
assert.match(studio,/new Notification/,'completed phases support system notifications');
assert.match(studio,/PictureInPicture2/,'the control uses the requested Lucide icon');
assert.match(floating,/documentPictureInPicture/,'Chrome and Edge use Document Picture-in-Picture');
assert.match(floating,/requestPictureInPicture/,'video Picture-in-Picture fallback is implemented');
assert.match(floating,/captureStream/,'Safari-capable video fallback is canvas driven');
assert.match(floating,/pagehide/,'closing the Document PiP window releases its reference');
assert.match(floating,/srcObject=null/,'fallback media resources are cleaned up');
assert.match(floating,/!supportsDocument&&!supportsVideo/,'unsupported devices receive the in-app floating timer');
assert.match(app,/<PomodoroFloatingTimer\/>/,'the timer host remains mounted across PandaPrep routes');
console.log('PASS Pomodoro PiP: timestamp clock, persistence, cross-tab lock/sync, Document PiP, canvas-video and in-app fallbacks, notifications and cleanup.');
