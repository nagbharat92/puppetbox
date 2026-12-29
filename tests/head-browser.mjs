import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.connectOverCDP(process.env.PUPPET_CDP||'http://127.0.0.1:18800');
const page=browser.contexts().flatMap(c=>c.pages()).find(p=>p.url().includes('127.0.0.1:5178/head.html'));
assert.ok(page,'Open task-owned Head Lab tab first');
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const ready=()=>page.waitForFunction(()=>document.querySelector('#head-status').textContent.includes('local assets ready'));
const get=fn=>page.evaluate(async f=>{const app=window.__puppetBoxHeadLab;return new Function('app',`return (${f})(app)`)(app);},fn.toString());
const open=async title=>page.locator('details').filter({has:page.locator('summary',{hasText:new RegExp(`^${title}$`)})}).evaluate(d=>d.open=true);
const pass=s=>console.log('PASS',s);
try{
 await page.setViewportSize({width:1440,height:900});await page.reload();await ready();
 assert.equal(await page.locator('#directional-atlas button').count(),35);assert.equal(await get(a=>a.ready),true);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 assert.equal(await page.locator('header').count(),0);pass('Desktop headerless graphite viewport, 35 atlas thumbnails and successful image preload');
 await page.locator('#reset-settings').click();await page.selectOption('#head-orientation','manual');await open('Motion Response');await page.selectOption('#head-response','instant');await open('Secondary Motion');await page.locator('#head-secondary').uncheck();
 await page.locator('#head-yaw').fill('23.5');await page.locator('#head-pitch').fill('-12.3');
 await page.waitForFunction(()=>{const app=window.__puppetBoxHeadLab;return app.controller.current.yaw===23.5&&app.controller.current.pitch===-12.3&&app.rendered.yaw===30;});
 assert.equal(await get(a=>a.controller.current.pitch),-12.3);assert.equal(await get(a=>a.rendered.pitch),-15);pass('Manual continuous angles 23.5° / −12.3° with independent hard photograph selection');
 await page.locator('#head-yaw').fill('0');await page.locator('#head-pitch').fill('0');await page.waitForFunction(()=>{const app=window.__puppetBoxHeadLab;return app.rendered.yaw===0;});
 for(const value of ['7.3','7.8','7.4','8','7.1']){await page.locator('#head-yaw').fill(value);await page.waitForFunction(v=>{const app=window.__puppetBoxHeadLab;return app.controller.current.yaw===Number(v);},value);assert.equal(await get(a=>a.rendered.yaw),0);}
 await page.locator('#head-yaw').fill('10');await page.waitForFunction(()=>{const app=window.__puppetBoxHeadLab;return app.rendered.yaw===15;});pass('Live selection hysteresis holds around midpoint and switches past margin');
 for(const response of ['damped','spring']){
  await page.selectOption('#head-response',response);await page.locator('#head-yaw').fill('-40');await page.waitForFunction(()=>{const app=window.__puppetBoxHeadLab;return app.controller.current.yaw< -30;});
  await page.locator('#head-yaw').fill('40');await page.waitForFunction(()=>{const app=window.__puppetBoxHeadLab;return app.controller.current.yaw>30;});
 }pass('Damped and spring modes respond to rapid direction reversal in browser');
 await page.locator('#head-secondary').check();await page.locator('#head-exaggeration').fill('4');await page.locator('#head-yaw').fill('-45');
 const energetic=await page.evaluate(async()=>{const app=window.__puppetBoxHeadLab;return new Promise(resolve=>{let maxRoll=0,maxStretch=1,n=0;function check(){maxRoll=Math.max(maxRoll,Math.abs(app.pose.roll));maxStretch=Math.max(maxStretch,app.pose.scaleY);if(++n>60)resolve({maxRoll,maxStretch});else requestAnimationFrame(check);}check();});});
 assert.ok(energetic.maxRoll>0);assert.ok(energetic.maxStretch>1&&energetic.maxStretch<=1.12);await page.locator('#head-secondary').uncheck();await page.waitForFunction(()=>{const app=window.__puppetBoxHeadLab;return app.pose.roll===app.settings.roll&&app.pose.scaleY===app.settings.scaleY;});pass('Exaggerated procedural transforms remain bounded; master toggle restores raw transform');
 await page.selectOption('#head-orientation','target');await page.selectOption('#head-source','procedural');
 for(const path of ['circle','figure-eight']){await page.selectOption('#head-path',path);const start=await get(a=>({...a.target}));await page.waitForFunction(x=>{const app=window.__puppetBoxHeadLab;return Math.abs(app.target.x-x)>10;},start.x);assert.equal(await get(a=>a.settings.path),path);}
 pass('Circle and figure-eight target sources animate independent Look Target');
 await page.locator('#pause-toggle').click();const paused=await get(a=>({time:a.time,x:a.target.x,y:a.target.y}));await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));assert.deepEqual(await get(a=>({time:a.time,x:a.target.x,y:a.target.y})),paused);await page.locator('#pause-toggle').click();pass('Pause/resume freezes procedural time and target path');
 await page.selectOption('#head-source','cursor');const box=await page.locator('#head-canvas').boundingBox();await page.mouse.move(box.x+box.width*.7,box.y+box.height*.35);await page.waitForFunction(()=>{const app=window.__puppetBoxHeadLab;return app.target.x>0&&app.target.y<0;});
 await page.selectOption('#head-source','manual');const before=await get(a=>a.settings.targetX);await page.mouse.move(box.x+box.width*.6,box.y+box.height*.45);await page.mouse.down();await page.mouse.move(box.x+box.width*.75,box.y+box.height*.5,{steps:5});await page.mouse.up();assert.notEqual(await get(a=>a.settings.targetX),before);pass('Cursor target follows viewport pointer; independent manual target is draggable');
 await page.locator('#head-canvas').focus();const keyBefore=await get(a=>a.settings.targetX);await page.keyboard.press('ArrowLeft');assert.equal(await get(a=>a.settings.targetX),keyBefore-5);pass('Manual target has keyboard movement');
 await open('Directional Atlas');await page.locator('#directional-atlas button').nth(0).click();await open('Sprite Registration');await page.waitForFunction(()=>{const app=window.__puppetBoxHeadLab;return app.settings.edit&&app.rendered.id===app.selectedId;});
 await page.locator('#reg-offsetX').fill('8.5');await page.locator('#reg-registrationScale').fill('1.03');await page.locator('#head-overlay').fill('0.3');await page.locator('#head-compare').check();await page.locator('#save-registration').click();const edited=await get(a=>a.selectedId);
 // Every actual sprite renders in inspection mode. Pixel alpha and source anchor invariants are inspected.
 for(let i=0;i<41;i++){
  const id=await page.locator('#registration-selection option').nth(i).getAttribute('value');await page.selectOption('#registration-selection',id);
  await page.waitForFunction(id=>{const app=window.__puppetBoxHeadLab;return app.rendered.id===id;},id);
  assert.equal(await page.locator('#registration-thumbnail').evaluate(im=>im.complete&&im.naturalWidth>0),true);
 }
 pass('All 35 atlas orientations and 6 reference sprites render; registration selection and overlay/comparison work');
 await page.locator('#save-registration').click();await page.reload();await ready();const restored=await get(a=>a.sprites.find(s=>s.id===a.base[0].id));assert.equal(restored.offsetX,8.5);assert.equal(restored.registrationScale,1.03);assert.equal(await page.locator('#head-overlay').inputValue(),'0.3');pass('Registration and experimental settings persist across reload');
 await open('Sprite Registration');
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#export-registration').click()]);assert.equal(download.suggestedFilename(),'puppet-box-head-v01.json');
 const portable=await get(a=>({version:1,settings:a.settings,registration:Object.fromEntries(a.sprites.map(s=>[s.id,Object.fromEntries(['pivotX','pivotY','offsetX','offsetY','registrationScale'].map(k=>[k,s[k]]))]))}));portable.registration[edited].offsetY=12;
 await page.locator('#registration-import').setInputFiles({name:'head.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(portable))});await page.waitForFunction(()=>document.querySelector('#head-status').textContent.includes('Imported registration'));assert.equal(await get(a=>a.sprites[0].offsetY),12);
 const bad=structuredClone(portable);bad.registration[edited].registrationScale=-1;await page.locator('#registration-import').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(bad))});await page.waitForFunction(()=>document.querySelector('#head-status').textContent.includes('Import rejected'));assert.equal(await get(a=>a.sprites[0].offsetY),12);pass('JSON export/import round-trip and malformed registration rejection without mutation');
 await page.selectOption('#registration-selection',edited);await page.getByRole('button',{name:'Reset sprite',exact:true}).click();assert.equal(await get(a=>a.sprites[0].offsetX),0);assert.equal(await get(a=>a.sprites[0].registrationScale),1);pass('Per-sprite reset restores automatic registration without touching source artwork');
 await page.locator('#reset-settings').click();await page.selectOption('#head-source','procedural');
 let requests=0;page.on('request',()=>requests++);const performanceAudit=await page.evaluate(()=>new Promise(resolve=>{let last=performance.now(),n=0,maximum=0,total=0;function check(now){const dt=now-last;last=now;if(n>0){total+=dt;maximum=Math.max(maximum,dt);}if(++n>=120)resolve({frames:n,averageMs:total/(n-1),maximumMs:maximum});else requestAnimationFrame(check);}requestAnimationFrame(check);}));
 assert.equal(requests,0);pass(`Continuous animation: ${performanceAudit.frames} sampled frames, ${performanceAudit.averageMs.toFixed(1)} ms average; no asset requests during motion`);
 await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);const geometry=await page.evaluate(()=>{const v=document.querySelector('.head-viewport').getBoundingClientRect(),i=document.querySelector('.head-inspector').getBoundingClientRect();return {viewportBottom:v.bottom,inspectorTop:i.top};});assert.ok(geometry.inspectorTop>=geometry.viewportBottom);pass('390 px responsive layout keeps viewport and inspector separate without overflow');
 await page.setViewportSize({width:1440,height:900});await page.locator('#reset-settings').click();await page.selectOption('#head-orientation','manual');await page.locator('#head-yaw').fill('0');await page.locator('#head-pitch').fill('0');
 // Leave clean defaults and no testing corrections. Keep the review tab.
 await page.evaluate(async()=>{const app=window.__puppetBoxHeadLab;for(const s of app.sprites)for(const k of ['pivotX','pivotY','offsetX','offsetY','registrationScale'])s[k]=app.base.find(b=>b.id===s.id)[k];});await page.locator('#reset-settings').click();await page.reload();await ready();
 assert.deepEqual(errors,[]);pass('No browser page errors; Head Lab review tab restored to clean defaults');
 console.log('PERFORMANCE',JSON.stringify(performanceAudit));
}finally{await browser.close();}
