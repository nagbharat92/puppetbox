#!/usr/bin/env python3
"""Lossless source-cell extraction; provisional anatomical neck-base registration."""
from pathlib import Path
from PIL import Image, ImageDraw
import json, hashlib
import importlib.util
_spec=importlib.util.spec_from_file_location("asset_registration",Path(__file__).with_name("asset-registration.py"));_registration=importlib.util.module_from_spec(_spec);_spec.loader.exec_module(_registration)
neck_anchor=_registration.neck_anchor
ROOT=Path(__file__).resolve().parents[1]
BASE=ROOT/'public/assets/characters/bharat/head'
YAW=[-45,-30,-15,0,15,30,45]
SHEETS=[(-30,'head_rotation_pitch_up30_v01.png'),(-15,'head_rotation_pitch_up15_v01.png'),(0,'head_rotation_horizontal_v01.png'),(15,'head_rotation_pitch_down15_v01.png'),(30,'head_rotation_pitch_down30_v01.png')]
sprites=[];sources=[]
def extract(name,count,pitches=None,pitch=None,reference=False):
 im=Image.open(BASE/'sources'/name).convert('RGBA'); alpha=im.getchannel('A'); sources.append({'file':name,'width':im.width,'height':im.height,'sha256':hashlib.sha256((BASE/'sources'/name).read_bytes()).hexdigest(),'realAlpha':True,'transparentPixels':alpha.histogram()[0],'faintAlphaPixels':sum(alpha.histogram()[1:8])})
 for i in range(count):
  if count==1:
   solid=alpha.point(lambda a:255 if a>=128 else 0).getbbox();l,t,r,b=solid; box=(max(0,l-16),max(0,t-16),min(im.width,r+16),min(im.height,b+16))
  elif reference:
   l=round(i*im.width/count);r=round((i+1)*im.width/count);cell=alpha.crop((l,0,r,im.height)).point(lambda a:255 if a>=128 else 0);bb=cell.getbbox();box=(l,max(0,bb[1]-16),r,min(im.height,bb[3]+16))
  else:box=(round(i*im.width/count),0,round((i+1)*im.width/count),im.height)
  crop=im.crop(box);a=crop.getchannel("A");px,py,bb=neck_anchor(a)
  y=0 if reference else YAW[i];p=(pitches[i] if pitches else pitch)
  ident=('reference-neutral' if count==1 else f'reference-p{p:+d}' if reference else f'head-y{y:+d}-p{p:+d}')
  output=BASE/'sprites'/f'{ident}.png';crop.save(output)
  assert Image.open(output).convert('RGBA').tobytes()==crop.tobytes()
  sprites.append({'id':ident,'sourceImage':f'/assets/characters/bharat/head/sources/{name}','image':f'/assets/characters/bharat/head/sprites/{ident}.png','sourceCrop':list(box),'width':crop.width,'height':crop.height,'yaw':y,'pitch':p,'pivotX':round(px,2),'pivotY':py,'offsetX':0,'offsetY':0,'registrationScale':1,'reference':reference,'solidBounds':list(bb),'neckClipped':bb[3]>=crop.height,'decodedRgbaSha256':hashlib.sha256(crop.tobytes()).hexdigest()})
for pitch,name in SHEETS:extract(name,7,pitch=pitch)
extract('head_neutral_front_v01.png',1,pitch=0,reference=True)
extract('head_rotation_vertical_v01.png',5,pitches=[-30,-15,0,15,30],reference=True)
# Only the separate, higher-resolution reference series gets a common series scale.
central=next(s for s in sprites if not s['reference'] and s['yaw']==s['pitch']==0)
referenceCentral=next(s for s in sprites if s['id']=='reference-p+0')
for s in sprites:
 if s['reference']:
  basis=referenceCentral if s['id'].startswith('reference-p') else s
  s['registrationScale']=round((central['pivotY']-central['solidBounds'][1])/(basis['pivotY']-basis['solidBounds'][1]),5)
manifest={'version':1,'yawValues':YAW,'pitchValues':[-30,-15,0,15,30],'sources':sources,'sprites':sprites,'registrationNote':'Provisional terminal neck-band centroid. Horizontal source necks touch bottom image edge. No per-pose bounding-box normalization.'}
(BASE/'atlas.json').write_text(json.dumps(manifest,indent=2)+'\n')
contact=Image.new('RGB',(7*180,5*190),(32,32,32));d=ImageDraw.Draw(contact)
for i,s in enumerate(sprites[:35]):
 im=Image.open(BASE/'sprites'/f"{s['id']}.png");im.thumbnail((180,164));x=(i%7)*180;y=(i//7)*190;contact.paste(im,(x+(180-im.width)//2,y),im);d.text((x+6,y+170),f"yaw {s['yaw']:+} pitch {s['pitch']:+}",fill='white')
contact.save(ROOT/'tools/head-atlas-inspection.jpg')
print(f'Extracted {len(sprites)} pixel-exact PNG crops; primary 35, references 6. Clipped necks: {sum(s["neckClipped"] for s in sprites)}')
