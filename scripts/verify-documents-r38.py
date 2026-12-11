from pathlib import Path
import fitz,json,re
from PIL import Image,ImageDraw
root=Path('/workspace/scratch/69a8ce580995');out=root/'rb38-output';temp=root/'tmp/rb38-render';temp.mkdir(parents=True,exist_ok=True)
thumbs=[];records=[]
for p in sorted(out.glob('*.pdf')):
 doc=fitz.open(p);texts=[]
 for i,page in enumerate(doc):
  text=page.get_text();texts.append(text)
  if re.search(r'Boulanger|Bellanger',text,re.I):raise ValueError('Wrong name '+p.name)
  if '\ufffd' in text:raise ValueError('Missing glyph '+p.name)
  for block in page.get_text('blocks'):
   if block[0]<-1 or block[1]<-1 or block[2]>page.rect.width+1 or block[3]>page.rect.height+1:raise ValueError(f'Outside page: {p.name} {i+1} {block[:4]}')
  pix=page.get_pixmap(matrix=fitz.Matrix(1.2,1.2));im=Image.frombytes('RGB',[pix.width,pix.height],pix.samples);im.save(temp/(p.stem+f'-{i+1}.png'));im.thumbnail((285,375));box=Image.new('RGB',(305,410),'#e3e8ed');box.paste(im,((305-im.width)//2,8));ImageDraw.Draw(box).text((5,389),p.stem.replace('Remi_Belanger_','')[:35]+f' {i+1}',fill='black');thumbs.append(box)
 records.append({'file':p.name,'pages':len(doc),'text_characters':len(''.join(texts))})
for start in range(0,len(thumbs),12):
 batch=thumbs[start:start+12];sheet=Image.new('RGB',(1220,410*((len(batch)+3)//4)),'white')
 for j,im in enumerate(batch):sheet.paste(im,((j%4)*305,(j//4)*410))
 sheet.save(temp/f'controle-{start//12+1}.jpg')
(root/'rb38-document-checks.json').write_text(json.dumps({'pdfs':records,'pages_rendered':len(thumbs),'checks':['page bounds','name','replacement glyph','rendering']},indent=2))
print({'pdfs':len(records),'pages_rendered':len(thumbs)})
