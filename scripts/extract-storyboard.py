"""Native pixel crops at visually inspected drawn borders, never equal sheet cells."""
from PIL import Image
from pathlib import Path
import json, hashlib
root=Path('public/assets/storyboard/first-film-v01')
# Coordinates inspected on 1200px reference views, refined using long dark border projections.
refs=[(1200,675,[(407,44,585,338),(615,44,793,338),(407,358,585,652),(615,358,793,652)]),(1200,1200,[(41,79,300,601),(327,79,586,601),(614,79,873,601),(900,79,1159,601),(41,637,300,1160),(327,637,586,1160),(614,637,873,1160),(900,637,1159,1160)])]
report=[]
for sheet,(rw,rh,boxes) in enumerate(refs,1):
 source=root/'originals'/f'puppet_box_storyboard_sheet_{sheet:02}_v01.jpg'
 im=Image.open(source).convert('RGB'); gray=im.convert('L'); sx,sy=im.width/rw,im.height/rh
 for box in boxes:
  l,t,r,b=[round(v*s) for v,s in zip(box,[sx,sy,sx,sy])]
  def border(v,axis,lo,hi):
   candidates=range(v-4,v+5)
   return min(candidates,key=lambda c:sum(gray.getpixel((c,p) if axis=='x' else (p,c)) for p in range(lo+8,hi-8)))
  l=border(l,'x',t,b);r=border(r,'x',t,b);t=border(t,'y',l,r);b=border(b,'y',l,r)
  bounds=(l,t,r+1,b+1);crop=im.crop(bounds);n=len(report)+1;name=f'puppet_box_storyboard_{n:02}_v01.png';crop.save(root/name)
  assert Image.open(root/name).tobytes()==crop.tobytes()
  report.append(dict(panel=n,sheet=sheet,bounds=list(bounds),size=list(crop.size),image='/assets/storyboard/first-film-v01/'+name,sourceSha256=hashlib.sha256(source.read_bytes()).hexdigest()))
(root/'extraction.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
