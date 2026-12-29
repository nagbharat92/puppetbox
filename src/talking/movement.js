// Thin reuse adapter: no new target behaviour, controller or secondary-motion engine.
import {HeadController,LookTarget,defaults,updateTarget,lookAngles} from '../head/controller.js';
import {selectOrientation} from './orientation.js';
import {validateSettings} from '../head/storage.js';
export const movementDefaults={...defaults,source:'automatic',targetVisible:true};
export function validateMovement(input={}){
 const source=input.source??'automatic';if(!['automatic','manual','cursor','procedural'].includes(source))throw Error('Invalid movement source');
 return {...validateSettings({...input,source:source==='automatic'?'manual':source}),source};
}
export class LiveMovement {
 constructor(){this.controller=new HeadController();this.target=new LookTarget();this.time=0;this.orientation=null;this.source='automatic';}
 enter(source,pose){if(source===this.source)return;this.source=source;if(pose){for(const k of Object.keys(this.controller.current))this.controller.current[k]=pose[k]??this.controller.current[k];this.controller.velocity={yaw:0,pitch:0};this.controller.previousDesired={yaw:this.controller.current.yaw,pitch:this.controller.current.pitch};}}
 advance(settings,dt,cursor,sprites){this.time+=Math.max(0,Math.min(dt,.1));updateTarget(this.target,settings,this.time,cursor);const angles=lookAngles(this.target,settings),desired={...angles,roll:settings.roll,x:settings.x,y:settings.y,scaleX:settings.scaleX,scaleY:settings.scaleY};
 const pose=this.controller.update(desired,settings,dt,this.time,settings.source==='manual');
 // Both axes select photography independently of the continuous controller.
 this.orientation=selectOrientation(sprites,pose.yaw,pose.pitch,this.orientation,settings.hysteresis,settings.rangeYaw,settings.rangePitch);
 return {...pose,orientation:this.orientation.orientation,energy:0,gesture:0};
 }
}
