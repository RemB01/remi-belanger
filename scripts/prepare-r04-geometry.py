from pathlib import Path
import re,json,math,numpy as np
from fontTools.pens.basePen import BasePen
from fontTools.svgLib.path import parse_path
root=Path(__file__).resolve().parents[1]
s=(root/'dist/assets/rb-services.svg').read_text()
class FlatPen(BasePen):
 def __init__(self):super().__init__(None);self.points=[];self.start=None
 def _moveTo(self,p):self.points.append(p);self.start=p
 def _lineTo(self,p):self.points.append(p)
 def _curveToOne(self,p1,p2,p3):
  p0=self._getCurrentPoint()
  for t in np.linspace(0,1,81)[1:]:self.points.append(tuple((1-t)**3*np.array(p0)+3*(1-t)**2*t*np.array(p1)+3*(1-t)*t*t*np.array(p2)+t**3*np.array(p3)))
 def _qCurveToOne(self,p1,p2):
  p0=self._getCurrentPoint()
  for t in np.linspace(0,1,41)[1:]:self.points.append(tuple((1-t)**2*np.array(p0)+2*(1-t)*t*np.array(p1)+t*t*np.array(p2)))
 def _closePath(self):self.points.append(self.start)
 def _endPath(self):pass
blues=[]
for name in ['r','b']:
 d=re.search(r'<path id="'+name+r'" d="([^"]+)"',s)[1];p=FlatPen();parse_path(d,p);blues.append(np.array(p.points,float))
a=np.concatenate([p[:-1] for p in blues]);b=np.concatenate([p[1:] for p in blues]);ab=b-a
visible_gap=260*.0453
bevel_svg=.025/(10/566)
target=visible_gap+2*bevel_svg

def distance(poly):
 pts=[]
 for pa,pb in zip(poly,poly[1:]+poly[:1]):
  for t in np.linspace(0,1,81):pts.append(np.array(pa)*(1-t)+np.array(pb)*t)
 pts=np.array(pts);ap=pts[:,None,:]-a[None,:,:]
 t=np.clip((ap*ab[None,:,:]).sum(2)/np.maximum((ab*ab).sum(1),1e-12),0,1)
 return float(np.sqrt(((ap-t[:,:,None]*ab[None,:,:])**2).sum(2)).min())

def rpoly(v):return [(50,227+v),(110,273+v),(110,370),(50,370)]
def bpoly(v):
 x=430-v;return [(372,110),(x,110),(x,237+(x-372)*44/58),(372,237)]
values={}
for name,fn in [('r-insert',rpoly),('b-insert',bpoly)]:
 lo=0;hi=30
 for _ in range(28):
  mid=(lo+hi)/2
  if distance(fn(mid))<target:lo=mid
  else:hi=mid
 poly=fn(hi);d='M'+'L'.join(f'{x:.5f} {y:.5f}' for x,y in poly)+'Z'
 s=re.sub(r'(<path id="'+name+r'" d=")[^"]+',lambda m:m[1]+d,s)
 values[name]={'trim_svg_units':hi,'minimum_contour_distance_svg_units':distance(poly),'path':d}
s=s.replace('stroke-width="18"','stroke-width="22"')
(root/'dist/assets/rb-services-r04.svg').write_text(s)
meta={'doyon_references':['Capture d’écran 2026-09-25 à 12.12.06.png','Capture d’écran 2026-09-24 à 14.03.22.png'],'measurement':'thresholded raster edge distances, approximate; ratio confirmed on two image sizes','measured_ratios':[3.605551275463989/80,6.324555320336759/139],'target_visible_gap_ratio_to_body_height':.0453,'body_height_svg_units':260,'target_visible_gap_svg_units':visible_gap,'mesh_bevel_compensation_per_side_svg_units':bevel_svg,'roof_stroke_before':18,'roof_stroke_after':22,'orange_pieces':values}
(root/'sources/RB_R04_DIMENSIONS.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2))
print(json.dumps(meta,ensure_ascii=False,indent=2))
