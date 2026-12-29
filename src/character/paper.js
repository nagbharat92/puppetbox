const PAPER_KEYS=['preset','strength','grainScale','grainIntensity','toneScale','toneIntensity','crumpleScale','crumpleDepth','crumpleDetail','crumpleDistortion','lightDirection','lightElevation','lightIntensity','ambient','seed'];
const DEFAULT_PRESET='Smooth Paper';
const MAX_EDGE_DEFAULT=512;

const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const clamp01=v=>clamp(v,0,1);
const lerp=(a,b,t)=>a+(b-a)*t;
const smoothstep=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const fract=v=>v-Math.floor(v);
const degToRad=v=>v*Math.PI/180;

function freezePreset(preset){return Object.freeze({...preset});}

export const paperPresets=Object.freeze({
  'Flat Colour':freezePreset({preset:'Flat Colour',strength:0,grainScale:24,grainIntensity:0,toneScale:120,toneIntensity:0,crumpleScale:200,crumpleDepth:0,crumpleDetail:0,crumpleDistortion:0,lightDirection:-35,lightElevation:28,lightIntensity:0,ambient:1,seed:1}),
  'Smooth Paper':freezePreset({preset:'Smooth Paper',strength:.22,grainScale:18,grainIntensity:.04,toneScale:110,toneIntensity:.04,crumpleScale:240,crumpleDepth:.008,crumpleDetail:.02,crumpleDistortion:.03,lightDirection:-35,lightElevation:28,lightIntensity:.35,ambient:.92,seed:1}),
  'Textured Paper':freezePreset({preset:'Textured Paper',strength:.48,grainScale:14,grainIntensity:.22,toneScale:84,toneIntensity:.08,crumpleScale:180,crumpleDepth:.025,crumpleDetail:.025,crumpleDistortion:.08,lightDirection:-35,lightElevation:30,lightIntensity:.42,ambient:.87,seed:1}),
  'Lightly Crumpled':freezePreset({preset:'Lightly Crumpled',strength:.72,grainScale:12,grainIntensity:.12,toneScale:75,toneIntensity:.1,crumpleScale:150,crumpleDepth:.14,crumpleDetail:.07,crumpleDistortion:.14,lightDirection:-40,lightElevation:34,lightIntensity:.55,ambient:.8,seed:1}),
  'Heavily Crumpled':freezePreset({preset:'Heavily Crumpled',strength:1,grainScale:10,grainIntensity:.16,toneScale:65,toneIntensity:.14,crumpleScale:120,crumpleDepth:.26,crumpleDetail:.12,crumpleDistortion:.22,lightDirection:-42,lightElevation:38,lightIntensity:.72,ambient:.72,seed:1}),
  'Kraft Paper':freezePreset({preset:'Kraft Paper',strength:.84,grainScale:16,grainIntensity:.12,toneScale:90,toneIntensity:.14,crumpleScale:170,crumpleDepth:.06,crumpleDetail:.04,crumpleDistortion:.1,lightDirection:-32,lightElevation:30,lightIntensity:.48,ambient:.76,seed:1}),
});

const defaults=paperPresets[DEFAULT_PRESET];

const ranges={
  strength:[0,4],grainScale:[1,4096],grainIntensity:[0,2],toneScale:[1,4096],toneIntensity:[0,2],crumpleScale:[1,4096],crumpleDepth:[0,2],crumpleDetail:[0,2],crumpleDistortion:[0,2],lightDirection:[-360,360],lightElevation:[-90,90],lightIntensity:[0,3],ambient:[0,3],seed:[0,2147483647],
};

function normalizePresetName(value){
  if(typeof value!=='string')return null;
  const key=value.trim().toLowerCase();
  if(!key)return null;
  for(const name of Object.keys(paperPresets)){
    const alias=name.toLowerCase();
    if(alias===key)return name;
    if(alias==='flat colour'&&key==='flat color')return name;
    if(alias==='kraft paper'&&key==='kraft')return name;
  }
  return null;
}

