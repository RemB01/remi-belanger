from pathlib import Path
from html.parser import HTMLParser
from html import escape
import json
ROOT=Path(__file__).resolve().parents[1]
D=json.loads((ROOT/'sources/i18n-en-r37.json').read_text())
missing=set()
def tr(s):
 if s in D:return D[s]
 key=s.strip()
 if not key:return s
 if key in D:return s[:len(s)-len(s.lstrip())]+D[key]+s[len(s.rstrip()):]
 if key not in ['FR','EN','info.remibelanger@gmail.com']:missing.add(key)
 return s
class Translator(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=False);self.parts=[]
 def handle_starttag(self,tag,attrs):
  a=[];href=dict(attrs).get('href')
  for k,v in attrs:
   if k=='aria-current' and href=='/':continue
   if k in ['aria-label','placeholder','alt','title'] and v:v=tr(v)
   if k in ['src','poster'] and v and v.startswith('assets/'):v='/'+v
   a.append(k if v is None else k+'="'+escape(v,quote=True)+'"')
  if href=='/en':a.append('aria-current="page"')
  self.parts.append('<'+tag+(' '+' '.join(a) if a else '')+'>')
 def handle_endtag(self,tag):self.parts.append('</'+tag+'>')
 def handle_startendtag(self,tag,attrs):self.handle_starttag(tag,attrs)
 def handle_data(self,s):self.parts.append(escape(tr(s),quote=False))
 def handle_entityref(self,s):self.parts.append('&'+s+';')
 def handle_charref(self,s):self.parts.append('&#'+s+';')
 def handle_comment(self,s):self.parts.append('<!--'+s+'-->')
h=json.loads((ROOT/'app/home-content.ts').read_text().removeprefix('export const homeHTML=').strip().removesuffix(';'))
p=Translator();p.feed(h)
if missing:raise SystemExit('Missing home translations: '+repr(sorted(missing)))
(ROOT/'app/home-content-en.ts').write_text('export const homeHTML='+json.dumps(''.join(p.parts),ensure_ascii=False)+';\n')
print('English home: all visitor copy and accessible labels translated.')
