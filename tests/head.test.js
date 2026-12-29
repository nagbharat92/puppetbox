import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {defaults,coherentNoise,LookTarget,updateTarget,lookAngles,HeadController,selectSprite} from '../src/head/controller.js';
import {snapshot,validateDocument} from '../src/head/storage.js';
const manifest=JSON.parse(readFileSync(new URL('../public/assets/characters/bharat/head/atlas.json',import.meta.url)));
const sprites=manifest.sprites.filter(s=>!s.reference);
const state=(yaw=0,pitch=0)=>({yaw,pitch,roll:0,x:0,y:0,scaleX:1,scaleY:1});
test('41 sprites, 35 unique primary labels, exact source crops and anatomical pivot metadata',()=>{
 assert.equal(manifest.sprites.length,41);assert.equal(sprites.length,35);assert.equal(new Set(sprites.map(s=>`${s.yaw},${s.pitch}`)).size,35);
 for(const s of manifest.sprites){assert.ok(s.pivotX>=0&&s.pivotX<=s.width&&s.pivotY<=s.height);assert.equal(s.registrationScale>0,true);assert.ok(s.decodedRgbaSha256.length===64);}
 assert.ok(sprites.every(s=>s.registrationScale===1),'No indiscriminate bounding-box normalization');
});
test('Slow horizontal and vertical sweeps select all intended orientations',()=>{
 for(const pitch of manifest.pitchValues){let previous=null;const seen=new Set();for(let yaw=-45;yaw<=45;yaw+=.1){previous=selectSprite(sprites,yaw,pitch,previous,2);seen.add(previous.yaw);}assert.equal(seen.size,7);}
 for(const yaw of manifest.yawValues){let previous=null;const seen=new Set();for(let pitch=-30;pitch<=30;pitch+=.1){previous=selectSprite(sprites,yaw,pitch,previous,2);seen.add(previous.pitch);}assert.equal(seen.size,5);}
});
test('Hysteresis holds at midpoint, switches beyond margin and respects both axes',()=>{
 let previous=sprites.find(s=>s.yaw===0&&s.pitch===0);
 for(let i=0;i<1000;i++){previous=selectSprite(sprites,7.5+Math.sin(i)*.8,0,previous,2);assert.equal(previous.yaw,0);}
 previous=selectSprite(sprites,9.6,0,previous,2);assert.equal(previous.yaw,15);
 assert.equal(selectSprite(sprites,6.5,0,previous,2).yaw,15);assert.equal(selectSprite(sprites,5.4,0,previous,2).yaw,0);
 assert.equal(selectSprite(sprites,23.5,-22.6,null,0).yaw,30);assert.equal(selectSprite(sprites,23.5,-22.6,null,0).pitch,-30);
});
test('Target source, independent object and consistent spatial angle mapping',()=>{
 const target=new LookTarget(),s={...defaults};updateTarget(target,s,0);assert.deepEqual(lookAngles({x:300,y:-220},s),{yaw:45,pitch:-30});
 updateTarget(target,{...s,source:'procedural',pathSpeed:.5,path:'circle'},.5);assert.ok(Math.abs(target.x)<1e-9);assert.equal(target.y,150);
 updateTarget(target,{...s,source:'procedural',pathSpeed:.5,path:'figure-eight'},.25);assert.ok(Math.abs(target.y-150)<1e-9);
 updateTarget(target,{...s,source:'cursor'},1,{x:-100,y:50});assert.deepEqual({...target},{x:-100,y:50});
 assert.deepEqual(lookAngles({x:300,y:-220},{...s,influence:0}),{yaw:0,pitch:-0});
});
test('Controller keeps continuous requested yaw and applies instant, damped and spring responses',()=>{
 for(const response of ['instant','damped','spring']){const c=new HeadController(),s={...defaults,response,secondary:false};let overshoot=false;
  for(let i=0;i<240;i++){c.update(state(23.5,12.3),s,1/60,i/60);if(c.current.yaw>23.5)overshoot=true;}
  assert.ok(Math.abs(c.current.yaw-23.5)<.01);assert.equal(c.desired.yaw,23.5);if(response==='spring')assert.ok(overshoot);
 }
});
test('Damped and spring responses are frame-rate independent at 30/60/120 fps',()=>{
 for(const response of ['damped','spring']){const results=[];for(const fps of [30,60,120]){const c=new HeadController();for(let i=0;i<fps;i++)c.update(state(45,-30),{...defaults,response},1/fps,i/fps);results.push(c.current.yaw);}
 assert.ok(Math.max(...results)-Math.min(...results)<.025);
 }
});
test('Rapid target reversals and exaggerated secondary motion remain finite and bounded',()=>{
 const c=new HeadController(),s={...defaults,response:'spring',stiffness:300,damping:1,exaggeration:4,lean:3,bounce:3,followThrough:3,squash:3};
 for(let i=0;i<3000;i++){const p=c.update(state(Math.sin(i*.2)*45,Math.cos(i*.3)*30),s,1/60,i/60);for(const v of Object.values(p))assert.ok(Number.isFinite(v));assert.ok(Math.abs(p.roll)<100);assert.ok(p.scaleX>=.88&&p.scaleY<=1.12);}
});
test('Secondary master and zeroed individual controls give exact raw transformations',()=>{
 for(const settings of [{...defaults,secondary:false},{...defaults,lean:0,bounce:0,anticipation:0,followThrough:0,squash:0,variation:0,idle:0}]){const c=new HeadController();for(let i=0;i<60;i++){const p=c.update(state(45,-15),settings,1/60,i/60,true);assert.equal(p.roll,0);assert.equal(p.x,0);assert.equal(p.y,0);assert.equal(p.scaleX,1);assert.equal(p.scaleY,1);}}
});
test('Continuous cursor tracking never starts anticipation gesture; deliberate manual changes do',()=>{
 const c=new HeadController();c.update(state(45),defaults,1/60,0,false);assert.equal(c.gesture.yaw,0);
 const manual=new HeadController();manual.update(state(45),defaults,1/60,0,true);assert.equal(manual.gesture.yaw,45);
});
test('Portable settings and corrections round-trip; invalid import is rejected',()=>{
 const doc=snapshot({...defaults,yaw:23.5},manifest.sprites);doc.registration[sprites[0].id].offsetX=3.5;assert.deepEqual(validateDocument(doc,manifest.sprites),doc);
 assert.throws(()=>validateDocument({...doc,version:2},manifest.sprites));const bad=structuredClone(doc);bad.registration[sprites[0].id].registrationScale=-1;assert.throws(()=>validateDocument(bad,manifest.sprites));
 const malicious=structuredClone(doc);malicious.settings.yaw='bad';assert.throws(()=>validateDocument(malicious,manifest.sprites));
});

test('Seeded variation is reproducible and temporally coherent',()=>{for(let t=0;t<10;t+=.1){assert.equal(coherentNoise(t),coherentNoise(t));assert.ok(Math.abs(coherentNoise(t+.0001)-coherentNoise(t))<.001);assert.ok(Math.abs(coherentNoise(t))<=1);}});
