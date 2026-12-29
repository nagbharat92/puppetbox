import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';
import {buildDriver,openingAt,visemeOpening} from '../src/facial/drivers.js';
import {createState,validateState,initialRegistration,character,techniques,performanceDefaults} from '../src/facial/registration.js';
import {regionFor,jawTransform} from '../src/facial/mechanisms.js';
import {buildSecondary,secondaryAt,stillPose} from '../src/facial/secondary.js';
import {loadState,saveState} from '../src/facial/storage.js';
const manifest=JSON.parse(fs.readFileSync('public/assets/audio/samples_v01.json'));
for(const meta of manifest){const sample={...meta,cues:JSON.parse(fs.readFileSync('public'+meta.base+'cues.json')).mouthCues,peaks:JSON.parse(fs.readFileSync('public'+meta.base+'waveform.json')).peaks};
 for(const driver of ['amplitude','viseme','rhythmic','hybrid'])test(`${meta.id} / ${driver}: deterministic, normalized, seeks and silence`,()=>{
  const settings={...performanceDefaults,driver},a=buildDriver(sample,settings),b=buildDriver(sample,settings);assert.deepEqual(a.frames,b.frames);
  let max=0;for(let t=0;t<sample.duration;t+=.007){const v=openingAt(a,t);assert.ok(v>=0&&v<=1);max=Math.max(max,v);assert.equal(v,openingAt(b,t));}assert.ok(max>.05);assert.equal(openingAt(a,sample.duration),0);assert.equal(openingAt(a,-1),0);
  for(const cue of sample.cues.filter(c=>c.value==='X'))assert.equal(openingAt(a,(cue.start+cue.end)/2),0);
  const times=[1.3,.3,2.1,.3,0,1.3];assert.equal(openingAt(a,times[0]),openingAt(a,times[5]));assert.equal(openingAt(a,times[1]),openingAt(a,times[3]));
 });
}
test('All cue articulation shapes map to appropriate jaw openness',()=>{assert.equal(visemeOpening.A,0);assert.equal(visemeOpening.X,0);assert.equal(visemeOpening.D,1);for(const v of Object.values(visemeOpening))assert.ok(v>=0&&v<=1);});
test('Mask types preserve source coordinates and edge cuts include chin / lower source',()=>{for(const t of techniques.filter(t=>t!=='benchmark')){const r=initialRegistration(t),region=regionFor(t,r,character);assert.equal(region.y,r.y);assert.ok(region.width>0&&region.height>0);if(['sliding','pivoting'].includes(t)){assert.equal(region.x,0);assert.equal(region.width,680);assert.equal(region.y+region.height,765);}else assert.ok(region.x>0&&region.x+region.width<680);}});
test('Translation and adjustable pivot are independent reusable mechanisms',()=>{const r=initialRegistration('sliding');assert.equal(jawTransform('sliding',r,0).y,0);assert.equal(jawTransform('mouth',r,1).y,r.translation);const p=jawTransform('pivoting',r,.5);assert.equal(p.angle,r.rotation*Math.PI/360);assert.equal(p.pivotX,r.pivotX);assert.equal(p.y,r.correction*.5);});
test('All independent registrations and driver settings persist; unsafe values are rejected',()=>{const s=createState();for(let i=0;i<techniques.length;i++){s.techniques[techniques[i]].registration.translation=20+i;s.techniques[techniques[i]].performance.frequency=3+i;}let raw;const storage={getItem:()=>raw,setItem:(_,v)=>raw=v};saveState(storage,s);assert.deepEqual(loadState(storage),s);assert.throws(()=>validateState({...s,character:'other'}));const bad=structuredClone(s);bad.techniques.mouth.registration.cavity='url(x)';assert.throws(()=>validateState(bad));});
test('Secondary motion reuses deterministic schedule; master off is exact identity',()=>{const m=manifest[0],sample={...m,cues:JSON.parse(fs.readFileSync('public'+m.base+'cues.json')).mouthCues,peaks:JSON.parse(fs.readFileSync('public'+m.base+'waveform.json')).peaks};const s=buildSecondary(sample,60);assert.deepEqual(secondaryAt(s,1,false),stillPose);assert.deepEqual(secondaryAt(s,1,true),secondaryAt(s,1,true));assert.equal('orientation' in secondaryAt(s,1,true),false);});
test('Original frontal portrait checksum remains unchanged',()=>{assert.equal(createHash('sha256').update(fs.readFileSync('public/assets/characters/bharat/talking/sprites/speech-front-REST.png')).digest('hex'),'ca7f5a799e342e95f23000b58e30fcffba9ce2f1d39b6ba8860855f6e057d186');});
