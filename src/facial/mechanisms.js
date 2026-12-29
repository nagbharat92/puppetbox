export function regionFor(technique,r,size){
 const edge=technique==='sliding'||technique==='pivoting';
 return edge?{kind:'rectangle',x:0,y:r.y,width:size.width,height:Math.max(0,size.height-r.y),radius:0}:{kind:'rectangle',x:r.x,y:r.y,width:Math.min(r.width,size.width-r.x),height:Math.min(r.height,size.height-r.y),radius:r.radius};
}
export function jawTransform(technique,r,opening){return technique==='pivoting'?{angle:r.rotation*Math.PI/180*opening,x:0,y:r.correction*opening,pivotX:r.pivotX,pivotY:r.pivotY}:{angle:0,x:0,y:r.translation*opening,pivotX:0,pivotY:0};}
export function traceRegion(ctx,region){ctx.beginPath();ctx.roundRect(region.x,region.y,Math.max(0,region.width),Math.max(0,region.height),Math.min(region.radius,region.width/2,region.height/2));}
