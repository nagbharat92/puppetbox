from pathlib import Path
from PIL import Image, ImageDraw
p = Path('docs/visuals/living-type-v02')
sheet = Image.new('RGB', (1160, 1080), '#202122')
draw = ImageDraw.Draw(sheet)
names = ['Monumental','Extreme Hierarchy','Fitted','Editorial','Echo','Playful','Architectural','Quiet']
for i, name in enumerate(names):
    im = Image.open(p / f'{i+1:02}.png')
    im.thumbnail((270,480))
    x, y = (i % 4)*290+10, (i // 4)*540+30
    sheet.paste(im,(x,y))
    draw.text((x,y-21),f'{i+1:02}  {name}',fill='#eee8d8')
sheet.save(p / 'contact-sheet.png')
