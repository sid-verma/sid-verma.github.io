from pathlib import Path
import json,hashlib
from PIL import Image
root=Path(__file__).resolve().parents[1]
source=root/'assets/images/home/renaissance-topic-sheet.jpg'
out=root/'assets/images/sequences/provisional';out.mkdir(parents=True,exist_ok=True)
im=Image.open(source).convert('RGB')
# The supplied contact sheet contains six rectangular scenes (two columns,
# three rows). These are provisional crops, NOT newly commissioned artworks.
regions=[(0,0,768,341),(768,0,1536,341),(0,341,768,682),(768,341,1536,682),(0,682,768,1024),(768,682,1536,1024)]
manifest=[]
for state in range(9):
    region=im.crop(regions[state%6]);w,h=region.size
    side=min(w,h);frac=[.05,.45,.9,.25,.65,.1,.5,.8,.3][state]
    x=int((w-side)*frac)
    square=region.crop((x,0,x+side,side)).resize((900,900),Image.Resampling.LANCZOS)
    square.save(out/f'composition-{state}.webp',quality=88)
    for row in range(3):
        for col in range(3):
            p=out/f'state-{state}-cell-{row*3+col}.webp'
            square.crop((col*300,row*300,(col+1)*300,(row+1)*300)).save(p,quality=88)
            manifest.append({'file':str(p.relative_to(root)),'state':state,'cell':row*3+col,'width':300,'height':300,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'provenance':'provisional crop of existing repository contact sheet'})
(out/'manifest.json').write_text(json.dumps(manifest,indent=2))
print(json.dumps({'compositions':9,'fragments':len(manifest),'status':'provisional-existing-art-crops'}))
