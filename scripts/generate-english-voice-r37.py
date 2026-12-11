"""Fixed English visitor copy only. No names or client replies are transmitted."""
import asyncio,hashlib,importlib,json,os,subprocess
from pathlib import Path
import edge_tts,numpy as np
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'public/media/remi-voice-en-r37'
VOICE='en-CA-LiamNeural';RATE='+12%'
if os.environ.get('SSL_CERT_FILE'):
 for mod in ['edge_tts.voices','edge_tts.communicate']:importlib.import_module(mod)._SSL_CTX.load_verify_locations(cafile=os.environ['SSL_CERT_FILE'])
async def main():
 OUT.mkdir(parents=True,exist_ok=True)
 texts=json.loads((ROOT/'sources/voice-en-r37-texts.json').read_text())
 previous=json.loads((OUT/'manifest.json').read_text()) if (OUT/'manifest.json').exists() else {}
 manifest={'voice':VOICE,'locale':'en-CA','gender':'Male','rate':RATE,'pitch':'+0Hz','stepSeconds':.05,'clips':{}}
 for key,text in texts.items():
  p=OUT/(key+'.mp3')
  if not (p.exists() and previous.get('voice')==VOICE and previous.get('rate')==RATE and previous.get('clips',{}).get(key,{}).get('text')==text):
   await edge_tts.Communicate(text,voice=VOICE,rate=RATE,pitch='+0Hz').save(str(p))
  x=np.frombuffer(subprocess.check_output(['ffmpeg','-hide_banner','-loglevel','error','-i',str(p),'-f','f32le','-ar','8000','-ac','1','pipe:1']),np.float32)
  rms=np.array([np.sqrt(np.mean(x[n:n+400]**2)) for n in range(0,len(x),400)])
  d=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(p)]))
  manifest['clips'][key]={'url':'/media/remi-voice-en-r37/'+p.name,'text':text,'duration':d,'mouth':np.round(np.clip(rms/max(np.percentile(rms,94),.001),0,1),3).tolist(),'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}
  print(key,round(d,3),flush=True)
 (OUT/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,separators=(',',':')))
 (OUT/'NOTICE.txt').write_text('Provisional male Canadian English voice: en-CA-LiamNeural, rate +12%, native pitch. Microsoft Edge TTS via edge-tts 7.3.1. Fixed demonstration copy only. No visitor data transmitted. Not Rémi’s real voice. Private prototype; provider terms to be reviewed before public commercial use.\n')
 print('DONE',flush=True)
asyncio.run(main())
