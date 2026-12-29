export class PhotographicRenderer {
 constructor(canvas,sprites){this.canvas=canvas;this.ctx=canvas.getContext('2d');this.images=new Map();this.sprites=sprites;}
 async preload(){await Promise.all(this.sprites.map(async s=>{const image=new Image();image.src=s.image;await image.decode();this.images.set(s.id,image);}));}
 drawSprite(s,pose,origin,zoom,alpha=1){
  const ctx=this.ctx;ctx.save();ctx.globalAlpha=alpha;
  ctx.translate(origin.x+(pose.x+s.offsetX*s.registrationScale)*zoom,origin.y+(pose.y+s.offsetY*s.registrationScale)*zoom);ctx.rotate(pose.roll*Math.PI/180);ctx.scale(zoom*pose.scaleX*s.registrationScale,zoom*pose.scaleY*s.registrationScale);
  ctx.drawImage(this.images.get(s.id),-s.pivotX,-s.pivotY);ctx.restore();
 }
 render(sprite,pose,s,origin,target,reference,comparison){
  const canvas=this.canvas,ctx=this.ctx,dpr=devicePixelRatio||1,w=canvas.clientWidth,h=canvas.clientHeight;
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  if(s.grid){ctx.strokeStyle='#303030';ctx.lineWidth=1;ctx.beginPath();for(let x=origin.x%50;x<w;x+=50){ctx.moveTo(x,0);ctx.lineTo(x,h);}for(let y=origin.y%50;y<h;y+=50){ctx.moveTo(0,y);ctx.lineTo(w,y);}ctx.stroke();}
  const anchor={x:origin.x+(pose.x+sprite.offsetX*sprite.registrationScale)*s.zoom,y:origin.y+(pose.y+sprite.offsetY*sprite.registrationScale)*s.zoom},t={x:origin.x+target.x*s.zoom,y:origin.y+target.y*s.zoom};
  if(s.direction&&s.orientation==='target'){ctx.strokeStyle='#737373';ctx.setLineDash([4,5]);ctx.beginPath();ctx.moveTo(anchor.x,anchor.y-240*s.zoom);ctx.lineTo(t.x,t.y);ctx.stroke();ctx.setLineDash([]);}
  this.drawSprite(sprite,pose,origin,s.zoom);
  if(s.edit&&s.overlay>0)this.drawSprite(reference,{yaw:0,pitch:0,roll:0,x:0,y:0,scaleX:1,scaleY:1},origin,s.zoom,s.overlay);
  if(s.edit&&s.compare&&comparison)this.drawSprite(comparison,{roll:0,x:0,y:0,scaleX:1,scaleY:1},{x:origin.x+300*s.zoom,y:origin.y},s.zoom);
  if(s.guides){ctx.strokeStyle='#666';ctx.beginPath();ctx.moveTo(0,anchor.y);ctx.lineTo(w,anchor.y);ctx.moveTo(anchor.x,0);ctx.lineTo(anchor.x,h);ctx.stroke();}
  if(s.pivot){ctx.strokeStyle='#eee';ctx.beginPath();ctx.arc(anchor.x,anchor.y,5,0,Math.PI*2);ctx.moveTo(anchor.x-10,anchor.y);ctx.lineTo(anchor.x+10,anchor.y);ctx.moveTo(anchor.x,anchor.y-10);ctx.lineTo(anchor.x,anchor.y+10);ctx.stroke();}
  if(s.targetVisible&&s.orientation==='target'){ctx.strokeStyle='#ddd';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(t.x,t.y,10,0,Math.PI*2);ctx.moveTo(t.x-15,t.y);ctx.lineTo(t.x+15,t.y);ctx.moveTo(t.x,t.y-15);ctx.lineTo(t.x,t.y+15);ctx.stroke();}
 }
}
