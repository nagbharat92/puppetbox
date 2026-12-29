// Visually authored source-image landmarks. No bounding-box height equalization.
// ground = intentional support centre; attachment = crotch / pelvis centre.
const marks={
 confident:[0.55,0.998,0.53,0.66], baffled:[0.53,0.965,0.52,0.63], eureka:[0.53,0.998,0.51,0.66], delighted:[0.54,0.99,0.52,0.67], curious:[0.54,0.98,0.52,0.63],
 skeptical:[0.68,0.998,0.54,0.65], astonished:[0.56,0.99,0.48,0.67], defeated:[0.53,0.998,0.54,0.65], mischievous:[0.5,0.945,0.52,0.65], awkward:[0.55,0.985,0.55,0.65],
 impatient:[0.63,0.998,0.53,0.65], unimpressed:[0.54,0.949,0.52,0.65], indicating:[0.54,0.998,0.52,0.66], comparing:[0.52,0.992,0.51,0.67], grand_reveal:[0.58,0.995,0.56,0.66],
 welcoming:[0.58,0.996,0.52,0.695], pulling:[0.52,0.999,0.48,0.735], pushing:[0.64,0.997,0.58,0.65], balancing:[0.46,0.99,0.51,0.6], exhausted:[0.54,0.965,0.54,0.59]
};
export function initialRegistration(p){const [fx,fy,cx,cy]=marks[p.id];return {groundX:Math.round(p.width*fx),groundY:Math.round(p.height*fy),attachmentX:Math.round(p.width*cx),attachmentY:Math.round(p.height*cy),offsetX:0,offsetY:0,scale:1};}
export function registrationLibrary(manifest){return Object.fromEntries(manifest.poses.map(p=>[p.id,initialRegistration(p)]));}
export function validateRegistration(value,manifest){if(!value||typeof value!=='object')throw Error('Expected registration library');const out={};for(const p of manifest.poses){const r=value[p.id];if(!r)throw Error(`Missing registration: ${p.id}`);out[p.id]={};for(const k of Object.keys(initialRegistration(p))){if(!Number.isFinite(r[k])||Math.abs(r[k])>10000||(k==='scale'&&(r[k]<.1||r[k]>4)))throw Error(`Invalid ${p.id}.${k}`);out[p.id][k]=r[k];}if(Math.hypot(r.groundX-r.attachmentX,r.groundY-r.attachmentY)<1)throw Error(`Coincident anchors: ${p.id}`);}return out;}
export function migrateRegistration(value,manifest,version){if(version===2)return validateRegistration(value,manifest);const out=registrationLibrary(manifest);for(const p of manifest.poses){const old=value?.[p.id];if(!old)continue;for(const k of Object.keys(out[p.id])){if(!Number.isFinite(old[k]))throw Error(`Invalid saved ${p.id}.${k}`);out[p.id][k]=['offsetX','offsetY','scale'].includes(k)?old[k]:out[p.id][k]+old[k]-p.registration[k];}}return validateRegistration(out,manifest);}
export function stickGeometry(reg,stick){const dx=reg.groundX-reg.attachmentX,dy=reg.groundY-reg.attachmentY,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len,extension=Math.min(90,len*.2);return {angle:Math.atan2(-ux,uy),x:reg.attachmentX-ux*extension+stick.offsetX,y:reg.attachmentY-uy*extension+stick.offsetY,ux,uy};}
