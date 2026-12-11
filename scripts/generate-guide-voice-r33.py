"""Fixed public guidance only. No visitor data. Offline assets at runtime."""
import asyncio, hashlib, importlib, json, os, subprocess
from pathlib import Path
import edge_tts
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'public/media/remi-voice-r33'
VOICE='fr-CA-JeanNeural'
# Preserve certificate checks, adding the execution environment's trusted CA.
if os.environ.get('SSL_CERT_FILE'):
 for module in ['edge_tts.voices','edge_tts.communicate']:
  importlib.import_module(module)._SSL_CTX.load_verify_locations(cafile=os.environ['SSL_CERT_FILE'])
async def main():
 OUT.mkdir(parents=True,exist_ok=True)
 old=json.loads((ROOT/'public/media/remi-voice-r32/manifest.json').read_text())
 texts={k:v['text'] for k,v in old['clips'].items()}
 texts['welcome']='Salut ! Moi, c’est Rémi. Je peux t’aider à préparer ton projet, une question à la fois. Choisis le type de travaux qui t’intéresse, et on regarde ça ensemble.'
 texts['0']='Parfait, on regarde ça ensemble ! Quel est ton projet ? Choisis le besoin principal : rénovation, aménagement ou entretien. Tu peux aussi le laisser à préciser.'
 manifest={'voice':VOICE,'locale':'fr-CA','gender':'Male','source':'Microsoft Edge online TTS via edge-tts 7.3.1','rate':'+0%','pitch':'+0Hz','stepSeconds':.05,'clips':{}}
 for key,text in texts.items():
  target=OUT/(key+'.mp3')
  await edge_tts.Communicate(text,voice=VOICE,rate='+0%',pitch='+0Hz').save(str(target))
  raw=subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-i',str(target),'-f','f32le','-ar','8000','-ac','1','pipe:1'],capture_output=True,check=True).stdout
  samples=np.frombuffer(raw,dtype=np.float32)
  rms=np.array([np.sqrt(np.mean(samples[n:n+400]**2)) for n in range(0,len(samples),400)])
  scale=max(np.percentile(rms,94),.001)
  duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(target)]))
  manifest['clips'][key]={'url':'/media/remi-voice-r33/'+target.name,'text':text,'duration':duration,'mouth':np.round(np.clip(rms/scale,0,1),3).tolist(),'sha256':hashlib.sha256(target.read_bytes()).hexdigest()}
  print(key,round(duration,2),target.stat().st_size,flush=True)
 (OUT/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,separators=(',',':')))
 (OUT/'NOTICE.txt').write_text('Voix masculine provisoire : fr-CA-JeanNeural. Débit et hauteur natifs (+0%, +0Hz), aucun ralentissement ni abaissement artificiel. Synthèse Microsoft Edge via edge-tts 7.3.1, https://github.com/rany2/edge-tts . Textes fixes de démonstration uniquement ; aucun texte visiteur transmis. Lecture locale au site, aucune dépendance TTS à la visite. Ceci n’est pas la voix réelle de Rémi. Dossier privé de présentation ; conditions du fournisseur à revoir avant diffusion commerciale publique.\n')
 print('DONE',flush=True)
asyncio.run(main())
