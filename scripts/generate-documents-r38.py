from pathlib import Path
import sys,runpy,json,shutil,zipfile,hashlib,re
from xml.sax.saxutils import escape
from reportlab.pdfgen import canvas
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import ImageReader
from reportlab.graphics import renderPDF
from reportlab.graphics.barcode import qr
from reportlab.graphics.shapes import Drawing
import fitz
from pypdf import PdfReader,PdfWriter
from pypdf.generic import RectangleObject
ROOT=Path(__file__).resolve().parents[1]
IN=Path('/workspace/scratch/69a8ce580995/rb38-input')
OUT=Path('/workspace/scratch/69a8ce580995/rb38-output');OUT.mkdir(exist_ok=True)
data=runpy.run_path(str(ROOT/'sources/documents-r38.py'));DOCS=data['DOCS'];SOURCES=data['SOURCES']
MODELS=json.loads((ROOT/'sources/models-r38.json').read_text())
NAVY=colors.HexColor('#082B57');ORANGE=colors.HexColor('#FF5A0A');INK=colors.HexColor('#172B3E');GRAY=colors.HexColor('#526477')
for name,file in [('Body','DejaVuSans.ttf'),('Bold','DejaVuSans-Bold.ttf')]:pdfmetrics.registerFont(TTFont(name,'/usr/share/fonts/truetype/dejavu/'+file))
W,H=612,792;M=48;CONTENT=W-2*M
logo=IN/'textile/RB_Chemise_Marine_Orange_80mm.png'
logo_svg=IN/'textile/RB_Chemise_Marine_Orange_80mm.svg'
bodyStyle=ParagraphStyle('body',fontName='Body',fontSize=10.8,leading=16,textColor=INK,spaceAfter=9)
subStyle=ParagraphStyle('sub',fontName='Bold',fontSize=12.4,leading=17,textColor=NAVY)
titleStyle=ParagraphStyle('title',fontName='Bold',fontSize=23,leading=28,textColor=NAVY)
smallStyle=ParagraphStyle('small',fontName='Body',fontSize=9.2,leading=13,textColor=GRAY)

def para(c,text,x,y,width,style):
 p=Paragraph(escape(text).replace('\n','<br/>'),style);pw,ph=p.wrap(width,1000);p.drawOn(c,x,y-ph);return y-ph

def header(c,docname,lang,page,total):
 c.setFillColor(colors.white);c.rect(0,0,W,H,fill=1,stroke=0)
 c.drawImage(str(logo),M,H-83,width=65,height=40.8,mask='auto')
 c.setFillColor(NAVY);c.setFont('Bold',11);c.drawString(M+82,H-51,'RÉMI BÉLANGER')
 c.setFont('Body',9);c.drawString(M+82,H-66,'Résidentiel et commercial' if lang=='fr' else 'Residential and commercial')
 c.setFont('Body',8.5);c.drawString(M+82,H-81,docname)
 c.setStrokeColor(ORANGE);c.setLineWidth(1);c.line(M,H-96,W-M,H-96)
 c.setFillColor(GRAY);c.setFont('Body',8);c.drawString(M,30,'R38 · 22 NOV 2026 · '+('PROPOSITION PRIVÉE' if lang=='fr' else 'PRIVATE PROPOSAL'))
 c.drawRightString(W-M,30,f'{page} / {total}')
 c.setTitle('Rémi Bélanger — '+docname);c.setAuthor('Dossier Rémi Bélanger');return H-117

