import {HeadController,defaults as headDefaults,coherentNoise,clamp} from '../head/controller.js';
import {orientations,selectOrientation} from './orientation.js';
import {cueAt} from '../timing.js';
export const defaults={enabled:true,energy:40,exaggeration:25,headTurns:20,speechEmphasis:50,seed:731};
export function validatePerformance(input={}){
 const out={...defaults};for(const k of Object.keys(out)){if(!(k in input))continue;const v=input[k];if(k==='enabled'){if(typeof v!=='boolean')throw Error('Invalid performance toggle');out[k]=v;}else{if(typeof v!=='number'||!Number.isFinite(v))throw Error(`Invalid ${k}`);out[k]=Math.round(clamp(v,k==='seed'?0:0,k==='seed'?2147483647:100));}}return out;
}
function random(seed){let n=seed>>>0;return ()=>{n+=0x6D2B79F5;let t=Math.imul(n^(n>>>15),1|n);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296;};}
const rate=120;
export function buildPerformance(sample,settings){
 const s=validatePerformance(settings),rng=random(s.seed),energy=s.energy/100,ex=s.exaggeration/100,emphasis=s.speechEmphasis/100;
 const peaks=sample.peaks.map(p=>Math.max(Math.abs(p[0]),Math.abs(p[1]))),max=Math.max(.001,...peaks);
 // Symmetric neighbourhood averaging smooths audio energy without stateful playback analysis.
 const levels=peaks.map((_,i)=>{let n=0;for(let j=-3;j<=3;j++)n+=(peaks[clamp(i+j,0,peaks.length-1)]/max)/(7);return n;});
 const levelAt=t=>{const p=clamp(t/sample.duration*(levels.length-1),0,levels.length-1),i=Math.floor(p);return levels[i]*(1-(p-i))+(levels[Math.min(i+1,levels.length-1)])*(p-i);};
 const accents=[];let last=-1;
 for(let i=2;i<levels.length-2;i++){
  const t=i/(levels.length-1)*sample.duration,change=levels[i]-levels[Math.max(0,i-8)];
  if(levels[i]>.22&&change>.055&&levels[i]>=levels[i-1]&&levels[i]>=levels[i+1]&&t-last>1.15-energy*.55){
   accents.push({time:t,strength:clamp((levels[i]+change)*(.75+rng()*.5),0,1),direction:rng()<.5?-1:1});last=t;
  }
 }
 const boundaries=sample.cues.filter(c=>c.value==='X'&&c.end-c.start>=.12&&c.start>.5).map(c=>(c.start+c.end)/2);
 // Phrase-like fallback slots are deliberately sparse; not semantic narration analysis.
 for(let t=1.2+rng()*.5;t<sample.duration-.5;t+=1.9+rng()*.8)if(!boundaries.some(b=>Math.abs(b-t)<.6))boundaries.push(t);
 boundaries.sort((a,b)=>a-b);const turns=[];let end=0,lastDirection=null;
 for(const t of boundaries){if(t<end+.9||s.headTurns===0)continue;
  if(rng()<s.headTurns/100*1.25){// The complete grid allows simultaneous yaw/pitch excursions; accents add pitch independently.
  const choices=orientations.filter(o=>o.id!=='front'&&o.id!==lastDirection),direction=choices[Math.floor(rng()*choices.length)];lastDirection=direction.id;const duration=.85+rng()*.55;turns.push({time:t,yaw:direction.yaw,pitch:direction.pitch,orientation:direction.id,end:Math.min(sample.duration,t+duration)});end=t+duration;}
 }
 const controller=new HeadController(),poses=[];let selected=orientations[0];
 const motion={...headDefaults,secondary:s.enabled,response:'damped',responseSpeed:5.5,exaggeration:(.2+ex*1.8)*energy,lean:.35,bounce:.6,anticipation:0,followThrough:.45,squash:.2,variation:.2,idle:.15};
 for(let i=0;i<=Math.ceil(sample.duration*rate);i++){
  const t=Math.min(i/rate,sample.duration),level=levelAt(t),speaking=cueAt(sample.cues,t)!=='X',settle=speaking?.35+level*.65:.12;
  let nod=0,tilt=0;for(const a of accents){const age=t-a.time;if(age>=0&&age<1.15){const pulse=Math.sin(age*Math.PI*2/1.15)*Math.exp(-age*3.4);nod+=pulse*a.direction*a.strength;tilt+=pulse*a.direction*a.strength;}}
  const turn=turns.find(turn=>t>=turn.time&&t<turn.end),yaw=s.enabled?(turn?.yaw??0):0;
  const strength=energy*(.3+ex*2),gesture=nod*emphasis*strength;
  const desired={yaw,pitch:s.enabled?clamp((turn?.pitch??0)+gesture*30,-22,22):0,roll:s.enabled?(coherentNoise(t*(.3+energy*.5),s.seed)*1.8*strength*settle+tilt*emphasis*strength*1.2):0,x:s.enabled?coherentNoise(t*.45,s.seed+7)*2*strength*settle:0,y:s.enabled?(-gesture*7+coherentNoise(t*.6,s.seed+11)*2*strength*settle):0,scaleX:1,scaleY:s.enabled?1+gesture*.008:1};
  const pose=controller.update(desired,motion,1/rate,t);selected=selectOrientation(orientations,controller.current.yaw,controller.current.pitch,selected,1.5);
  poses.push({...pose,orientation:selected.id,energy:level,gesture});
 }
 return {rate,duration:sample.duration,poses,accents,turns,seed:s.seed};
}
export function performanceAt(schedule,time){const p=clamp(time*schedule.rate,0,schedule.poses.length-1),i=Math.floor(p),f=p-i,a=schedule.poses[i],b=schedule.poses[Math.min(i+1,schedule.poses.length-1)],out={...a};for(const k of ['yaw','pitch','roll','x','y','scaleX','scaleY','energy','gesture'])out[k]=a[k]+(b[k]-a[k])*f;return out;}
