import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';
import {readFile} from 'node:fs/promises';
const token='pp_'+'a'.repeat(64);
const result=await build({stdin:{contents:`import React from 'react';import {createRoot} from 'react-dom/client';import Protection from './src/ContentProtection';function Fixture(){const [active,setActive]=React.useState(true);window.setProtection=setActive;return <Protection active={active}><p id="protected-copy">Private lesson</p><input id="answer" aria-label="Your answer"/><button id="action" onClick={()=>window.clicked=true}>Answer</button></Protection>}createRoot(document.getElementById('root')).render(<Fixture/>);`,resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,format:'iife',platform:'browser',loader:{'.css':'empty'},define:{'process.env.NODE_ENV':'"production"'}});
const dom=new JSDOM('<!doctype html><div id="root"></div>',{url:'https://panda.test',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
w.structuredClone=structuredClone;w.localStorage.setItem('pandaprep-session',token);
w.fetch=async path=>Response.json(String(path).endsWith('content/session')?{grant:'server-signed-grant',expiresAt:Date.now()+120000,watermark:{user:'opaque-user',session:'opaque-session',issuedAt:new Date().toISOString()}}:{questions:[]});
w.eval(result.outputFiles[0].text);
async function until(check){for(let i=0;i<100;i++){if(check())return;await new Promise(resolve=>setTimeout(resolve,10))}assert.fail('UI did not reach expected state')}
await until(()=>w.document.querySelector('#protected-copy')&&w.document.querySelector('[data-testid="content-watermark"]'));
const text=w.document.querySelector('#protected-copy'),input=w.document.querySelector('#answer');
const event=(node,type)=>{const e=new w.Event(type,{bubbles:true,cancelable:true});node.dispatchEvent(e);return e.defaultPrevented};
for(const name of ['copy','cut','dragstart','contextmenu'])assert.equal(event(text,name),true,name+' is restricted on lesson text');
for(const name of ['copy','cut','contextmenu','paste'])assert.equal(event(input,name),false,name+' remains usable in answer fields');
for(const key of ['s','p']){const e=new w.KeyboardEvent('keydown',{key,ctrlKey:true,bubbles:true,cancelable:true});input.dispatchEvent(e);assert.ok(e.defaultPrevented)}
const paste=new w.KeyboardEvent('keydown',{key:'v',ctrlKey:true,bubbles:true,cancelable:true});input.dispatchEvent(paste);assert.equal(paste.defaultPrevented,false);
w.document.querySelector('#action').click();assert.equal(w.clicked,true);
assert.equal(w.document.querySelector('[data-testid="content-watermark"]').getAttribute('aria-hidden'),'true');
assert.equal(w.document.querySelectorAll('[data-testid="content-watermark"] span').length,36);
assert.ok(w.document.documentElement.classList.contains('pp-protected-page'));
w.setProtection(false);await until(()=>!w.document.documentElement.classList.contains('pp-protected-page'));
assert.equal(event(w.document.querySelector('#protected-copy'),'copy'),false,'free pages do not retain listeners');
assert.equal(w.document.querySelector('[data-testid="content-watermark"]'),null);
const css=await readFile('src/ContentProtection.css','utf8');assert.match(css,/@media print/);assert.match(css,/pp-protected-page body\{display:none!important\}/);
dom.window.close();console.log('PASS protected UI: scoped clipboard/drag/context-menu and Save/Print keys, editable fields/paste/button access, watermark repetition/accessibility and navigation cleanup. Print CSS checked; native/browser rendering requires a real browser.');
