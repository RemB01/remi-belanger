"""Spoken welcome before choosing guided or independent browsing."""
import asyncio, hashlib, importlib, json, os, subprocess
from pathlib import Path
import edge_tts
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'public/media/remi-welcome-r35'
VOICE='fr-CA-AntoineNeural';RATE='+18%'
if os.environ.get('SSL_CERT_FILE'):
 for module in ['edge_tts.voices','edge_tts.communicate']:
  importlib.import_module(module)._SSL_CTX.load_verify_locations(cafile=os.environ['SSL_CERT_FILE'])
async def main():
 OUT.mkdir(parents=True,exist_ok=True)
 m=json.loads((ROOT/'public/media/remi-voice-r34/manifest.json').read_text())
 texts={
 'welcome':'Salut ! Moi, c’est Rémi. Bienvenue ! Tu veux que je te guide pendant ta visite, ou tu préfères regarder tranquillement de ton côté ? Si tu veux, dis-moi ton prénom, puis choisis ce qui te convient. Je reste là si tu as besoin d’aide.',
 'start':'Salut ! Moi, c’est Rémi. Bienvenue ! On va regarder ton projet ensemble, une question à la fois. Quel est ton projet ? Choisis le besoin principal : rénovation, aménagement ou entretien. Tu peux aussi le laisser à préciser.'
 }
 for key,text in texts.items():
  p=OUT/(key+'.mp3');await edge_tts.Communicate(text,voice=VOICE,rate=RATE,pitch='+0Hz').save(str(p))
  x=np.frombuffer(subprocess.check_output(['ffmpeg','-hide_banner','-loglevel','error','-i',str(p),'-f','f32le','-ar','8000','-ac','1','pipe:1']),dtype=np.float32)
  rms=np.array([np.sqrt(np.mean(x[n:n+400]**2)) for n in range(0,len(x),400)])
  dur=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(p)]))
  m['clips'][key]={'url':'/media/remi-welcome-r35/'+p.name,'text':text,'duration':dur,'mouth':np.round(np.clip(rms/max(np.percentile(rms,94),.001),0,1),3).tolist(),'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}
  print(key,round(dur,3),p.stat().st_size,flush=True)
 (OUT/'manifest.json').write_text(json.dumps(m,ensure_ascii=False,separators=(',',':')))
 (OUT/'NOTICE.txt').write_text('Accueil R35. Même voix provisoire validée : fr-CA-AntoineNeural, +18%, +0Hz. Seuls deux textes fixes synthétisés. Les questions renvoient aux fichiers R34 intacts. Aucune transmission des prénoms ou réponses. Voix de démonstration, pas la vraie voix de Rémi. Usage privé provisoire ; mêmes conditions et limites que R34.\n')
 print('DONE',flush=True)
asyncio.run(main())
