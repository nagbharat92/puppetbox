"""Lossless alpha-component extraction. No model, alpha cleanup or artwork resampling."""
from PIL import Image
from pathlib import Path
import hashlib,json
ROOT=Path(__file__).resolve().parents[1];BASE=ROOT/'public/assets/characters/floral/character'
CATEGORIES={'discovery':['confident','baffled','eureka','delighted'],'reaction':['curious','skeptical','astonished','defeated'],'personality':['mischievous','awkward','impatient','unimpressed'],'presentation':['indicating','comparing','grand_reveal','welcoming'],'physical_comedy':['pulling','pushing','balancing','exhausted']}
def sha(b):return hashlib.sha256(b).hexdigest()
def components(im):
 a=im.getchannel('A').tobytes();w,h=im.size;parents=[];runs=[];previous=[]
 def root(i):
  while parents[i]!=i:parents[i]=parents[parents[i]];i=parents[i]
  return i
 for y in range(h):
  row=a[y*w:(y+1)*w];current=[];x=0;j=0
  while x<w:
   if not row[x]:x+=1;continue
   start=x
   while x<w and row[x]:x+=1
   i=len(parents);parents.append(i);runs.append((y,start,x));current.append(i)
   while j<len(previous) and runs[previous[j]][2]<start:j+=1
   k=j
   while k<len(previous) and runs[previous[k]][1]<=x:
    parents[root(i)]=root(previous[k]);k+=1
  previous=current
 groups={}
 for i,run in enumerate(runs):groups.setdefault(root(i),[]).append(run)
 return sorted(groups.values(),key=lambda rs:sum(r-l for y,l,r in rs),reverse=True)
sprites=[];sources=[];report=[]
for n,(cat,poses) in enumerate(CATEGORIES.items(),1):
 path=BASE/'sources'/f'character_acting_study_v0{n}.png';im=Image.open(path);assert im.mode=='RGBA';a=im.getchannel('A');assert a.getextrema()==(0,255);groups=components(im)
 def bounds(rs):return [min(l for y,l,r in rs),min(y for y,l,r in rs),max(r for y,l,r in rs),max(y for y,l,r in rs)+1]
 main=sorted(groups[:4],key=lambda rs:bounds(rs)[0]);areas=[sum(r-l for y,l,r in rs) for rs in main];print(path.name,'main areas',areas,'components',len(groups));assert min(areas)>150000,'Characters are not individually extractable'
 boxes=[bounds(rs) for rs in main];primary=[list(rs) for rs in main]
 # Preserve detached fibres/residual alpha by assigning every small component to nearest main silhouette box.
 for rs in groups[4:]:
  b=bounds(rs);cx=(b[0]+b[2])/2;cy=(b[1]+b[3])/2
  distance=lambda q:max(q[0]-cx,0,cx-q[2])**2+max(q[1]-cy,0,cy-q[3])**2
  main[min(range(4),key=lambda i:distance(boxes[i]))].extend(rs)
 sources.append({'file':path.name,'width':im.width,'height':im.height,'sha256':sha(path.read_bytes()),'alphaZeroPixels':a.histogram()[0]})
 for pose,rs,core in zip(poses,main,primary):
  b=bounds(rs);out=im.crop(b);mask=Image.new('L',out.size);pix=mask.load()
  for y,l,r in rs:
   for x in range(l,r):pix[x-b[0],y-b[1]]=a.getpixel((x,y))
  out.putalpha(mask);dest=BASE/'sprites'/f'{pose}.png';out.save(dest)
  decoded=Image.open(dest);assert decoded.tobytes()==out.tobytes()
  # Verify every retained nonzero-alpha pixel has the original four channels, at native coordinates.
  raw=decoded.tobytes();orig=im.crop(b).tobytes()
  assert all(raw[i:i+4]==orig[i:i+4] for i in range(0,len(raw),4) if raw[i+3])
  solid=Image.new('L',out.size);sp=solid.load()
  for yy,ll,rr in core:
   for xx in range(ll,rr):
    if a.getpixel((xx,yy))>=128:sp[xx-b[0],yy-b[1]]=255
  sb=solid.getbbox();ground=sb[3]-1
  # Ground centre uses lowest supporting shoe band, not the entire arm-spanning bounding box.
  shoe=solid.crop((0,max(sb[1],ground-140),out.width,ground+1));band=shoe.getbbox();gx=(band[0]+band[2])/2
  sprites.append({'id':pose,'category':cat,'image':f'/assets/characters/floral/character/sprites/{pose}.png','source':path.name,'crop':b,'width':out.width,'height':out.height,'rgbaSha256':sha(raw),'solidBounds':sb,'registration':{'groundX':gx,'groundY':ground,'attachmentX':gx,'attachmentY':ground-30,'offsetX':0,'offsetY':0,'scale':1},'landmarks':{'headTop':sb[1],'groundY':ground,'scaleBasis':'native same-resolution source proportions; no bounding-box normalization'},'sourceEdge':b[0]==0 or b[1]==0 or b[2]==im.width or b[3]==im.height})
 report.append({'sheet':path.name,'poses':poses,'mainComponentAreas':areas,'detachedAlphaComponents':len(groups)-4,'foregroundPixelsPreserved':True})
wardrobe=BASE/'sources/character_wardrobe_master_v01.png';im=Image.open(wardrobe);sources.insert(0,{'file':wardrobe.name,'width':im.width,'height':im.height,'sha256':sha(wardrobe.read_bytes())})
manifest={'version':1,'id':'floral-performer-v01','name':'Floral sweater performer','referencePose':'confident','nativeHeight':1280,'sources':sources,'poses':sprites}
(BASE/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n');(BASE/'extraction-report.json').write_text(json.dumps({'version':1,'method':'Nonzero-alpha connected components, detached components retained with nearest character; native lossless RGBA. Transparent RGB retained; only alpha belonging to another character excluded.','sheets':report,'sourceEdgePoses':[s['id'] for s in sprites if s['sourceEdge']]},indent=2)+'\n')
print('Verified 20 pixel-exact foreground sprites')
