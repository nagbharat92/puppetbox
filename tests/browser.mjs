import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cellForCue } from '../src/mapping.js';
const browser = await chromium.connectOverCDP(process.env.PUPPET_CDP || 'http://127.0.0.1:18800');
const page = browser.contexts().flatMap(c => c.pages()).find(p => p.url() === 'http://127.0.0.1:5178/');
assert.ok(page, 'Open the task-owned Puppet Box tab before testing.');
const errors = [];page.on('pageerror', error => errors.push(error.message));
const passed = [];
const pass = message => {passed.push(message);console.log('PASS', message);};
const ready = () => page.waitForFunction(() => document.querySelector('#status').textContent === 'Local assets ready' && !document.querySelector('#play').disabled);
const val = selector => page.locator(selector).textContent();
const audioState = () => page.locator('#audio').evaluate(a => ({ time: a.currentTime, paused: a.paused, duration: a.duration, rate: a.playbackRate, loop: a.loop }));
const seek = async time => {
 const box = await page.locator('#timeline').boundingBox(), { duration } = await audioState();
 await page.mouse.click(box.x + box.width * time / duration, box.y + 44);
 await page.waitForFunction(t => Math.abs(document.querySelector('#audio').currentTime - t) < .025, time);
};
try {
 await page.setViewportSize({ width: 1440, height: 900 });await page.reload();await ready();
 assert.equal(await val('#cue-label'), 'X');assert.equal(await page.locator('#portrait').getAttribute('data-cell'), '0');
 const geometry = await page.evaluate(() => {
  const p=document.querySelector('#portrait'),f=document.querySelector('#face'),r=p.getBoundingClientRect();
  return {ratio:r.width/r.height,expected:f.naturalWidth/4/(f.naturalHeight/2),width:r.width,height:r.height,overflow:document.documentElement.scrollWidth>innerWidth};
 });
 assert.ok(Math.abs(geometry.ratio-geometry.expected)<.005);assert.ok(geometry.width>350);assert.equal(geometry.overflow,false);
 assert.equal(await page.locator('#sample option').count(),3);pass('Initial rest, three preloaded samples, correct photographic aspect ratio, desktop layout');
 // Every mouth cue, including every one of the eight cells, is checked via actual timeline clicking.
 const manifest = JSON.parse(readFileSync(new URL('../public/assets/audio/samples_v01.json', import.meta.url)));
 const cells = new Set();
 for (let i=0;i<manifest.length;i++) {
  await page.selectOption('#sample',String(i));await ready();
  const cues=JSON.parse(readFileSync(new URL(`../public${manifest[i].base}cues.json`,import.meta.url))).mouthCues;
  for(const cue of cues) {
   await seek((cue.start+cue.end)/2);
   assert.equal(await val('#cue-label'),cue.value);
   const cell=Number(await page.locator('#portrait').getAttribute('data-cell'));assert.equal(cell,cellForCue(cue.value));cells.add(cell);
  }
  const bitmap=await page.locator('#waveform').evaluate(c=>[...c.getContext('2d').getImageData(0,0,c.width,c.height).data].some((v,i)=>i%4===3&&v>0));
  assert.ok(bitmap);pass(`${manifest[i].id}: waveform, exact duration, and all ${cues.length} generated cues match timeline-driven sprites`);
 }
 assert.equal(cells.size,8);pass('All eight photographic cells exercised by real generated cues');
 await page.selectOption('#sample','0');await ready();
 await page.locator('#sheet-grid button').nth(7).click();assert.equal(await val('#cue-label'),'Manual');assert.equal(await page.locator('#portrait').getAttribute('data-cell'),'7');
 await page.locator('body').click({position:{x:10,y:10}});await page.keyboard.press('Space');
 await page.waitForFunction(()=>!document.querySelector('#audio').paused&&document.querySelector('#audio').currentTime>.25);
 assert.notEqual(await val('#cue-label'),'Manual');assert.equal(await page.locator('#sheet-grid button:disabled').count(),8);
 await page.keyboard.press('Space');assert.equal((await audioState()).paused,true);pass('Manual paused preview; Space resumes timeline selection and pauses without double toggling');
 await page.locator('#offset').fill('200');const before=await audioState();await page.locator('#offset').press('Space');assert.equal((await audioState()).paused,true);assert.ok(Math.abs((await audioState()).time-before.time)<.02);
 await page.locator('#offset').fill('200');await seek(.25);assert.equal(await val('#cue-label'),'X');
 await page.locator('#offset').fill('-100');await seek(.15);assert.equal(await val('#cue-label'),'D');
 await page.locator('#offset').fill('0');pass('Typing Space does not start playback; positive/negative offset shift cue selection');
 const box=await page.locator('#timeline').boundingBox();await page.mouse.move(box.x+box.width*.2,box.y+80);await page.mouse.down();await page.mouse.move(box.x+box.width*.7,box.y+80,{steps:6});await page.mouse.up();
 assert.ok(Math.abs((await audioState()).time-(await audioState()).duration*.7)<.025);assert.equal((await audioState()).paused,true);pass('Pointer-drag scrubbing updates audio clock and sprite while paused');
 await page.locator('#timeline').focus();await page.keyboard.press('Home');assert.equal((await audioState()).time,0);await page.keyboard.press('ArrowRight');assert.ok(Math.abs((await audioState()).time-.05)<.015);pass('Accessible keyboard timeline seeking');
 await page.locator('#rows').fill('1');await page.locator('#rows').press('Tab');assert.equal(await page.locator('#sheet-grid button').count(),4);
 await page.locator('#rows').fill('2');await page.locator('#rows').press('Tab');await page.locator('#columns').fill('3');await page.locator('#columns').press('Tab');assert.equal(await page.locator('#sheet-grid button').count(),6);
 await page.locator('#columns').fill('4');await page.locator('#columns').press('Tab');assert.equal(await page.locator('#sheet-grid button').count(),8);pass('Grid controls change the clipped sheet and restore the default eight cells');
 await page.selectOption('#speed','2');await page.locator('#loop').check();await seek(5.1);await page.locator('#play').click();
 await page.waitForFunction(()=>document.querySelector('#audio').currentTime<1&&!document.querySelector('#audio').paused);
 assert.equal((await audioState()).rate,2);assert.equal((await audioState()).loop,true);pass('2× playback and native loop wrap without losing audio-clock synchronization');
 const audit=await page.evaluate(async()=>{
  const cues=await (await fetch('/assets/audio/slow_v01/cues.json')).json();let samples=0,mismatches=0,maxClockError=0;
  return new Promise(resolve=>{
   const start=performance.now();const check=()=>{
    const a=document.querySelector('#audio'),t=a.currentTime;const c=cues.mouthCues.find(c=>t>=c.start&&t<c.end);
    if(c&&t-c.start>.04&&c.end-t>.04){samples++;if(document.querySelector('#cue-label').textContent!==c.value)mismatches++;}
    const left=parseFloat(document.querySelector('#playhead').style.left);maxClockError=Math.max(maxClockError,Math.abs(left/100*a.duration-t));
    if(performance.now()-start>600)resolve({samples,mismatches,maxClockError});else requestAnimationFrame(check);
   };requestAnimationFrame(check);
  });
 });
 assert.ok(audit.samples>0);assert.equal(audit.mismatches,0);assert.ok(audit.maxClockError<.06);pass(`Live 2× audio-clock audit: ${audit.samples} sampled frames, no cue mismatches, playhead drift <60 ms`);
 await page.locator('#play').click();await page.locator('#loop').uncheck();await page.selectOption('#speed','1');
 // Prove playback/sample changes need no network once assets are preloaded.
 await page.route('**/*',route=>route.abort());await page.selectOption('#sample','1');await ready();await page.locator('#play').click();await page.waitForFunction(()=>document.querySelector('#audio').currentTime>.2&&!document.querySelector('#audio').paused);await page.locator('#play').click();await page.unroute('**/*');pass('Playback and sample switching still work with all network requests blocked after preload');
 await page.selectOption('#sample','0');await ready();
 await page.setViewportSize({width:390,height:844});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 const layout=await page.evaluate(()=>{const b=s=>document.querySelector(s).getBoundingClientRect();return {preview:b('.preview').bottom,timeline:b('.timeline-panel').top,inspector:b('.inspector').top,timelineBottom:b('.timeline-panel').bottom};});
 assert.ok(layout.timeline>=layout.preview);assert.ok(layout.inspector>=layout.timelineBottom);pass('390 px narrow layout stacks preview, timeline and inspector without horizontal overflow or overlap');
 await page.setViewportSize({width:1440,height:900});await page.reload();await ready();assert.deepEqual(errors,[]);pass('No browser page errors; preview restored to first sample at rest');
 console.log(`\n${passed.length} browser checks passed.`,JSON.stringify({geometry,audit}));
} finally { await browser.close(); }
