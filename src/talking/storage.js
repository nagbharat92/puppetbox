import {snapshot,validateDocument} from '../head/storage.js';
import {defaults as headDefaults} from '../head/controller.js';
import {validatePerformance} from './performance.js';
import {movementDefaults,validateMovement} from './movement.js';
export const STORAGE_KEY='puppet-box-talking-v01';
export const viewDefaults={grid:false,pivot:false,guides:false,zoom:1,edit:false,overlay:0,compare:false,compareId:'',referenceId:'speech-front-REST'};
export function documentFor(app){return {version:1,lab:'talking-head-v01',performance:{...app.settings},movement:{...(app.movement??movementDefaults)},view:{...app.view},audio:{sample:app.sample?.id??'slow',speed:app.audio.playbackRate,loop:app.audio.loop,offset:app.offset},registration:snapshot(headDefaults,app.sprites).registration};}
export function validateTalking(doc,base){
 if(doc.lab!=='talking-head-v01')throw Error('Expected Talking Head Lab V01 JSON');
 const registration=validateDocument({version:doc.version,registration:doc.registration},base).registration,settings=validatePerformance(doc.performance),view={...viewDefaults};
 for(const k of Object.keys(view)){const v=doc.view?.[k];if(v===undefined)continue;if(typeof v!==typeof view[k]||typeof v==='number'&&!Number.isFinite(v))throw Error(`Invalid ${k}`);view[k]=v;}
 view.zoom=Math.max(.2,Math.min(1.3,view.zoom));view.overlay=Math.max(0,Math.min(1,view.overlay));view.edit=false;
 for(const k of ['referenceId','compareId'])if(view[k]&&!base.some(s=>s.id===view[k]))throw Error(`Unknown ${k}`);
 const audio=doc.audio??{};if(audio.speed!==undefined&&![.5,.75,1,1.25,1.5,2].includes(audio.speed))throw Error('Invalid speed');if(audio.loop!==undefined&&typeof audio.loop!=='boolean')throw Error('Invalid loop');if(audio.offset!==undefined&&(typeof audio.offset!=='number'||!Number.isFinite(audio.offset)||Math.abs(audio.offset)>1))throw Error('Invalid offset');if(audio.sample!==undefined&&!['slow','conversational','expressive'].includes(audio.sample))throw Error('Invalid sample');
 return {registration,settings,view,audio,movement:validateMovement(doc.movement)};
}
