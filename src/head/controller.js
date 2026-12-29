// Renderer-independent continuous state. Angles are degrees; X/Y are scene pixels.
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
export const defaults = {
 orientation:'target', yaw:0, pitch:0, roll:0, x:0, y:0, scaleX:1, scaleY:1,
 source:'manual', targetX:180, targetY:-80, path:'circle', pathSpeed:.5, extentX:240, extentY:150,
 influence:1, rangeYaw:45, rangePitch:30, sensitivity:1, response:'damped', responseSpeed:9, stiffness:100, damping:14, hysteresis:2,
 secondary:true, lean:1, bounce:1, anticipation:.5, followThrough:.7, squash:.5, variation:.3, idle:.3, exaggeration:1,
 grid:false, pivot:false, targetVisible:true, direction:false, guides:false, paused:false, zoom:1, overlay:0, referenceId:'reference-neutral', compare:false, compareId:'', edit:false
};
export class LookTarget { constructor(x=180,y=-80){this.x=x;this.y=y;} }
export function updateTarget(target, settings, time, cursor){
 if(settings.source==='procedural'){
  const phase=time*settings.pathSpeed*Math.PI*2;
  target.x=Math.cos(phase)*settings.extentX;
  target.y=(settings.path==='figure-eight'?Math.sin(phase*2):Math.sin(phase))*settings.extentY;
 }else if(settings.source==='cursor'&&cursor){target.x=cursor.x;target.y=cursor.y;}
 else{target.x=settings.targetX;target.y=settings.targetY;}
 return target;
}
export function lookAngles(target,s){return {yaw:clamp(target.x/300*s.sensitivity,-1,1)*s.rangeYaw*s.influence,pitch:clamp(target.y/220*s.sensitivity,-1,1)*s.rangePitch*s.influence};}
// Seeded smooth value noise: repeatable variation without frame-wise random jitter.
export function coherentNoise(time,seed=731){
 const hash=i=>{let n=Math.imul(i+seed,374761393);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295*2-1;};
 const i=Math.floor(time),f=time-i,w=f*f*(3-2*f);return hash(i)*(1-w)+hash(i+1)*w;
}
export class HeadController {
 constructor(){this.desired={yaw:0,pitch:0,roll:0,x:0,y:0,scaleX:1,scaleY:1};this.current={...this.desired};this.velocity={yaw:0,pitch:0};this.acceleration={yaw:0,pitch:0};this.gesture={yaw:0,pitch:0,age:1};this.previousDesired={yaw:0,pitch:0};this.follow=0;}
 update(desired,s,dt,time,deliberate=false){
  dt=clamp(dt,0,.1);this.desired={...desired};const old={...this.current},oldVelocity={...this.velocity};
  const delta={yaw:desired.yaw-this.previousDesired.yaw,pitch:desired.pitch-this.previousDesired.pitch};
  if(deliberate&&Math.hypot(delta.yaw,delta.pitch)>8){this.gesture={...delta,age:0};}
  this.previousDesired={...desired};this.gesture.age+=dt;
  const pulse=this.gesture.age<.22?Math.sin(Math.PI*this.gesture.age/.22):0;
  for(const axis of ['yaw','pitch']){
   const goal=desired[axis];
   if(s.response==='instant'){this.current[axis]=goal;}
   else if(s.response==='damped'){this.current[axis]+=(goal-this.current[axis])*(1-Math.exp(-s.responseSpeed*dt));}
   else{
    // Fixed-size substeps keep spring integration stable across frame rates and reversals.
    const count=Math.max(1,Math.ceil(dt/(1/240))),h=dt/count;
    for(let i=0;i<count;i++){this.velocity[axis]+=(s.stiffness*(goal-this.current[axis])-s.damping*this.velocity[axis])*h;this.current[axis]+=this.velocity[axis]*h;}
   }
   if(s.response!=='spring')this.velocity[axis]=dt?(this.current[axis]-old[axis])/dt:0;
   this.acceleration[axis]=dt?clamp((this.velocity[axis]-oldVelocity[axis])/dt,-4000,4000):0;
  }
  for(const axis of ['roll','x','y','scaleX','scaleY'])this.current[axis]=desired[axis];
  const v=clamp(this.velocity.yaw,-240,240),energy=clamp(Math.hypot(this.velocity.yaw,this.velocity.pitch)/180,0,1),acc=clamp(this.acceleration.yaw/2000,-1,1);
  this.follow+=(clamp(v/90+acc,-3,3)-this.follow)*(1-Math.exp(-8*dt));
  const secondary={roll:0,x:0,y:0,scaleX:1,scaleY:1};
  if(s.secondary){
   const e=s.exaggeration,noise=coherentNoise(time*1.2);
   secondary.roll=e*(-v/65*s.lean+this.follow*1.8*s.followThrough+noise*s.variation*energy+Math.sin(time*.9)*s.idle-.06*this.gesture.yaw*pulse*s.anticipation);
   secondary.x=e*(-.05*this.gesture.yaw*pulse*s.anticipation);
   secondary.y=e*(-energy*5*s.bounce+Math.abs(this.follow)*2*s.followThrough+Math.sin(time*1.2)*s.idle*2);
   const stretch=clamp(energy*.025*s.squash*e,0,.12);secondary.scaleX=1-stretch;secondary.scaleY=1+stretch;
  }
  return { ...this.current,roll:this.current.roll+secondary.roll,x:this.current.x+secondary.x,y:this.current.y+secondary.y,scaleX:this.current.scaleX*secondary.scaleX,scaleY:this.current.scaleY*secondary.scaleY };
 }
}
// Axis boundary margins in degrees. No hysteresis means nearest Euclidean grid orientation.
export function selectSprite(sprites,yaw,pitch,previous,hysteresis=0){
 const nearest=sprites.reduce((best,s)=>Math.hypot(s.yaw-yaw,s.pitch-pitch)<Math.hypot(best.yaw-yaw,best.pitch-pitch)?s:best,sprites[0]);
 if(!previous||!hysteresis)return nearest;
 const yawChoices=[...new Set(sprites.map(s=>s.yaw))],pitchChoices=[...new Set(sprites.map(s=>s.pitch))];
 function keep(value,current,choices){const sorted=choices.sort((a,b)=>a-b),i=sorted.indexOf(current);return value>=(i? (sorted[i-1]+current)/2-hysteresis:-Infinity)&&value<=(i<sorted.length-1?(sorted[i+1]+current)/2+hysteresis:Infinity);}
 const y=keep(yaw,previous.yaw,yawChoices)?previous.yaw:nearest.yaw,p=keep(pitch,previous.pitch,pitchChoices)?previous.pitch:nearest.pitch;
 return sprites.find(s=>s.yaw===y&&s.pitch===p)||nearest;
}
