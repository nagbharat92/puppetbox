import {clamp} from '../timing.js';
export const techniques=['benchmark','sliding','pivoting','rectangular','mouth'];
export const labels={benchmark:'Full-head speech benchmark',sliding:'Sliding jaw',pivoting:'Pivoting jaw',rectangular:'Rectangular jaw',mouth:'Mouth-only cut'};
// Character-specific data only. Mechanisms consume source-local coordinates.
export const character={id:'bharat-front-v01',restId:'speech-front-REST',width:680,height:765};
const common={x:0,y:478,width:680,height:287,radius:0,pivotX:210,pivotY:478,translation:48,rotation:16,correction:8,cavity:'#171212',feather:0};
export function initialRegistration(technique){return {...common,...(technique==='rectangular'?{x:265,y:478,width:160,height:122,radius:4,translation:40}:technique==='mouth'?{x:263,y:453,width:158,height:58,radius:3,translation:24}:{})};}
export const performanceDefaults={driver:'hybrid',sensitivity:1.8,threshold:.06,attack:.025,release:.09,frequency:5,variation:.18,exaggeration:1,motion:true,motionStrength:40};
export const ranges={x:[0,680],y:[0,765],width:[1,680],height:[1,765],radius:[0,100],pivotX:[0,680],pivotY:[0,765],translation:[0,160],rotation:[-45,45],correction:[-100,100],feather:[0,8],sensitivity:[.1,5],threshold:[0,.8],attack:[.005,.3],release:[.005,.5],frequency:[.5,12],variation:[0,1],exaggeration:[0,3],motionStrength:[0,100]};
export function createState(){return {version:1,character:character.id,technique:'sliding',zoom:1,audio:{sample:'slow',speed:1,loop:false},techniques:Object.fromEntries(techniques.map(t=>[t,{registration:initialRegistration(t),performance:{...performanceDefaults}}]))};}
export function validateState(input){
 if(input?.version!==1||input.character!==character.id)throw Error('Unsupported facial performance document');
 const out=createState();if(techniques.includes(input.technique))out.technique=input.technique;
 if(Number.isFinite(input.zoom))out.zoom=clamp(input.zoom,.5,1.5);
 for(const t of techniques){const saved=input.techniques?.[t];if(!saved)continue;for(const kind of ['registration','performance'])for(const [k,v] of Object.entries(saved[kind]??{})){
  if(!(k in out.techniques[t][kind]))continue;
  if(k==='driver'){if(!['amplitude','viseme','rhythmic','hybrid'].includes(v))throw Error('Invalid speech driver');}
  else if(k==='cavity'){if(typeof v!=='string'||!/^#[0-9a-f]{6}$/i.test(v))throw Error('Invalid cavity color');}
  else if(k==='motion'){if(typeof v!=='boolean')throw Error('Invalid motion toggle');}
  else{if(!Number.isFinite(v))throw Error(`Invalid ${k}`);const r=ranges[k];if(!r)continue;out.techniques[t][kind][k]=clamp(v,...r);continue;}out.techniques[t][kind][k]=v;
 }}
 if(['slow','conversational','expressive'].includes(input.audio?.sample))out.audio.sample=input.audio.sample;
 if([.5,.75,1,1.25,1.5,2].includes(input.audio?.speed))out.audio.speed=input.audio.speed;
 if(typeof input.audio?.loop==='boolean')out.audio.loop=input.audio.loop;return out;
}