def render_doc(slug,lang):
 idx=0 if lang=='fr' else 1;doc=DOCS[slug];out=OUT/('Remi_Belanger_'+slug+('' if lang=='fr' else '_EN')+'.pdf');c=canvas.Canvas(str(out),pagesize=(W,H));texts=[]
 for pi,(fr,en,secs) in enumerate(doc['pages']):
  y=header(c,doc['titles'][idx],lang,pi+1,len(doc['pages']));h=(fr,en)[idx]
  y=para(c,h,M,y,CONTENT,titleStyle)-20;texts.append(h)
  if slug=='Agents_et_modeles' and pi==1:
   secs=[]
   for kind,titles in [('reply',('Réponse','Reply')),('clarify',('Précisions','Clarifications')),('followup',('Relance','Follow-up'))]:
    b=MODELS[lang][kind]['body'];secs.append((titles[0],titles[1],b,b))
  elif slug=='Agents_et_modeles' and pi==2:
   b=MODELS[lang]['quote']['body'];secs=[('Trame à compléter','Structure to complete',b,b),('Avant l’approbation','Before approval','Remplace chaque crochet, vérifie le montant, les taxes et les conditions. Ce modèle ne constitue pas une soumission prête à signer.','Replace every bracketed field and check the amount, taxes and terms. This template is not a quote ready to sign.')]
  elif slug=='Agents_et_modeles' and pi==3:
   secs=list(secs);b=MODELS[lang]['social']['body'];secs[0]=(secs[0][0],secs[0][1],b,b)
  for si,(sf,se,bf,be) in enumerate(secs):
   heading=(sf,se)[idx];body=(bf,be)[idx]
   y=para(c,heading,M,y,CONTENT,subStyle)-7
   if slug=='Dossier_accompagnement_et_benchmark' and pi==5 and si==0:
    for ref,f,e,url in SOURCES:
     p=Paragraph('<link href="'+escape(url,{'"':'&quot;'})+'" color="#082B57">'+escape(ref+' · '+(f,e)[idx])+'</link>',bodyStyle);_,ph=p.wrap(CONTENT,1000);p.drawOn(c,M,y-ph);y-=ph+7
    texts.append('\n'.join(x[3] for x in SOURCES));y-=7
   elif body:y=para(c,body,M,y,CONTENT,bodyStyle)-15
   texts.extend([heading,body])
  if y<55:raise ValueError(f'Overflow {out.name} page{pi+1}: y={y}')
  c.showPage()
 c.save();out.with_suffix('.txt').write_text('\n\n'.join(texts),encoding='utf-8');return out

for slug in DOCS:
 for lang in ['fr','en']:render_doc(slug,lang)

# Keep the reviewed French client brochure and print masters unchanged.
for name in ['Remi_Belanger_Plaquette_presentation.pdf','Remi_Belanger_Carte_visite_apercu.pdf','Remi_Belanger_Carte_visite_impression.pdf','Remi_Belanger_Fiche_impression_chemise.pdf','Remi_Belanger_Logo_Textile_Atelier.zip']:
 shutil.copy2(IN/name,OUT/name)

def qr_draw(c,x,y,size):
 w=qr.QrCodeWidget('mailto:info.remibelanger@gmail.com');a,b,xx,yy=w.getBounds();d=Drawing(size,size,transform=[size/(xx-a),0,0,size/(yy-b),0,0]);d.add(w);renderPDF.draw(d,c,x,y)
logo_slots={}
def logo_draw(c,x,y,width,white=False):
 height=width*50.2/80
 logo_slots.setdefault(str(c._filename),[]).append((c._pageNumber-1,x,y,width,height,white))
 return height
def stamp_logos(path):
 path=str(path)
 slots=logo_slots.pop(path,[])
 if not slots:return
 doc=fitz.open(path)
 for page_index,x,y,w,h,white in slots:
  src=fitz.open(IN/('textile/RB_Chemise_Blanc_Orange_80mm.pdf' if white else 'textile/RB_Chemise_Marine_Orange_80mm.pdf'))
  page=doc[page_index];ph=page.rect.height
  page.show_pdf_page(fitz.Rect(x,ph-y-h,x+w,ph-y),src,0)
 tmp=path+'.tmp';doc.save(tmp);doc.close();Path(tmp).replace(path)


# English client brochure mirrors the approved French content and portrait placement.
p=OUT/'Remi_Belanger_Plaquette_presentation_EN.pdf';c=canvas.Canvas(str(p),pagesize=(W,H))
y=header(c,'Client brochure','en',1,2)
para(c,'Your space.\nYour project.',M,y-6,270,ParagraphStyle('hero',parent=titleStyle,fontSize=31,leading=37))
para(c,'An idea to bring to life?\nLet’s start with a conversation.',M,y-112,270,bodyStyle)
c.setFillColor(colors.HexColor('#eff4f7'));c.roundRect(350,329,198,280,14,fill=1,stroke=0)
c.drawImage(ImageReader(str(ROOT/'public/media/remi-biographie-r21.webp')),360,340,width=180,height=256,preserveAspectRatio=True,anchor='c',mask='auto')
for i,t in enumerate(['Renovation.','Improvements.','Maintenance.']):para(c,t,M,420-i*37,260,ParagraphStyle('universe',parent=subStyle,fontSize=19,leading=25,textColor=ORANGE if i==2 else NAVY))
para(c,'Work and renovations for residential and commercial spaces. The first conversation helps clarify your needs, what may be possible and the next steps.',M,250,CONTENT,bodyStyle)
c.setFillColor(NAVY);c.roundRect(M-10,91,CONTENT+20,76,12,fill=1,stroke=0)
para(c,'Have a project in mind?',M+8,146,CONTENT-16,ParagraphStyle('cta1',parent=subStyle,textColor=colors.white))
para(c,'info.remibelanger@gmail.com',M+8,119,CONTENT-16,ParagraphStyle('cta2',parent=bodyStyle,textColor=colors.white))
para(c,'PRESENTATION PROOF · SERVICES AND PROFESSIONAL INFORMATION TO CONFIRM',M,66,CONTENT,smallStyle);c.showPage()
y=header(c,'Client brochure','en',2,2);y=para(c,'Let’s prepare your project together.',M,y,CONTENT,titleStyle)-26
for title,body in [('Your idea','Explain what you would like to change, improve or maintain.'),('The useful details','Tell us the area, your expectations and your preferred time frame. Photos can help prepare the conversation.'),('The next steps','The possible work, availability and quote are discussed with Rémi before any commitment.')]:
 row_y=y
 c.setFillColor(colors.HexColor('#eff4f7'));c.roundRect(M-10,row_y-75,CONTENT+20,91,10,fill=1,stroke=0)
 body_y=para(c,title,M+6,row_y,CONTENT-12,subStyle)-8;para(c,body,M+6,body_y,CONTENT-12,bodyStyle)
 y=row_y-106
