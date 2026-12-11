"""R34: lower natural male voice and faster native synthesis. Fixed public copy only."""
import asyncio, hashlib, importlib, json, os, subprocess
from pathlib import Path
import edge_tts
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'public/media/remi-voice-r34'
VOICE='fr-CA-AntoineNeural'
RATE='+18%'
if os.environ.get('SSL_CERT_FILE'):
 for module in ['edge_tts.voices','edge_tts.communicate']:
  importlib.import_module(module)._SSL_CTX.load_verify_locations(cafile=os.environ['SSL_CERT_FILE'])
async def main():
 OUT.mkdir(parents=True,exist_ok=True)
 old=json.loads((ROOT/'public/media/remi-voice-r33/manifest.json').read_text())
 manifest={'voice':VOICE,'locale':'fr-CA','gender':'Male','source':'Microsoft Edge online TTS via edge-tts 7.3.1','rate':RATE,'pitch':'+0Hz','stepSeconds':.05,'clips':{}}
 for key,item in old['clips'].items():
  text=item['text'];target=OUT/(key+'.mp3')
  await edge_tts.Communicate(text,voice=VOICE,rate=RATE,pitch='+0Hz').save(str(target))
  raw=subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-i',str(target),'-f','f32le','-ar','8000','-ac','1','pipe:1'],capture_output=True,check=True).stdout
  samples=np.frombuffer(raw,dtype=np.float32)
  rms=np.array([np.sqrt(np.mean(samples[n:n+400]**2)) for n in range(0,len(samples),400)])
  scale=max(np.percentile(rms,94),.001)
  duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(target)]))
  manifest['clips'][key]={'url':'/media/remi-voice-r34/'+target.name,'text':text,'duration':duration,'mouth':np.round(np.clip(rms/scale,0,1),3).tolist(),'sha256':hashlib.sha256(target.read_bytes()).hexdigest()}
  print(key,round(duration,2),target.stat().st_size,flush=True)
 (OUT/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,separators=(',',':')))
 (OUT/'NOTICE.txt').write_text('Voix masculine provisoire : fr-CA-AntoineNeural. Synthèse native à +18%, hauteur native +0Hz. Aucun changement de hauteur ni étirement audio en postproduction. Microsoft Edge via edge-tts 7.3.1, https://github.com/rany2/edge-tts . Textes fixes de démonstration uniquement ; aucun renseignement visiteur transmis. Lecture locale au site. Ceci n’est pas la vraie voix de Rémi. Démonstration privée ; conditions du fournisseur à revoir avant diffusion commerciale publique.\n')
 print('DONE',flush=True)
asyncio.run(main())
