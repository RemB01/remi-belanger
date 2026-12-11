"""Encode all native RGBA frames as a silent, looping, transparent web asset."""
from pathlib import Path
from PIL import Image
import json
root=Path(__file__).resolve().parents[1]
paths=sorted((root/'.sites-runtime/rb-header-r08/frames').glob('frame_*.png'))
assert len(paths)==180, f'Expected 180 source frames; found {len(paths)}'
frames=[Image.open(p).convert('RGBA') for p in paths]
assert all(im.size==(600,450) for im in frames)
assert all(im.getchannel('A').getextrema()==(0,255) for im in frames)
durations=[round((i+1)*1000/24)-round(i*1000/24) for i in range(180)]
durations[-1]+=800
dest=root/'dist/assets/rb-header-motion-r08.webp'
frames[0].save(dest,format='WEBP',save_all=True,append_images=frames[1:],duration=durations,loop=0,quality=90,method=5,kmin=24,kmax=48,exact=True)
frames[-1].save(root/'dist/assets/rb-header-motion-r08-poster.webp',format='WEBP',quality=94,method=5,exact=True)
check=Image.open(dest);total=0
for i in range(check.n_frames):
    check.seek(i);check.load();total+=check.info.get('duration',0)
assert check.n_frames>140 and total==8300,(check.n_frames,total)
assert check.info.get('loop')==0
print(json.dumps({'path':str(dest),'frames':check.n_frames,'duration_ms':total,'bytes':dest.stat().st_size,'alpha':True,'source_frames':180,'source_fps':24}))