y=para(c,'Behind RB is Rémi.',M,y,340,subStyle)-9
para(c,'Rémi Bélanger works on residential and commercial renovation projects. A straightforward conversation helps understand your project and prepare the right questions.',M,y,345,bodyStyle)
c.drawImage(ImageReader(str(ROOT/'public/media/remi-avatar-r23.webp')),435,175,width=93,height=112,preserveAspectRatio=True,mask='auto')
c.setFillColor(NAVY);c.roundRect(M-10,80,CONTENT+20,77,12,fill=1,stroke=0)
para(c,'Let’s talk about your project.',M+8,138,CONTENT-90,ParagraphStyle('cta3',parent=subStyle,textColor=colors.white));para(c,'info.remibelanger@gmail.com',M+8,111,CONTENT-90,ParagraphStyle('cta4',parent=bodyStyle,textColor=colors.white));c.setFillColor(colors.white);c.rect(478,92,54,54,fill=1,stroke=0);qr_draw(c,480,94,50)
para(c,'PRESENTATION PROOF · SERVICES AND PROFESSIONAL INFORMATION TO CONFIRM',M,66,CONTENT,smallStyle);c.save()

# English shirt sheet refers to the same approved vector artwork.
p=OUT/'Remi_Belanger_Fiche_impression_chemise_EN.pdf';c=canvas.Canvas(str(p),pagesize=(W,H));y=header(c,'Shirt printing sheet','en',1,1)
y=para(c,'Your logo on your shirt',M,y,CONTENT,titleStyle)-28
for x,white in [(M,False),(320,True)]:
 c.setFillColor(NAVY if white else colors.HexColor('#edf3f8'));c.roundRect(x,y-165,244,165,10,fill=1,stroke=0)
 logo_draw(c,x+30,y-146,184,white)
 c.setFillColor(colors.white if white else NAVY);c.setFont('Bold',9);c.drawString(x+15,y-20,'NAVY SHIRT: WHITE + ORANGE' if white else 'LIGHT FABRIC: NAVY + ORANGE')
y-=198
for title,body in [('Proposed placement','On the wearer’s right chest pocket, which appears on the left in a front-facing photo. Centre the logo on the pocket. Do not include the small services line at this size.'),('Size and colour references','Proposed width 80 mm; height 50.2 mm. Confirm on the actual shirt. Navy #082B57, orange #FF5A0A, white #FFFFFF. The workshop chooses suitable thread or ink for the fabric and process.'),('Files and production check','SVG and PDF contain vector paths. PNG files are transparent at 600 dpi. Embroidery requires the workshop to digitize stitches and check the small gaps between orange parts and letters. Request a sample or production proof.'),('This sheet is an instruction sheet','Do not print this page on the garment. Use the supplied artwork files. No manufacturing order has been placed.')]:
 y=para(c,title,M,y,CONTENT,subStyle)-7;y=para(c,body,M,y,CONTENT,bodyStyle)-20
assert y>55;c.save();stamp_logos(p)

