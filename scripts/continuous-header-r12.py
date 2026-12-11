"""Remove only the final still hold; preserve every encoded 3D frame byte."""
from pathlib import Path
root=Path(__file__).resolve().parents[1]
original=(root/'dist/assets/rb-header-motion-r08.webp').read_bytes()
data=bytearray(original);pos=12;frames=[];loop=None
assert data[:4]==b'RIFF' and data[8:12]==b'WEBP'
while pos+8<=len(data):
    kind=data[pos:pos+4];size=int.from_bytes(data[pos+4:pos+8],'little');start=pos+8
    if kind==b'ANIM':loop=int.from_bytes(data[start+4:start+6],'little')
    if kind==b'ANMF':frames.append((start+12,int.from_bytes(data[start+12:start+15],'little')))
    pos=start+size+(size%2)
assert loop==0 and len(frames)==158
offset,old_hold=frames[-1]
assert old_hold==1758 and max(d for _,d in frames[:-1])<=42
data[offset:offset+3]=(42).to_bytes(3,'little')
assert data[:offset]==original[:offset] and data[offset+3:]==original[offset+3:]
target=root/'dist/assets/rb-header-motion-r12.webp';target.write_bytes(data)
print({'frames':len(frames),'loop':loop,'last_frame_ms':42,'duration_ms':sum(d for _,d in frames[:-1])+42,'visual_frames_unchanged':True})
