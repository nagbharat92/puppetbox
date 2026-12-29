import '../demo-navigation.js';
import './style.css';
import {defaults,clamp,LookTarget,updateTarget,lookAngles,HeadController,selectSprite} from './controller.js';
import {PhotographicRenderer} from './renderer.js';
import {STORAGE_KEY,registrationKeys,validateDocument,snapshot} from './storage.js';
const $=id=>document.getElementById(id);
export const app={settings:{...defaults},sprites:[],base:[],controller:new HeadController(),target:new LookTarget(),rendered:null,selectedId:'head-y+0-p+0',ready:false,time:0};
// Read-only handle to the active lab instance for local experiment inspection and tests.
Object.defineProperty(window,'__puppetBoxHeadLab',{value:app,configurable:true});
let renderer,primary=[],cursor=null,previous=0,origin={x:0,y:0},lastDisplay=0,dragging=false,storeTimer,viewZoom=1;
const status=(text,error=false)=>{$('head-status').textContent=text;$('head-status').dataset.error=String(error);};
function save(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(snapshot(app.settings,app.sprites)));}catch(error){status(`Could not save locally: ${error.message}. Export JSON to keep changes.`,true);}}
function scheduleSave(){clearTimeout(storeTimer);storeTimer=setTimeout(save,160);}
function section(name,open=false){const el=document.createElement('details');el.open=open;const summary=document.createElement('summary');summary.textContent=name;el.append(summary);$('head-sections').append(el);return el;}
const controls=new Map();
function number(parent,key,label,min,max,step=1,tip=''){
 const row=document.createElement('div');row.className='head-control';const lab=document.createElement('label');lab.htmlFor=`head-${key}`;lab.textContent=label;lab.title=tip||label;
 const input=document.createElement('input');input.id=`head-${key}`;input.type='number';input.min=min;input.max=max;input.step=step;input.value=app.settings[key];input.title=tip||label;
 input.addEventListener('input',()=>{if(input.value===''||!Number.isFinite(input.valueAsNumber))return;app.settings[key]=clamp(input.valueAsNumber,min,max);scheduleSave();});
 input.addEventListener('change',()=>input.value=app.settings[key]);input.addEventListener('dblclick',()=>{app.settings[key]=defaults[key];input.value=defaults[key];scheduleSave();});
 row.append(lab,input);parent.append(row);controls.set(key,input);return input;
}
function select(parent,key,label,options,tip=''){
 const row=document.createElement('div');row.className='head-control';const lab=document.createElement('label');lab.textContent=label;lab.htmlFor=`head-${key}`;lab.title=tip||label;
 const input=document.createElement('select');input.id=`head-${key}`;for(const [value,text] of options){const o=new Option(text,value);input.append(o);}input.value=app.settings[key];input.title=tip||label;
 input.addEventListener('change',()=>{app.settings[key]=input.value;if(key==='orientation')app.settings.edit=false;refresh();scheduleSave();});row.append(lab,input);parent.append(row);controls.set(key,input);return input;
}
function toggle(parent,key,label,tip=''){
 const row=document.createElement('div');row.className='head-control';const lab=document.createElement('label');lab.textContent=label;lab.htmlFor=`head-${key}`;lab.title=tip||label;const input=document.createElement('input');input.type='checkbox';input.id=`head-${key}`;input.checked=app.settings[key];input.setAttribute('role','switch');input.addEventListener('change',()=>{app.settings[key]=input.checked;refresh();scheduleSave();});row.append(lab,input);parent.append(row);controls.set(key,input);return input;
}
function button(parent,text,handler,id){const b=document.createElement('button');b.textContent=text;if(id)b.id=id;b.addEventListener('click',handler);parent.append(b);return b;}
function hint(parent,text){const p=document.createElement('p');p.className='hint';p.textContent=text;parent.append(p);}
function refresh(){
 for(const [key,input] of controls)if(document.activeElement!==input){if(input.type==='checkbox')input.checked=app.settings[key];else input.value=app.settings[key];}
 for(const key of ['yaw','pitch'])controls.get(key).disabled=app.settings.orientation!=='manual';
 controls.get('responseSpeed').disabled=app.settings.response!=='damped';for(const key of ['stiffness','damping'])controls.get(key).disabled=app.settings.response!=='spring';
 for(const key of ['path','pathSpeed','extentX','extentY'])controls.get(key).disabled=app.settings.source!=='procedural';
 for(const key of ['targetX','targetY'])controls.get(key).disabled=app.settings.source!=='manual';
 for(const [id,key] of [['grid-toggle','grid'],['pivot-toggle','pivot'],['target-toggle','targetVisible'],['pause-toggle','paused']])$(id).setAttribute('aria-pressed',String(app.settings[key]));
 $('pause-toggle').textContent=app.settings.paused?'Resume':'Pause';
 if($('registration-selection')){refreshRegistration();$('comparison-selection').value=app.settings.compareId||'head-y+15-p+0';}
}
function inspect(id){app.selectedId=id;$('registration-section').open=true;app.settings.edit=true;app.settings.pivot=true;refresh();scheduleSave();}
function refreshRegistration(){
 const s=app.sprites.find(s=>s.id===app.selectedId);$('registration-selection').value=s.id;
 $('registration-thumbnail').src=s.image;$('registration-name').textContent=`${s.reference?'Reference':'Atlas'} · yaw ${s.yaw}° · pitch ${s.pitch}°\n${s.width} × ${s.height} source pixels${s.neckClipped?' · neck edge clipped':''}`;
 for(const key of registrationKeys){const input=$(`reg-${key}`);if(document.activeElement!==input)input.value=s[key];input.max=key==='pivotX'?s.width:key==='pivotY'?s.height:key==='registrationScale'?3:1000;}
}
function build(){
 const orientation=section('Orientation',true);
 select(orientation,'orientation','Head control',[['target','Look Target'],['manual','Manual orientation']]);
 number(orientation,'yaw','Yaw',-90,90,.1,'Continuous requested yaw in degrees. Positive looks image-right.');number(orientation,'pitch','Pitch',-60,60,.1,'Negative looks up; positive looks down. Photographs stop at ±30°.');number(orientation,'roll','Roll',-45,45,.1,'Continuous clockwise rotation around the registered neck pivot.');
 for(const [key,label,min,max,step] of [['x','Position X',-400,400,1],['y','Position Y',-300,300,1],['scaleX','Scale X',.5,1.5,.01],['scaleY','Scale Y',.5,1.5,.01]])number(orientation,key,label,min,max,step,'Procedural transform, independent of photographic orientation.');
 const look=section('Look Target',true);
 select(look,'source','Target source',[['manual','Manual'],['cursor','Cursor'],['procedural','Procedural']]);
 number(look,'targetX','Target X',-1000,1000,1,'Scene pixels relative to the fixed neck origin. X right. Drag anywhere in the viewport in Manual target mode.');number(look,'targetY','Target Y',-1000,1000,1,'Scene pixels relative to the neck origin. Y down.');
 number(look,'influence','Tracking influence',0,1,.05,'0 ignores target angles; 1 fully tracks.');number(look,'rangeYaw','Horizontal range',0,60,1,'Maximum yaw at the spatial mapping limits. Degrees.');number(look,'rangePitch','Vertical range',0,45,1,'Maximum pitch at the spatial mapping limits. Degrees.');number(look,'sensitivity','Target sensitivity',.1,3,.1,'Angle = clamp(target / spatial extent × sensitivity, −1, 1) × range × influence.');
 select(look,'path','Path',[['circle','Circle'],['figure-eight','Figure-eight']]);number(look,'pathSpeed','Path speed',.05,2,.05,'Cycles per second. Animation time freezes when paused.');number(look,'extentX','Horizontal extent',0,500,5,'Scene pixels from the path center.');number(look,'extentY','Vertical extent',0,350,5,'Scene pixels from the path center.');
 const targetReadout=document.createElement('div');targetReadout.id='target-readout';targetReadout.className='angle-readout';look.append(targetReadout);
 hint(look,'Mapping: ±300 px → horizontal range; ±220 px → vertical range. The target stays independent of head position and scale.');
 const response=section('Motion Response');
 select(response,'response','Response mode',[['instant','Instant'],['damped','Damped'],['spring','Spring']]);number(response,'responseSpeed','Response speed',1,30,.5,'Damped convergence rate per second. Higher responds faster.');number(response,'stiffness','Spring stiffness',10,300,5,'Spring restoring force. Higher gives a faster, tighter response.');number(response,'damping','Spring damping',1,40,.5,'Velocity damping. Low values overshoot; high values settle without oscillation.');number(response,'hysteresis','Switch hysteresis',0,7,.5,'Degree margin past an orientation midpoint before switching. Zero selects the nearest sprite immediately.');
 const secondary=section('Secondary Motion');toggle(secondary,'secondary','Secondary motion','Master A/B comparison: disabled means raw hard switching with no secondary transforms.');
 for(const [key,label,tip] of [['lean','Turn lean','Roll from horizontal angular velocity.'],['bounce','Vertical bounce','Lift proportional to movement energy.'],['anticipation','Anticipation','Short opposing transform for deliberate manual changes, not cursor or procedural tracking.'],['followThrough','Follow-through','Low-pass residual roll and displacement after a turn.'],['squash','Squash and stretch','Subtle bounded reciprocal scale response to movement energy.'],['variation','Variation','Seeded, smoothly varying gesture amplitude, never per-frame random jitter.'],['idle','Idle motion','Slow, subtle continuous roll and vertical breathing.']])number(secondary,key,label,0,3,.1,`${tip} Zero disables this effect.`);
 number(secondary,'exaggeration','Global exaggeration',0,4,.1,'Multiplies all secondary motion. Future reusable speech-performance intensity parameter.');button(secondary,'Reset secondary motion',()=>{for(const k of ['secondary','lean','bounce','anticipation','followThrough','squash','variation','idle','exaggeration'])app.settings[k]=defaults[k];refresh();scheduleSave();});
 const atlas=section('Directional Atlas',true);const readout=document.createElement('div');readout.id='angle-readout';readout.className='angle-readout';atlas.append(readout);
 const grid=document.createElement('div');grid.className='atlas';grid.id='directional-atlas';
 primary.forEach(s=>{const b=button(grid,'',()=>inspect(s.id));b.title=`Inspect yaw ${s.yaw}°, pitch ${s.pitch}°`;b.setAttribute('aria-label',b.title);b.dataset.id=s.id;b.setAttribute('aria-pressed','false');const img=document.createElement('img');img.src=s.image;img.alt='';b.append(img);});atlas.append(grid);
 hint(atlas,'Rows: pitch −30, −15, 0, +15, +30°. Columns: yaw −45…+45°. Click a sprite to enter registration inspection.');
 const reg=section('Sprite Registration');reg.id='registration-section';
 const selection=document.createElement('select');selection.id='registration-selection';selection.setAttribute('aria-label','Registration sprite');app.sprites.forEach(s=>selection.append(new Option(`${s.reference?'Reference':'Atlas'} · yaw ${s.yaw}° · pitch ${s.pitch}°${s.id==='reference-neutral'?' · standalone':''}`,s.id)));selection.addEventListener('change',()=>inspect(selection.value));reg.append(selection);
 const preview=document.createElement('div');preview.className='registration-preview';preview.innerHTML='<img id="registration-thumbnail" alt="Selected registration sprite"><span id="registration-name"></span>';reg.append(preview);
 toggle(reg,'edit','Registration inspection','Freeze photographic pose and secondary motion for anatomical editing. Turn off to return to live performance.');
 for(const [key,label,min,max,step] of [['pivotX','Neck pivot X',0,10000,.5],['pivotY','Neck pivot Y',0,10000,.5],['offsetX','Registration X',-1000,1000,.5],['offsetY','Registration Y',-1000,1000,.5],['registrationScale','Registration scale',.1,3,.005]]){
  const row=document.createElement('div');row.className='head-control';const labelEl=document.createElement('label');labelEl.textContent=label;labelEl.htmlFor=`reg-${key}`;labelEl.title='Non-destructive correction in crop-local source pixels. Scale is uniform.';
  const input=document.createElement('input');input.type='number';input.id=`reg-${key}`;input.min=min;input.max=max;input.step=step;input.addEventListener('input',()=>{if(input.value===''||!Number.isFinite(input.valueAsNumber))return;const s=app.sprites.find(s=>s.id===app.selectedId);s[key]=clamp(input.valueAsNumber,min,Number(input.max));app.settings.edit=true;scheduleSave();});input.addEventListener('change',()=>{refreshRegistration();refresh();});row.append(labelEl,input);reg.append(row);
 }
 select(reg,'referenceId','Neutral reference',[['reference-neutral','Standalone neutral'],['head-y+0-p+0','Atlas neutral'],['reference-p+0','Vertical neutral']],'Reference overlay remains an editing-only aid.');
 number(reg,'overlay','Neutral overlay opacity',0,1,.05,'Editing aid only, never used during animation. 0 hides the neutral reference.');toggle(reg,'compare','Adjacent comparison','Show a second registered sprite alongside the inspected head at the same scale.');
 const comp=document.createElement('select');comp.id='comparison-selection';comp.setAttribute('aria-label','Comparison sprite');app.sprites.forEach(s=>comp.append(new Option(`${s.reference?'Reference':'Atlas'} ${s.yaw}°, ${s.pitch}°`,s.id)));comp.value=app.settings.compareId||'head-y+15-p+0';comp.addEventListener('change',()=>{app.settings.compareId=comp.value;scheduleSave();});reg.append(comp);
 const actions=document.createElement('div');actions.className='registration-actions';
 button(actions,'Previous',()=>{const i=app.sprites.findIndex(s=>s.id===app.selectedId);inspect(app.sprites[(i+app.sprites.length-1)%app.sprites.length].id);});button(actions,'Next',()=>{const i=app.sprites.findIndex(s=>s.id===app.selectedId);inspect(app.sprites[(i+1)%app.sprites.length].id);});
 button(actions,'Reset sprite',()=>{const s=app.sprites.find(s=>s.id===app.selectedId),base=app.base.find(s=>s.id===app.selectedId);for(const k of registrationKeys)s[k]=base[k];refreshRegistration();save();});
 button(actions,'Save registration',()=>{save();status('Registration and settings saved locally.');},'save-registration');button(actions,'Restore saved',()=>{try{const raw=localStorage.getItem(STORAGE_KEY);if(!raw)throw new Error('No saved experiment');apply(validateDocument(JSON.parse(raw),app.base));status('Restored saved experiment.');}catch(error){status(error.message,true);}},'restore-registration');
 button(actions,'Export JSON',()=>{save();const blob=new Blob([JSON.stringify(snapshot(app.settings,app.sprites),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='puppet-box-head-v01.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},'export-registration');
 const file=document.createElement('input');file.type='file';file.accept='.json,application/json';file.id='registration-import';file.hidden=true;file.addEventListener('change',async()=>{try{if(!file.files[0])return;const doc=validateDocument(JSON.parse(await file.files[0].text()),app.base);apply(doc);save();status('Imported registration and experimental settings.');}catch(error){status(`Import rejected: ${error.message}. Existing settings are unchanged.`,true);}finally{file.value='';}});button(actions,'Import JSON',()=>file.click(),'import-registration');reg.append(actions,file);
 hint(reg,'Corrections auto-save locally. Export JSON for portability. In inspection mode, Shift-click the neck base to place its pivot. Original PNG pixels never change.');
 const view=section('Viewport Guides');toggle(view,'direction','Target direction line');toggle(view,'guides','Registration guides');number(view,'zoom','View scale',.2,1.3,.05,'Display-only zoom. Does not change head controller scale or registration.');
 const limits=section('Asset Notes');hint(limits,'Orientation labels are nominal, not measured. Several front views are near-duplicates. Glasses, face proportions and pitch strength vary across photographs. Horizontal sheets include necks clipped by their bottom edge. Registration cannot repair these photographic differences.');
 refresh();
}
function apply(doc){Object.assign(app.settings,doc.settings);for(const s of app.sprites)Object.assign(s,doc.registration[s.id]??Object.fromEntries(registrationKeys.map(k=>[k,app.base.find(b=>b.id===s.id)[k]])));if(controls.size)refresh();}
export function advance(dt){
 const s=app.settings;if(!s.paused)app.time+=dt;updateTarget(app.target,s,app.time,cursor);
 const angles=s.orientation==='target'?lookAngles(app.target,s):{yaw:s.yaw,pitch:s.pitch};
 const desired={...angles,roll:s.roll,x:s.x,y:s.y,scaleX:s.scaleX,scaleY:s.scaleY};
 if(!s.paused)app.pose=app.controller.update(desired,s,dt,app.time,s.orientation==='manual');
 app.pose??={...app.controller.current};
 app.rendered=s.edit?app.sprites.find(p=>p.id===app.selectedId):selectSprite(primary,app.controller.current.yaw,app.controller.current.pitch,app.rendered?.reference?null:app.rendered,s.hysteresis);
 return app.pose;
}
function frame(now){
 const dt=previous?Math.min((now-previous)/1000,.05):1/60;previous=now;
 if(app.ready){
  const s=app.settings,canvas=$('head-canvas');origin={x:canvas.clientWidth*.5,y:canvas.clientHeight*.74};viewZoom=s.zoom*Math.min(canvas.clientHeight*.68/704,canvas.clientWidth*.65/460,1);advance(dt);
  const neutral=app.sprites.find(p=>p.id===s.referenceId)||app.sprites.find(p=>p.id==='reference-neutral'),comparison=app.sprites.find(p=>p.id===(s.compareId||'head-y+15-p+0'));
  renderer.render(app.rendered,s.edit?{roll:0,x:0,y:0,scaleX:1,scaleY:1}:app.pose,{...s,zoom:viewZoom},origin,app.target,neutral,comparison);
  if(now-lastDisplay>90){
   lastDisplay=now;$('target-readout').textContent=`Live target  ${app.target.x.toFixed(1)} px X · ${app.target.y.toFixed(1)} px Y`;const d=app.controller.desired,c=app.controller.current,p=app.rendered;
   $('angle-readout').textContent=`Requested  ${d.yaw.toFixed(1)}° yaw · ${d.pitch.toFixed(1)}° pitch\nController  ${c.yaw.toFixed(1)}° yaw · ${c.pitch.toFixed(1)}° pitch\nPhotograph  ${p.yaw}° yaw · ${p.pitch}° pitch${s.edit?' · inspection':''}`;
   for(const b of $('directional-atlas').children){b.setAttribute('aria-pressed',String(b.dataset.id===p.id));b.dataset.inspected=String(s.edit&&b.dataset.id===app.selectedId);}
  }
 }
 requestAnimationFrame(frame);
}
const canvas=$('head-canvas');canvas.tabIndex=0;canvas.addEventListener('keydown',event=>{if(app.settings.source!=='manual'||app.settings.edit)return;const step=event.shiftKey?25:5;if(event.key==='ArrowLeft')app.settings.targetX-=step;else if(event.key==='ArrowRight')app.settings.targetX+=step;else if(event.key==='ArrowUp')app.settings.targetY-=step;else if(event.key==='ArrowDown')app.settings.targetY+=step;else return;event.preventDefault();app.settings.targetX=clamp(app.settings.targetX,-1000,1000);app.settings.targetY=clamp(app.settings.targetY,-1000,1000);refresh();scheduleSave();});
function point(event){const rect=canvas.getBoundingClientRect();return {x:(event.clientX-rect.left-origin.x)/viewZoom,y:(event.clientY-rect.top-origin.y)/viewZoom};}
function move(event){cursor=point(event);if(dragging&&app.settings.source==='manual'){app.settings.targetX=clamp(cursor.x,-1000,1000);app.settings.targetY=clamp(cursor.y,-1000,1000);refresh();scheduleSave();}}
canvas.addEventListener('pointerdown',event=>{
 if(!app.ready||event.button!==0)return;
 if(app.settings.edit&&event.shiftKey){const s=app.rendered,p=point(event);s.pivotX=clamp(s.pivotX+s.offsetX-p.x/s.registrationScale,0,s.width);s.pivotY=clamp(s.pivotY+s.offsetY-p.y/s.registrationScale,0,s.height);refreshRegistration();scheduleSave();return;}
 if(app.settings.source==='manual'&&app.settings.orientation==='target'&&!app.settings.edit){dragging=true;canvas.setPointerCapture(event.pointerId);move(event);}
});canvas.addEventListener('pointermove',move);for(const e of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(e,()=>dragging=false);
for(const [id,key] of [['grid-toggle','grid'],['pivot-toggle','pivot'],['target-toggle','targetVisible'],['pause-toggle','paused']])$(id).addEventListener('click',()=>{app.settings[key]=!app.settings[key];refresh();scheduleSave();});
$('reset-view').addEventListener('click',()=>{app.settings.zoom=defaults.zoom;refresh();scheduleSave();});
$('reset-settings').addEventListener('click',()=>{Object.assign(app.settings,defaults);app.controller=new HeadController();app.time=0;refresh();save();status('Experimental defaults restored; registration kept.');});
$('copy-attributes').addEventListener('click',async()=>{try{const doc=snapshot(app.settings,app.sprites);await navigator.clipboard.writeText(`Puppet Box · Head Lab V01\nAngles: yaw ${app.controller.current.yaw.toFixed(1)}°, pitch ${app.controller.current.pitch.toFixed(1)}°\nRendered: ${app.rendered.id}\nMapping: target X / 300, target Y / 220, sensitivity × range × influence\n\n${JSON.stringify(doc,null,2)}`);status('Attributes copied, including portable settings and registration.');}catch(error){status(`Clipboard failed: ${error.message}. Export JSON instead.`,true);}});
async function init(){
 try{
  const response=await fetch('/assets/characters/bharat/head/atlas.json');if(!response.ok)throw new Error(`Atlas ${response.status}`);const manifest=await response.json();app.base=manifest.sprites;app.sprites=structuredClone(app.base);primary=app.sprites.filter(s=>!s.reference);
  try{const raw=localStorage.getItem(STORAGE_KEY);if(raw)apply(validateDocument(JSON.parse(raw),app.base));else if(matchMedia('(prefers-reduced-motion: reduce)').matches){app.settings.secondary=false;app.settings.response='instant';}}catch(error){status(`Saved experiment could not load: ${error.message}. Defaults loaded.`,true);}
  renderer=new PhotographicRenderer(canvas,app.sprites);build();await renderer.preload();app.ready=true;status('35 atlas orientations · 6 references · local assets ready');
 }catch(error){status(`Head Lab could not load: ${error.message}. Reload to retry.`,true);button($('head-inspector'),'Reload assets',()=>location.reload());}
}
requestAnimationFrame(frame);init();
addEventListener('pagehide',()=>{if(app.ready)save();});