function clampSetting(key,value){
  if(typeof value!=='number'||!Number.isFinite(value))return defaults[key];
  const range=ranges[key];
  return clamp(value,range[0],range[1]);
}

export function paperDefaults(){return normalizePaper(defaults);}

export function normalizePaper(value){
  let base=defaults;
  let next={};
  if(typeof value==='string'){
    const name=normalizePresetName(value);
    if(name)base=paperPresets[name];
  }else if(value&&typeof value==='object'){
    const name=normalizePresetName(value.preset);
    if(name)base=paperPresets[name];
    next=value;
  }
  const out={};
  for(const key of PAPER_KEYS){
    if(key==='preset')out.preset=next.preset==='Custom'?'Custom':base.preset;
    else if(Object.prototype.hasOwnProperty.call(next,key))out[key]=clampSetting(key,next[key]);
    else out[key]=base[key];
  }
  return out;
}

function hash2(seed,x,y){
  let n=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(seed|0,362437);
  n=(n^(n>>>13))>>>0;
  n=Math.imul(n,1274126177);
  return ((n^(n>>>16))>>>0)/4294967295;
}

function valueNoise(seed,x,y){
  const ix=Math.floor(x),iy=Math.floor(y);
  const fx=x-ix,fy=y-iy;
  const u=smoothstep(fx),v=smoothstep(fy);
  const a=hash2(seed,ix,iy),b=hash2(seed,ix+1,iy),c=hash2(seed,ix,iy+1),d=hash2(seed,ix+1,iy+1);
  return lerp(lerp(a,b,u),lerp(c,d,u),v);
}

function fbm(seed,x,y,octaves=4,lacunarity=2,gain=.5){
  let sum=0,amp=.5,freq=1,normal=0;
  for(let i=0;i<octaves;i++){
    sum+=amp*(valueNoise(seed+i*97,x*freq,y*freq)*2-1);
    normal+=amp;
    freq*=lacunarity;
    amp*=gain;
  }
  return sum/Math.max(normal,1e-6)*.5+.5;
}

function cellularBand(seed,x,y,scale,distortion,detail){
  const s=Math.max(1e-3,scale);
  const d=Math.max(0,distortion);
  const nx=x/s,ny=y/s;
  const warpX=(valueNoise(seed+11,nx*.77,ny*.77)-.5)*d;
  const warpY=(valueNoise(seed+23,nx*.77+7.13,ny*.77-3.71)-.5)*d;
  const wx=nx+warpX,wy=ny+warpY;
  const cx=Math.floor(wx),cy=Math.floor(wy);
  let first=Infinity,second=Infinity;
  for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){
    const gx=cx+ox,gy=cy+oy;
    const px=gx+hash2(seed+101,gx,gy);
    const py=gy+hash2(seed+211,gx,gy);
    const dx=px-wx,dy=py-wy;
    const dist=dx*dx+dy*dy;
    if(dist<first){second=first;first=dist;}else if(dist<second)second=dist;
  }
  const d1=Math.sqrt(first),d2=Math.sqrt(second);
  // F2-F1 approaches zero along irregular cell borders: a fold valley.
  const gap=d2-d1;
  const crease=1-smoothstep(clamp01(gap/(.13+detail*.15)));
  return -crease*.65 + (d1-.45)*.18;
}

function paperTint(preset){
  if(preset==='Kraft Paper')return [1.08,1.02,.92];
  if(preset==='Heavily Crumpled')return [1.02,.99,.97];
  return [1,1,1];
}

function seedOf(settings){return settings.seed|0;}

