import '../demo-navigation.js';
import './style.css';
import {cellForCue} from '../mapping.js';
import {cueAt,clamp,formatTime} from '../timing.js';
import {techniques,labels,character,initialRegistration,performanceDefaults,createState} from './registration.js';
import {loadState,saveState} from './storage.js';
import {FacialRenderer} from './renderer.js';
import {buildDriver,openingAt} from './drivers.js';
import {buildSecondary,secondaryAt} from './secondary.js';
const $=id=>document.getElementById(id),audio=$('audio');
let state=createState(),restoreWarning='';try{state=loadState(localStorage);}catch(e){restoreWarning=`Saved settings rejected: ${e.message}. Defaults loaded.`;}
export const app={state,audio,ready:false,samples:[],sample:null,sprites:[],opening:0,registration:false,manual:0,rendered:null,speechTime:0};
Object.defineProperty(window,'__puppetBoxFacialLab',{value:app,configurable:true});
let renderer,driver,secondary,loadSequence=0;
const active=()=>state.techniques[state.technique];
const status=(s,error=false)=>{$('head-status').textContent=s;$('head-status').dataset.error=String(error);};
function save(){try{state.audio.speed=audio.playbackRate;state.audio.loop=audio.loop;saveState(localStorage,state);}catch(e){status(`Local save failed: ${e.message}. Use Copy Attributes to retain settings.`,true);}}
function compile(){if(app.sample){driver=buildDriver(app.sample,active().performance);secondary=buildSecondary(app.sample,active().performance.motionStrength);}save();}
function section(name,parent=$('head-sections'),open=true){const d=document.createElement('details');d.open=open;d.innerHTML='<summary></summary>';d.firstChild.textContent=name;parent.append(d);return d;}
function hint(parent,text){const p=document.createElement('p');p.className='hint';p.textContent=text;parent.append(p);}
function button(parent,text,fn,id){const b=document.createElement('button');b.textContent=text;if(id)b.id=id;b.onclick=fn;parent.append(b);return b;}
function field(parent,label,id,type,value,change,range){const row=document.createElement('div');row.className='head-control';const l=document.createElement('label');l.htmlFor=id;l.textContent=label;const input=document.createElement(type==='select'?'select':'input');input.id=id;if(type!=='select')input.type=type;if(type==='checkbox'){input.checked=value;input.setAttribute('role','switch');}else if(type!=='select')input.value=value;if(range)Object.assign(input,{min:range[0],max:range[1],step:range[2]});input.addEventListener(type==='select'||type==='checkbox'?'change':'input',()=>{const v=type==='checkbox'?input.checked:type==='select'||type==='color'?input.value:input.valueAsNumber;if(typeof v==='number'&&!Number.isFinite(v))return;change(typeof v==='number'&&range?clamp(v,range[0],range[1]):v);});row.append(l,input);parent.append(row);return input;}
function select(parent,label,id,value,items,change){const s=field(parent,label,id,'select',value,change);for(const [v,l]of items)s.append(new Option(l,v));s.value=value;return s;}
function buildAudio(){const a=section('Audio',$('audio-section'));select(a,'Sample','sample',state.audio.sample,app.samples.map(s=>[s.id,s.title]),id=>selectSample(id).catch(fail));select(a,'Speed','speed',state.audio.speed,[.5,.75,1,1.25,1.5,2].map(n=>[n,`${n}×`]),v=>{audio.playbackRate=Number(v);save();});field(a,'Loop','loop','checkbox',state.audio.loop,v=>{audio.loop=v;save();});hint(a,'Space to play / pause. Scrubbing pauses playback.');const p=document.createElement('p');p.id='transcript';p.className='transcript';a.append(p);}
const numeric=(parent,kind,key,label,min,max,step)=>field(parent,label,`${kind}-${key}`,'number',active()[kind][key],v=>{active()[kind][key]=v;if(kind==='performance')compile();else save();},[min,max,step]);
function context(){
 const prior=Object.fromEntries([...$('head-sections').children].filter(e=>e.tagName==='DETAILS').map(d=>[d.firstChild.textContent,d.open]));$('head-sections').replaceChildren();
 const t=state.technique,p=active().performance;
 const performance=section(labels[t]);
 if(t!=='benchmark'){
  select(performance,'Speech driver','driver',p.driver,[['amplitude','Amplitude'],['viseme','Viseme'],['rhythmic','Rhythmic'],['hybrid','Hybrid']],v=>{p.driver=v;compile();context();});
  if(['amplitude','hybrid'].includes(p.driver))numeric(performance,'performance','sensitivity','Speech sensitivity',.1,5,.1);
  if(p.driver!=='viseme')numeric(performance,'performance','threshold','Speech threshold',0,.8,.01);
  numeric(performance,'performance','attack','Attack (seconds)',.005,.3,.005);numeric(performance,'performance','release','Release (seconds)',.005,.5,.005);
  if(['rhythmic','hybrid'].includes(p.driver)){numeric(performance,'performance','frequency','Rhythm frequency (Hz)',.5,12,.1);numeric(performance,'performance','variation','Motion variation',0,1,.01);}
  numeric(performance,'performance','exaggeration','Exaggeration',0,3,.1);
  numeric(performance,'registration',t==='pivoting'?'rotation':'translation',t==='pivoting'?'Maximum rotation (°)':'Maximum jaw opening (px)',t==='pivoting'?-45:0,t==='pivoting'?45:160,1);
 }else hint(performance,'Original frontal viseme articulation. No mechanical speech driver.');
 field(performance,'Procedural head motion','motion','checkbox',p.motion,v=>{p.motion=v;save();context();});if(p.motion)numeric(performance,'performance','motionStrength','Head motion strength',0,100,1);
 button(performance,'Reset performance',()=>{active().performance={...performanceDefaults};compile();context();},'reset-performance');
 if(t!=='benchmark'){
  const reg=section('Facial Registration');reg.id='facial-registration';
  field(reg,'Registration mode','registration-mode','checkbox',app.registration,v=>{app.registration=v;context();});
  if(app.registration)field(reg,'Manual jaw opening','manual-opening','range',app.manual,v=>{app.manual=v;},[0,1,.01]);
  if(t==='sliding'||t==='pivoting')numeric(reg,'registration','y','Edge-to-edge cut height',0,character.height,1);
  else {numeric(reg,'registration','x','Cut position X',0,character.width,1);numeric(reg,'registration','y','Cut position Y',0,character.height,1);numeric(reg,'registration','width','Cut width',1,character.width,1);numeric(reg,'registration','height','Cut height',1,character.height,1);numeric(reg,'registration','radius','Corner radius',0,100,1);}
  if(t==='pivoting'){numeric(reg,'registration','pivotX','Jaw pivot X',0,character.width,1);numeric(reg,'registration','pivotY','Jaw pivot Y',0,character.height,1);numeric(reg,'registration','correction','Displacement correction (px)',-100,100,1);}
  field(reg,'Mouth cavity color','registration-cavity','color',active().registration.cavity,v=>{active().registration.cavity=v;save();});numeric(reg,'registration','feather','Mask feather (px)',0,8,.5);
  hint(reg,'Source-image coordinates. Gold overlay marks the cut; pivot marker appears for the hinge. Registration preview is independent of audio.');
  button(reg,'Reset registration',()=>{active().registration=initialRegistration(t);save();context();},'reset-registration');
 }
 const view=section('Viewport');field(view,'View scale','zoom','number',state.zoom,v=>{state.zoom=v;save();},[.5,1.5,.05]);hint(view,'One portrait, one mechanism. Mechanical seams are intentional.');
 const read=document.createElement('p');read.id='facial-readout';read.className='hint';view.append(read);
 for(const d of $('head-sections').children)if(d.firstChild.textContent in prior)d.open=prior[d.firstChild.textContent];
 for(const b of $('techniques').children)b.setAttribute('aria-pressed',String(b.dataset.technique===t));
}
const paths={benchmark:'<path d="M7 20c-2-3-3-7-3-11a8 8 0 0 1 16 0c0 4-1 8-3 11Z"/><path d="M8 9h2m4 0h2M9 15q3 3 6 0"/>',sliding:'<path d="M5 10V5h14v5M5 13v5h14v-5M3 11h18m-9 4v7m-3-3 3 3 3-3"/>',pivoting:'<path d="M4 10V4h16v6M4 12l3 7 13-5-2-5"/><circle cx="4" cy="12" r="2"/><path d="M19 17q3 1 2 4m-3-1 3 1 1-3"/>',rectangular:'<path d="M4 3h16v18H4Z"/><path d="M8 10h8v8H8Zm4 1v5m-2-2 2 2 2-2"/>',mouth:'<path d="M3 12q9-11 18 0-9 11-18 0Z"/><path d="M7 12h10m-5 4v6m-2-2 2 2 2-2"/>'};
for(const t of techniques){const b=button($('techniques'),'',()=>{state.technique=t;app.registration=false;compile();context();});b.dataset.technique=t;b.setAttribute('aria-label',labels[t]);b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${paths[t]}</svg><span class="tooltip">${labels[t]}</span>`;}
$('inspector-toggle').onclick=()=>{const collapsed=$('head-workspace').classList.toggle('inspector-collapsed');$('inspector-toggle').textContent=collapsed?'‹':'›';$('inspector-toggle').setAttribute('aria-expanded',String(!collapsed));$('inspector-toggle').setAttribute('aria-label',collapsed?'Expand inspector':'Collapse inspector');};
async function play(){if(!app.ready)return;if(!audio.paused){audio.pause();return;}app.registration=false;context();if(audio.ended||audio.currentTime>=audio.duration-.001)audio.currentTime=0;try{await audio.play();}catch(e){status(`Playback failed: ${e.message}. Try Play again.`,true);}}
$('play').onclick=play;$('restart').onclick=()=>{audio.currentTime=0;app.registration=false;context();};$('seek').oninput=()=>{audio.pause();audio.currentTime=Number($('seek').value);app.registration=false;context();};
for(const e of ['play','pause','ended'])audio.addEventListener(e,()=>{$('play').textContent=audio.paused?'Play':'Pause';});
document.addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.closest('input,select,textarea,[contenteditable=true]')){e.preventDefault();play();}});
$('copy-attributes').onclick=async()=>{try{save();await navigator.clipboard.writeText(`Puppet Box · Facial Performance Lab V01\n${JSON.stringify(state,null,2)}`);status('Attributes copied, including all technique registrations and performance settings.');}catch(e){status(`Clipboard failed: ${e.message}. Try Copy Attributes again.`,true);}};
async function fetchOK(url,type='json'){const r=await fetch(url);if(!r.ok)throw Error(`${url} (${r.status})`);return r[type]();}
async function selectSample(id){const seq=++loadSequence;app.ready=false;audio.pause();for(const k of ['play','restart','seek'])$(k).disabled=true;status('Loading recording…');app.sample=app.samples.find(s=>s.id===id)||app.samples[0];state.audio.sample=app.sample.id;$('sample').value=app.sample.id;$('transcript').textContent=app.sample.transcript;
 await new Promise((resolve,reject)=>{const cleanup=()=>{clearTimeout(timer);audio.removeEventListener('loadedmetadata',done);audio.removeEventListener('error',error);};const done=()=>{cleanup();resolve();},error=()=>{cleanup();reject(Error('Recording could not load'));},timer=setTimeout(()=>{cleanup();reject(Error('Recording load timed out'));},10000);audio.addEventListener('loadedmetadata',done);audio.addEventListener('error',error);audio.src=app.sample.blobURL;audio.load();audio.playbackRate=state.audio.speed;audio.loop=state.audio.loop;});
 if(seq!==loadSequence)return;app.sample.duration=audio.duration;$('seek').max=audio.duration;compile();app.ready=true;for(const k of ['play','restart','seek'])$(k).disabled=false;status(restoreWarning||'Frontal portrait · 5 techniques · 3 local recordings ready',!!restoreWarning);
}
function fail(e){console.error(e);status(`Facial Performance could not load: ${e.message}. Reload assets to retry.`,true);if(!$('retry-assets'))button($('head-inspector'),'Reload assets',()=>location.reload(),'retry-assets');}
function frame(){if(app.ready){const time=audio.currentTime,t=state.technique,p=active().performance;app.speechTime=time;app.opening=app.registration?app.manual:openingAt(driver,time);const sprite=t==='benchmark'?app.sprites.find(s=>s.mouth===cellForCue(cueAt(app.sample.cues,time))):app.sprites.find(s=>s.id===character.restId);app.rendered=sprite;
 const canvas=$('head-canvas'),zoom=state.zoom*Math.min(canvas.clientHeight*.62/702,canvas.clientWidth*.65/438,1),origin={x:canvas.clientWidth*.5,y:canvas.clientHeight*.73};const pose=secondaryAt(secondary,time,p.motion&&!app.registration);app.pose=pose;app.zoom=zoom;app.origin=origin;
 renderer.renderFacial(sprite,pose,{zoom},origin,t,active().registration,app.opening,app.registration);$('seek').value=time;$('clock').textContent=`${formatTime(time).slice(0,5)} / ${formatTime(audio.duration).slice(0,5)}`;if($('facial-readout'))$('facial-readout').textContent=`${t==='benchmark'?'Frontal viseme benchmark':`${p.driver} · opening ${app.opening.toFixed(2)}`} · ${sprite.width} × ${sprite.height}`;
 }requestAnimationFrame(frame);}
async function init(){try{const [atlas,manifest]=await Promise.all([fetchOK('/assets/characters/bharat/talking/atlas.json'),fetchOK('/assets/audio/samples_v01.json')]);app.sprites=atlas.sprites.filter(s=>s.orientation==='front');renderer=new FacialRenderer($('head-canvas'),app.sprites);app.renderer=renderer;app.samples=await Promise.all(manifest.map(async s=>{const [cues,wave,blob]=await Promise.all([fetchOK(s.base+'cues.json'),fetchOK(s.base+'waveform.json'),fetchOK(s.base+'speech.wav','blob')]);return {...s,cues:cues.mouthCues,peaks:wave.peaks,blobURL:URL.createObjectURL(blob)};}));buildAudio();context();await renderer.preload();await selectSample(state.audio.sample);}catch(e){fail(e);}}
addEventListener('pagehide',save);requestAnimationFrame(frame);init();
