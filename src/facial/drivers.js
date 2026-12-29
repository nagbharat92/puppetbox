import {clamp,cueAt} from '../timing.js';
import {coherentNoise} from '../head/controller.js';
export const visemeOpening={X:0,A:0,B:.18,C:.55,D:1,E:.65,F:.3,G:.12,H:.45};
export const driverRate=120;
// Offline peak envelope and fixed-step attack/release: no frame-state or competing clock.
export function buildDriver(sample,settings){
 const peaks=sample.peaks.map(p=>Math.max(Math.abs(p[0]),Math.abs(p[1]))),max=Math.max(.001,...peaks),frames=[];let smoothed=0;
 const amplitude=t=>{const p=clamp(t/sample.duration*(peaks.length-1),0,peaks.length-1),i=Math.floor(p),f=p-i;return (peaks[i]*(1-f)+peaks[Math.min(i+1,peaks.length-1)]*f)/max;};
 for(let i=0;i<=Math.ceil(sample.duration*driverRate);i++){
  const t=i/driverRate,cue=cueAt(sample.cues,t),level=amplitude(t),active=cue!=='X'&&(settings.driver==='viseme'||level>settings.threshold);
  const intensity=clamp((level-settings.threshold)*settings.sensitivity,0,1),variation=coherentNoise(t*1.7,731)*settings.variation;
  // Analytic phase modulation, never accumulated random phase.
  const rhythm=(1-Math.cos(2*Math.PI*(t*settings.frequency+variation*.45)))/2;
  const target=!active?0:settings.driver==='viseme'?(visemeOpening[cue]??0):settings.driver==='rhythmic'?rhythm:settings.driver==='hybrid'?intensity*rhythm:intensity;
  const tau=target>smoothed?settings.attack:settings.release;smoothed+=(target-smoothed)*(1-Math.exp(-1/(driverRate*tau)));
  frames.push({opening:active?clamp(smoothed*settings.exaggeration,0,1):0,active,level});
 }
 return {frames,rate:driverRate,duration:sample.duration,settings:{...settings},sample};
}
export function openingAt(schedule,time){
 if(time<0||time>=schedule.duration||cueAt(schedule.sample.cues,time)==='X')return 0;
 const p=clamp(time*schedule.rate,0,schedule.frames.length-1),i=Math.floor(p),f=p-i,a=schedule.frames[i],b=schedule.frames[Math.min(i+1,schedule.frames.length-1)];
 if(!a.active)return 0;return clamp(a.opening*(1-f)+b.opening*f,0,1);
}