# Separate English card masters, same 89 x 51 mm trim and 3 mm bleed.
mm=72/25.4;cw,ch=95*mm,57*mm
p=OUT/'Remi_Belanger_Carte_visite_impression_EN.pdf';c=canvas.Canvas(str(p),pagesize=(cw,ch))
for back in [False,True]:
 c.setFillColor(NAVY if back else colors.white);c.rect(0,0,cw,ch,fill=1,stroke=0)
 if not back:
  logo_draw(c,(cw-136)/2,52,136);c.setFillColor(NAVY);c.setFont('Body',6.8);c.drawCentredString(cw/2,40,'Renovation · Improvements · Maintenance');c.setFont('Bold',6.2);c.drawCentredString(cw/2,19,'RESIDENTIAL AND COMMERCIAL');c.setFillColor(ORANGE);c.rect(0,8, cw,2,fill=1,stroke=0)
 else:
  c.setFillColor(ORANGE);c.rect(18,ch-25,22,2,fill=1,stroke=0);c.setFillColor(colors.white);c.setFont('Bold',10);c.drawString(18,ch-46,'RÉMI BÉLANGER');c.setFont('Body',6.8);c.drawString(18,ch-63,'Renovation · Improvements');c.drawString(18,ch-75,'Maintenance');c.setFont('Body',6.6);c.drawString(18,28,'info.remibelanger@gmail.com');c.setFillColor(colors.white);c.rect(cw-70,55,49,49,fill=1,stroke=0);qr_draw(c,cw-68,57,45);c.setFillColor(colors.white);c.setFont('Body',5.8);c.drawCentredString(cw-45,46,'Email Rémi')
 c.showPage()
c.save();stamp_logos(p);r=PdfReader(str(p));writer=PdfWriter()
for page in r.pages:page.trimbox=RectangleObject([3*mm,3*mm,92*mm,54*mm]);page.bleedbox=RectangleObject([0,0,cw,ch]);writer.add_page(page)
with p.open('wb')as f:writer.write(f)
# proof: import card pages as vector content into a Letter-sized PDF using PyMuPDF.
import fitz
proof=fitz.open();page=proof.new_page(width=W,height=H);cards=fitz.open(p)
page.insert_text((M,62),'Business card proof',fontname='hebo',fontsize=20,color=(.03,.17,.34))
page.insert_text((M,87),'Finished size 89 x 51 mm. Front and back at actual size.',fontsize=10)
for i in range(2):
 rect=fitz.Rect((W-cw)/2,130+i*220,(W+cw)/2,130+i*220+ch);page.show_pdf_page(rect,cards,i);page.insert_text((rect.x0,rect.y0-12),'FRONT' if i==0 else 'BACK',fontsize=9)
notes=['Before ordering: confirm services, business identity and applicable licence information.','No phone number or service area has been supplied. QR code opens an email, not the private website.','Print file: 95 x 57 mm including 3 mm bleed; trim box 89 x 51 mm.','RGB PDF, not PDF/X certified. Confirm colour profile and back orientation with your printer.']
y=630
for note in notes:page.insert_textbox(fitz.Rect(M,y,W-M,y+35),note,fontsize=10);y+=31
proof.save(OUT/'Remi_Belanger_Carte_visite_apercu_EN.pdf')

vcf='BEGIN:VCARD\r\nVERSION:3.0\r\nN:Bélanger;Rémi;;;\r\nFN:Rémi Bélanger\r\nEMAIL;TYPE=INTERNET,WORK:info.remibelanger@gmail.com\r\nNOTE:Rénovation / Renovation - Aménagement / Improvements - Entretien / Maintenance.\r\nEND:VCARD\r\n'
(OUT/'Remi_Belanger_Contact.vcf').write_bytes(vcf.encode('utf-8'))
# A complete plain-text version can be pasted into another review tool without relying on private links.
text=['RÉMI BÉLANGER — DOSSIER BILINGUE R38 — 22 NOV 2026','The site is private. Text does not establish visual or functional observations.']
for p in sorted(OUT.glob('*.pdf')):
 d=fitz.open(p);text.append('\n===== '+p.name+' =====\n'+'\n'.join(page.get_text() for page in d))
(OUT/'Remi_Belanger_Dossier_a_coller_Claude_Gemini.txt').write_text('\n\n'.join(text),encoding='utf-8')
# Distribute the same reviewable files through the existing private website.
public=ROOT/'public/documents';public.mkdir(exist_ok=True)
for p in OUT.iterdir():
 if p.suffix in ['.pdf','.zip','.vcf']:shutil.copy2(p,public/p.name)
print(json.dumps([{'name':p.name,'pages':len(fitz.open(p)),'bytes':p.stat().st_size}for p in OUT.glob('*.pdf')],ensure_ascii=False))