export function paperHeightSample(x,y,width,height,settings){
  const s=normalizePaper(settings);
  if(s.strength<=0||s.grainIntensity===0&&s.toneIntensity===0&&s.crumpleDepth===0&&s.crumpleDetail===0&&s.crumpleDistortion===0)return .5;
  const w=Math.max(1,width),h=Math.max(1,height),seed=seedOf(s);
  const nx=x/w,ny=y/h;
  const tone=fbm(seed+31,nx*w/Math.max(8,s.toneScale),ny*h/Math.max(8,s.toneScale),4,2,.52);
  const grain=fbm(seed+71,nx*w/Math.max(2,s.grainScale),ny*h/Math.max(2,s.grainScale),3,2.1,.58);
  const c1=cellularBand(seed+131,x,y,s.crumpleScale,s.crumpleDistortion,s.crumpleDetail);
  const c2=cellularBand(seed+197,x*1.83,y*1.83,Math.max(1,s.crumpleScale*.58),s.crumpleDistortion*1.35,s.crumpleDetail*.8);
  const c3=cellularBand(seed+263,x*3.17,y*3.17,Math.max(1,s.crumpleScale*.29),s.crumpleDistortion*1.7,s.crumpleDetail*.6);
  const crumple=(c1*.85+c2*s.crumpleDetail*.65+c3*s.crumpleDetail*.25)*s.crumpleDepth*s.strength;
  const tonal=(tone-.5)*s.toneIntensity*.14;
  const grit=(grain-.5)*s.grainIntensity*.08;
  return clamp01(.5+crumple+tonal+grit);
}

export function paperPixelSample(x,y,width,height,baseColor,settings){
  const s=normalizePaper(settings);
  const [br,bg,bb,ba]=resolveColor(baseColor);
  const h=paperHeightSample(x,y,width,height,s);
  const left=paperHeightSample(Math.max(0,x-1),y,width,height,s);
  const right=paperHeightSample(Math.min(width-1,x+1),y,width,height,s);
  const up=paperHeightSample(x,Math.max(0,y-1),width,height,s);
  const down=paperHeightSample(x,Math.min(height-1,y+1),width,height,s);
  const nx=(left-right)*8*(.4+s.crumpleDepth*2+s.strength*1.3);
  const ny=(up-down)*8*(.4+s.crumpleDepth*2+s.strength*1.3);
  const nz=1;
  const inv=1/Math.hypot(nx,ny,nz);
  const nxn=nx*inv,nyn=ny*inv,nzn=nz*inv;
  const dir=degToRad(s.lightDirection),el=degToRad(s.lightElevation);
  const lx=Math.cos(dir)*Math.cos(el),ly=Math.sin(dir)*Math.cos(el),lz=Math.sin(el);
  const dot=Math.max(0,nxn*lx+nyn*ly+nzn*lz);
  const baseline=s.ambient+s.lightIntensity*Math.max(0,lz);
  const shade=clamp(1+s.strength*((s.ambient+s.lightIntensity*dot)/Math.max(.001,baseline)-1)*1.15,0,3);
  const grain=fbm(seedOf(s)+911,(x+13.7)/Math.max(2,s.grainScale), (y-5.1)/Math.max(2,s.grainScale), 2,2.4,.58);
  const tone=(h-.5)*s.toneIntensity*s.strength;
  const tint=paperTint(s.preset);
  const contrast=1+tone*.26;
  const fine=hash2(seedOf(s)+401,x,y)-.5;
  const detail=1+((grain-.5)*.12+fine*.04)*s.grainIntensity*s.strength;
  const depth=1+(h-.5)*s.strength*.2;
  const r=clamp255(br*tint[0]*shade*contrast*detail*depth);
  const g=clamp255(bg*tint[1]*shade*(1+tone*.14)*detail*depth);
  const b=clamp255(bb*tint[2]*shade*(1-tone*.08)*detail*depth);
  return {r,g,b,a:ba,height:h,shade};
}

