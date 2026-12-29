import {PhotographicRenderer} from '../head/renderer.js';
import {regionFor,jawTransform,traceRegion} from './mechanisms.js';
const layer=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
export class FacialRenderer extends PhotographicRenderer{
 prepare(sprite,technique,r){
  const key=JSON.stringify([sprite.id,technique,r]);if(key===this.cacheKey)return;this.cacheKey=key;
  const {width:w,height:h}=sprite,image=this.images.get(sprite.id),region=regionFor(technique,r,sprite);this.region=region;
  const mask=layer(w,h),m=mask.getContext('2d');m.fillStyle='#fff';if(r.feather)m.filter=`blur(${r.feather}px)`;traceRegion(m,region);m.fill();
  this.fixed=layer(w,h);const f=this.fixed.getContext('2d');f.drawImage(image,0,0);f.globalCompositeOperation='destination-out';f.drawImage(mask,0,0);
  this.jaw=layer(w,h);const j=this.jaw.getContext('2d');j.drawImage(image,0,0);j.globalCompositeOperation='destination-in';j.drawImage(mask,0,0);
  this.cavity=layer(w,h);const c=this.cavity.getContext('2d');c.drawImage(this.jaw,0,0);c.globalCompositeOperation='source-in';c.fillStyle=r.cavity;c.fillRect(0,0,w,h);
 }
 renderFacial(sprite,pose,view,origin,technique,r,opening,registration){
  const c=this.canvas,ctx=this.ctx,dpr=devicePixelRatio||1,w=c.clientWidth,h=c.clientHeight;
  if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  if(technique==='benchmark'){this.drawSprite(sprite,pose,origin,view.zoom);return;}
  this.prepare(sprite,technique,r);ctx.save();ctx.translate(origin.x+(pose.x+sprite.offsetX*sprite.registrationScale)*view.zoom,origin.y+(pose.y+sprite.offsetY*sprite.registrationScale)*view.zoom);ctx.rotate(pose.roll*Math.PI/180);ctx.scale(view.zoom*pose.scaleX*sprite.registrationScale,view.zoom*pose.scaleY*sprite.registrationScale);ctx.translate(-sprite.pivotX,-sprite.pivotY);
  // Fixed source pixels are removed before compositing, not covered by a second face.
  ctx.drawImage(this.cavity,0,0);ctx.drawImage(this.fixed,0,0);
  const t=jawTransform(technique,r,opening);ctx.save();ctx.translate(t.x+t.pivotX,t.y+t.pivotY);ctx.rotate(t.angle);ctx.translate(-t.pivotX,-t.pivotY);ctx.drawImage(this.jaw,0,0);ctx.restore();
  if(registration){ctx.strokeStyle='#e5c58c';ctx.fillStyle='#e5c58c22';ctx.lineWidth=1.5/view.zoom;ctx.setLineDash([5/view.zoom,4/view.zoom]);traceRegion(ctx,this.region);ctx.fill();ctx.stroke();ctx.setLineDash([]);if(technique==='pivoting'){ctx.beginPath();ctx.arc(r.pivotX,r.pivotY,6/view.zoom,0,Math.PI*2);ctx.moveTo(r.pivotX-12/view.zoom,r.pivotY);ctx.lineTo(r.pivotX+12/view.zoom,r.pivotY);ctx.moveTo(r.pivotX,r.pivotY-12/view.zoom);ctx.lineTo(r.pivotX,r.pivotY+12/view.zoom);ctx.stroke();}}
  ctx.restore();
 }
}
