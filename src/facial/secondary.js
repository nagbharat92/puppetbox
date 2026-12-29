import {buildPerformance,performanceAt,defaults} from '../talking/performance.js';
export const stillPose={roll:0,x:0,y:0,scaleX:1,scaleY:1};
export function buildSecondary(sample,strength){return buildPerformance(sample,{...defaults,headTurns:0,energy:strength,exaggeration:45});}
export function secondaryAt(schedule,time,enabled){if(!enabled)return {...stillPose};const p=performanceAt(schedule,time);return {roll:p.roll,x:p.x,y:p.y,scaleX:p.scaleX,scaleY:p.scaleY};}