function sampleFromHeight(x,y,width,height,heights,baseColor,settings){
  const s=settings;
  const [br,bg,bb,ba]=resolveColor(baseColor);
  const row=y*width;
  const i=row+x;
  const h=heights[i];
  const left=heights[row+(x>0?x-1:x)];
  const right=heights[row+(x<width-1?x+1:x)];
  const up=heights[(y>0?(y-1)*width:y*width)+x];
  const down=heights[(y<height-1?(y+1)*width:y*width)+x];
  const nx=(left-right)*8*(.4+s.crumpleDepth*2+s.strength*1.3);
  const ny=(up-down)*8*(.4+s.crumpleDepth*2+s.strength*1.3);
  const inv=1/Math.hypot(nx,ny,1);
  const nxn=nx*inv,nyn=ny*inv,nzn=inv;
  const dir=degToRad(s.lightDirection),el=degToRad(s.lightElevation);
  const lx=Math.cos(dir)*Math.cos(el),ly=Math.sin(dir)*Math.cos(el),lz=Math.sin(el);
  const dot=Math.max(0,nxn*lx+nyn*ly+nzn*lz);
  const baseline=s.ambient+s.lightIntensity*Math.max(0,lz);
  const shade=clamp(1+s.strength*((s.ambient+s.lightIntensity*dot)/Math.max(.001,baseline)-1)*1.15,0,3);
  const grain=fbm(seedOf(s)+911,(x+13.7)/Math.max(2,s.grainScale), (y-5.1)/Math.max(2,s.grainScale), 2,2.4,.58);
  const tone=(h-.5)*s.toneIntensity*s.strength;
  const tint=paperTint(s.preset);
  const contrast=1+tone*.26;
  const fine=hash2(seedOf(s)+401,x,y)-.5;
  const detail=1+((grain-.5)*.12+fine*.04)*s.grainIntensity*s.strength;
  const depth=1+(h-.5)*s.strength*.2;
  return {
    r:clamp255(br*tint[0]*shade*contrast*detail*depth),
    g:clamp255(bg*tint[1]*shade*(1+tone*.14)*detail*depth),
    b:clamp255(bb*tint[2]*shade*(1-tone*.08)*detail*depth),
    a:ba,
  };
}

function clamp255(v){return clamp(Math.round(v),0,255);}

function parseHexColor(value){
  const hex=value.replace(/^#/,'').trim();
  if(!/^[0-9a-f]{3,8}$/i.test(hex))return null;
  const expand=v=>v.length===1?v+v:v;
  if(hex.length===3||hex.length===4){
    const r=parseInt(expand(hex[0]),16),g=parseInt(expand(hex[1]),16),b=parseInt(expand(hex[2]),16),a=hex.length===4?parseInt(expand(hex[3]),16):255;
    return [r,g,b,a];
  }
  if(hex.length===6||hex.length===8){
    const r=parseInt(hex.slice(0,2),16),g=parseInt(hex.slice(2,4),16),b=parseInt(hex.slice(4,6),16),a=hex.length===8?parseInt(hex.slice(6,8),16):255;
    return [r,g,b,a];
  }
  return null;
}

function parseRgbColor(value){
  const m=value.trim().match(/^rgba?\(\s*([\d.]+%?)\s*,\s*([\d.]+%?)\s*,\s*([\d.]+%?)(?:\s*,\s*([\d.]+))?\s*\)$/i);
  if(!m)return null;
  const to255=v=>v.endsWith('%')?clamp(Math.round(parseFloat(v)*2.55),0,255):clamp(Math.round(parseFloat(v)),0,255);
  const a=m[4]==null?255:clamp(Math.round(parseFloat(m[4])*255),0,255);
  return [to255(m[1]),to255(m[2]),to255(m[3]),a];
}

let colorProbeContext=null;
function probeColorContext(){
  if(colorProbeContext!==null)return colorProbeContext;
  if(typeof document==='undefined'||!document.createElement){colorProbeContext=false;return colorProbeContext;}
  try{
    const canvas=document.createElement('canvas');
    colorProbeContext=canvas?.getContext?.('2d')||false;
  }catch{colorProbeContext=false;}
  return colorProbeContext;
}

const colorCache=new Map();
function resolveColor(value){
  if(Array.isArray(value)&&value.length>=3)return [clamp255(value[0]),clamp255(value[1]),clamp255(value[2]),clamp255(value[3]??255)];
  if(value&&typeof value==='object'){
    const r='r' in value?value.r:value[0],g='g' in value?value.g:value[1],b='b' in value?value.b:value[2],a='a' in value?value.a:value[3];
    if(Number.isFinite(r)&&Number.isFinite(g)&&Number.isFinite(b))return [clamp255(r),clamp255(g),clamp255(b),clamp255(a??255)];
  }
  const key=String(value??'#e9dcc9');
  if(colorCache.has(key))return [...colorCache.get(key)];
  let parsed=parseHexColor(key)||parseRgbColor(key);
  const ctx=probeColorContext();
  if(!parsed&&ctx){
    try{
      const fill=ctx.fillStyle;
      ctx.fillStyle='#000';
      ctx.fillStyle=key;
      const serialized=String(ctx.fillStyle);
      ctx.fillStyle=fill;
      parsed=parseHexColor(serialized)||parseRgbColor(serialized);
    }catch{}
  }
  if(!parsed)parsed=[233,220,201,255];
  colorCache.set(key,parsed);
  return [...parsed];
}

function createImageDataLike(ctx,width,height){
  if(ctx?.createImageData)return ctx.createImageData(width,height);
  if(typeof ImageData==='function')return new ImageData(width,height);
  return {width,height,data:new Uint8ClampedArray(width*height*4)};
}

function sizeFor(width,height,maxEdge){
  const w=Math.max(1,Math.floor(width||1)),h=Math.max(1,Math.floor(height||1));
  const longest=Math.max(w,h);
  if(longest<=maxEdge)return {width:w,height:h};
  const scale=maxEdge/longest;
  return {width:Math.max(1,Math.round(w*scale)),height:Math.max(1,Math.round(h*scale))};
}

function makeCanvas(width,height){
  if(typeof document!=='undefined'&&document.createElement){
    const canvas=document.createElement('canvas');
    canvas.width=width;
    canvas.height=height;
    return canvas;
  }
  if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(width,height);
  return null;
}

function renderPaper(canvas,width,height,baseColor,settings){
  const ctx=canvas.getContext?.('2d');
  if(!ctx)return null;
  const image=createImageDataLike(ctx,width,height);
  const data=image.data;
  const heights=new Float32Array(width*height);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)heights[y*width+x]=paperHeightSample(x,y,width,height,settings);
  for(let y=0;y<height;y++){
    for(let x=0;x<width;x++){
      const color=sampleFromHeight(x,y,width,height,heights,baseColor,settings);
      const o=(y*width+x)*4;
      data[o]=color.r;data[o+1]=color.g;data[o+2]=color.b;data[o+3]=color.a;
    }
  }
  ctx.putImageData(image,0,0);
  return canvas;
}

