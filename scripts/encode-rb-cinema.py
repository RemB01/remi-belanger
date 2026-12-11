"""Encode the rendered RB proposal as the silent web film and final poster."""
from pathlib import Path
import json,subprocess,sys
root=Path(__file__).resolve().parents[1]
frames=Path(sys.argv[1]);images=sorted(frames.glob('frame_*.png'))
assert len(images)==90,f'Expected 90 rendered frames, found {len(images)}'
output=root/'dist/media/rb-cinema-r03.mp4'
filters='hqdn3d=1.8:1.8:3.5:3.5,minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,tpad=stop_mode=clone:stop_duration=0.8'
inputs=['-framerate','12','-pattern_type','glob','-i',str(frames/'frame_*.png')]
processing=['-vf',filters]
if len(sys.argv)>2:
 strips=Path(sys.argv[2]);assert len(list(strips.glob('frame_*.png')))==33
 inputs+=['-framerate','12','-pattern_type','glob','-i',str(strips/'frame_*.png')]
 processing=['-filter_complex',"[1:v]setpts=PTS+4.75/TB[signature];[0:v][signature]overlay=x=0:y=520:enable='gte(t,4.75)':eof_action=pass,"+filters]
subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y']+inputs+processing+['-an','-c:v','libx264','-preset','slow','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',str(output)],check=True)
subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-sseof','-0.1','-i',str(output),'-frames:v','1','-q:v','2',str(output.with_name('rb-cinema-r03-poster.jpg'))],check=True)
info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(output)]))
assert not any(s['codec_type']=='audio' for s in info['streams'])
assert info['streams'][0]['width']==960 and info['streams'][0]['height']==720
print(json.dumps({'video':str(output),'duration':info['format']['duration'],'size':info['format']['size'],'audio':False}))
