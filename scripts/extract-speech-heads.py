#!/usr/bin/env python3
"""Head Lab lossless cells + editable REST-relative upper-face registration."""
from pathlib import Path
from PIL import Image,ImageChops,ImageStat,ImageDraw
import hashlib,json,importlib.util
ROOT=Path(__file__).resolve().parents[1];BASE=ROOT/'public/assets/characters/bharat/talking'
spec=importlib.util.spec_from_file_location('registration',Path(__file__).with_name('asset-registration.py'));registration=importlib.util.module_from_spec(spec);spec.loader.exec_module(registration)
shapes=['REST','MBP','EE','EH','AH','OH','OO','FV'];sprites=[];sources=[];rest_height=None
contact=Image.new('RGB',(8*150,9*190),'#202020');draw=ImageDraw.Draw(contact)
for row,(orientation,yaw,pitch) in enumerate([('front',0,0),('left15',-15,0),('right15',15,0),('up15',0,-15),('down15',0,15),('up15_left15',-15,-15),('up15_right15',15,-15),('down15_left15',-15,15),('down15_right15',15,15)]):
 path=BASE/'sources'/f'head_speech_{orientation}_v01.png';im=Image.open(path).convert('RGBA');alpha=im.getchannel('A');hist=alpha.histogram()
 sources.append(dict(file=path.name,width=im.width,height=im.height,sha256=hashlib.sha256(path.read_bytes()).hexdigest(),realAlpha=hist[0]>0 and hist[255]>0,transparentPixels=hist[0],faintAlphaPixels=sum(hist[1:8])))
 crops=[im.crop((i%4*im.width//4,i//4*im.height//2,(i%4+1)*im.width//4,(i//4+1)*im.height//2)) for i in range(8)]
 rx,ry,rb=registration.neck_anchor(crops[0].getchannel('A'));height=ry-rb[1]
 if rest_height is None:rest_height=height
 scale=1 if pitch else rest_height/height # preserve authored pitch foreshortening
 scale_reference='native'
 if orientation=='down15':down_rest_height=height
 if orientation=='down15_right15':
  scale=down_rest_height/height # different source resolution: one same-pitch anatomical REST span correction
  scale_reference='speech-down15-REST'
 sx=im.width/2720;sy=im.height/1530
 facebox=(round(180*sx),round(90*sy),round(500*sx),round(370*sy))
 ref=crops[0].convert('L').crop(facebox).resize((160,140))
 for i,crop in enumerate(crops):
  nx,ny,bb=registration.neck_anchor(crop.getchannel('A'));gray=crop.convert('L')
  def error(dx,dy):
   candidate=gray.crop(tuple(v+(dx if j%2==0 else dy) for j,v in enumerate(facebox))).resize((160,140));return ImageStat.Stat(ImageChops.difference(ref,candidate)).mean[0]
  dx,dy=min(((dx,dy) for dx in range(-8,9) for dy in range(-8,9)),key=lambda p:error(*p)) if i else (0,0)
  px=min(crop.width,max(0,round(rx+dx,2)));py=min(crop.height,max(0,ry+dy)) # preserve fitted transform even when its virtual anchor falls just beyond a crop
  ident=f'speech-{orientation}-{shapes[i]}';out=BASE/'sprites'/f'{ident}.png';crop.save(out);assert Image.open(out).convert('RGBA').tobytes()==crop.tobytes()
  box=[i%4*im.width//4,i//4*im.height//2,(i%4+1)*im.width//4,(i//4+1)*im.height//2]
  s=dict(id=ident,orientation=orientation,mouth=i,shape=shapes[i],yaw=yaw,pitch=pitch,reference=False,image=f'/assets/characters/bharat/talking/sprites/{ident}.png',sourceImage=f'/assets/characters/bharat/talking/sources/{path.name}',sourceCrop=box,width=crop.width,height=crop.height,pivotX=px,pivotY=py,offsetX=round(px-rx-dx,2),offsetY=py-ry-dy,registrationScale=round(scale,6),anatomicalScaleReference=scale_reference,restHairToNeckSpan=height,upperFaceRegion=list(facebox),solidBounds=list(bb),neckClipped=bb[3]>=crop.height,decodedRgbaSha256=hashlib.sha256(crop.tobytes()).hexdigest(),measuredNeck=[nx,ny],upperFaceShift=[dx,dy],upperFaceMeanError=round(error(dx,dy),3),neckResidual=[round((nx-rx-dx)*scale,2),round((ny-ry-dy)*scale,2)])
  sprites.append(s);thumb=crop.copy();thumb.thumbnail((140,160));contact.paste(thumb,(i*150,row*190),thumb);draw.text((i*150+4,row*190+167),f'{orientation} {shapes[i]}',fill='white')
manifest=dict(version=1,sources=sources,sprites=sprites,registrationNote='Head Lab terminal neck-band anchor, local REST upper-face translation fit ±8px; Yaw series retain existing hair-to-neck scale. Pitched series retain native scale to preserve foreshortening; different-resolution Down-right uses a single same-pitch REST hair-to-neck correction against Down; each uses its REST neck anchor and upper-face landmarks. Nominal angles are approximate, not measured. Pixels unchanged; all corrections editable.')
(BASE/'atlas.json').write_text(json.dumps(manifest,indent=2)+'\n');contact.save(ROOT/'tools/talking-atlas-inspection.jpg')
print(f'72 lossless sprites; source alpha preserved; {sum(s["neckClipped"] for s in sprites)} source-edge flags retained.');print('Max provisional neck residual X/Y:',*[max(abs(s['neckResidual'][i]) for s in sprites) for i in range(2)])
for s in sprites:print(s['id'],s['upperFaceShift'],s['registrationScale'],s['neckResidual'])