export class PaperMaterial{
  constructor({maxEdge=MAX_EDGE_DEFAULT,cacheLimit=12}={}){
    this.maxEdge=maxEdge;
    this.cacheLimit=cacheLimit;
    this.cache=new Map();
    this.generationCount=0;
    this.lastKey='';this.pendingKey='';this.pendingAt=0;this.lastCanvas=null;
  }

  get(width,height,baseColor,settings){
    const normalized=normalizePaper(settings);
    if(normalized.preset==='Flat Colour'||normalized.strength===0){
      this.lastKey='flat';
      return null;
    }
    const bounded=sizeFor(width,height,this.maxEdge);
    const key=JSON.stringify([bounded.width,bounded.height,baseColor,normalized]);
    this.lastKey=key;
    if(this.cache.has(key)){this.lastCanvas=this.cache.get(key);return this.lastCanvas;}
    const now=typeof performance==='undefined'?Date.now():performance.now();
    if(this.lastCanvas&&typeof requestAnimationFrame==='function'){if(this.pendingKey!==key){this.pendingKey=key;this.pendingAt=now;return this.lastCanvas;}if(now-this.pendingAt<100)return this.lastCanvas;}
    const canvas=makeCanvas(bounded.width,bounded.height);
    if(!canvas)return null;
    const rendered=renderPaper(canvas,bounded.width,bounded.height,baseColor,normalized);
    if(!rendered)return null;
    this.cache.set(key,rendered);this.lastCanvas=rendered;this.pendingKey='';
    this.generationCount++;
    if(this.cache.size>this.cacheLimit)this.cache.delete(this.cache.keys().next().value);
    return rendered;
  }
}
