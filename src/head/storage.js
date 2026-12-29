import {defaults,clamp} from './controller.js';
export const STORAGE_KEY='puppet-box-head-v01';
export const registrationKeys=['pivotX','pivotY','offsetX','offsetY','registrationScale'];
export function validateSettings(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw new Error('Settings must be an object');
 const out={...defaults};
 const enums={orientation:['manual','target'],source:['manual','cursor','procedural'],path:['circle','figure-eight'],response:['instant','damped','spring']};
 const bounds={yaw:[-90,90],pitch:[-60,60],roll:[-45,45],x:[-400,400],y:[-300,300],scaleX:[.5,1.5],scaleY:[.5,1.5],targetX:[-1000,1000],targetY:[-1000,1000],pathSpeed:[.05,2],extentX:[0,500],extentY:[0,350],influence:[0,1],rangeYaw:[0,60],rangePitch:[0,45],sensitivity:[.1,3],responseSpeed:[1,30],stiffness:[10,300],damping:[1,40],hysteresis:[0,7],lean:[0,3],bounce:[0,3],anticipation:[0,3],followThrough:[0,3],squash:[0,3],variation:[0,3],idle:[0,3],exaggeration:[0,4],zoom:[.2,1.3],overlay:[0,1]};
 for(const [key,value] of Object.entries(input)){
  if(!(key in out))continue;
  if(enums[key]){if(!enums[key].includes(value))throw new Error(`Invalid ${key}`);out[key]=value;}
  else if(typeof out[key]==='number'){if(typeof value!=='number'||!Number.isFinite(value))throw new Error(`Invalid ${key}`);out[key]=bounds[key]?clamp(value,...bounds[key]):value;}
  else if(typeof out[key]==='boolean'){if(typeof value!=='boolean')throw new Error(`Invalid ${key}`);out[key]=value;}
  else if(typeof value==='string')out[key]=value;
 }
 return out;
}
export function validateDocument(doc,base){
 if(doc.version!==1||!doc.registration||typeof doc.registration!=='object'||Array.isArray(doc.registration))throw new Error('Expected Head Lab V01 JSON with registration metadata');
 const registration={};
 for(const [id,values] of Object.entries(doc.registration)){
  const s=base.find(s=>s.id===id);if(!s)throw new Error(`Unknown sprite ${id}`);
  const entry={};for(const key of registrationKeys){const v=values[key];if(typeof v!=='number'||!Number.isFinite(v))throw new Error(`Invalid ${id}: ${key}`);entry[key]=v;}
  if(entry.pivotX<0||entry.pivotX>s.width||entry.pivotY<0||entry.pivotY>s.height||entry.registrationScale<.1||entry.registrationScale>3||Math.abs(entry.offsetX)>1000||Math.abs(entry.offsetY)>1000)throw new Error(`Registration outside allowed range: ${id}`);
  registration[id]=entry;
 }
 return {version:1,settings:validateSettings(doc.settings??{}),registration};
}
export function snapshot(settings,sprites){return {version:1,settings:{...settings},registration:Object.fromEntries(sprites.map(s=>[s.id,Object.fromEntries(registrationKeys.map(k=>[k,s[k]]))]))};}
