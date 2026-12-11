'use client';
import {useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore} from 'react';

type SpeechEvent = {results:ArrayLike<{isFinal:boolean; 0:{transcript:string}}>};
type Recognition = {
  lang:string; continuous:boolean; interimResults:boolean; processLocally?:boolean;
  onstart:(()=>void)|null; onend:(()=>void)|null; onspeechend:(()=>void)|null;
  onerror:((e:{error:string})=>void)|null; onresult:((e:SpeechEvent)=>void)|null;
  start:()=>void; abort:()=>void;
};
type RecognitionConstructor = (new()=>Recognition) & {
  available?:(options:{langs:string[];processLocally:true})=>Promise<string>;
};
type VoiceWindow = Window & {SpeechRecognition?:RecognitionConstructor;webkitSpeechRecognition?:RecognitionConstructor};
type Microphone = 'off'|'starting'|'listening'|'paused'|'unavailable';
const silenceMs=1500;

function engine() {
  const browser=window as VoiceWindow;
  return browser.SpeechRecognition??browser.webkitSpeechRecognition;
}

// SpeechRecognition support is fixed for the lifetime of this page.
const subscribeToSpeechSupport=()=>()=>{};
const speechSupport=()=>Boolean(engine());
const serverSpeechSupport=()=>false;

export function useVoice(onText:(value:string)=>void, lang:string) {
  const recognition=useRef<Recognition|null>(null);
  const restart=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  const silence=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  const enabled=useRef(false);
  const paused=useRef(false);
  const local=useRef(false);
  const attempt=useRef(0);
  const buffer=useRef('');
  const language=useRef(lang);
  const listener=useRef(onText);
  const available=useSyncExternalStore(subscribeToSpeechSupport,speechSupport,serverSpeechSupport);
  const [microphone,setMicrophone]=useState<Microphone>('off');
  const [interim,setInterim]=useState('');
  useLayoutEffect(()=>{
    listener.current=onText;
    language.current=lang;
  },[onText,lang]);

  function cancelRecognition() {
    attempt.current++;
    clearTimeout(restart.current);
    clearTimeout(silence.current);
    const current=recognition.current;
    recognition.current=null;
    current?.abort();
    buffer.current='';
  }

  useEffect(()=>{
    return ()=>{
      enabled.current=false;
      cancelRecognition();
    };
  },[]);

  function stopMicrophone() {
    enabled.current=false;
    paused.current=false;
    cancelRecognition();
    setInterim('');
    setMicrophone('off');
  }

  function unavailable() {
    stopMicrophone();
    setMicrophone('unavailable');
  }

  function pauseMicrophone() {
    if(!enabled.current) return;
    paused.current=true;
    cancelRecognition();
    setInterim('');
    setMicrophone('paused');
  }

  function scheduleRecognition() {
    if(!enabled.current || paused.current || recognition.current) return;
    clearTimeout(restart.current);
    setMicrophone('starting');
    restart.current=setTimeout(listen,220);
  }

  function resumeMicrophone() {
    if(!enabled.current) return;
    paused.current=false;
    scheduleRecognition();
  }

  function deliver() {
    const text=buffer.current.trim();
    if(!text || !enabled.current || paused.current) return;
    cancelRecognition();
    setInterim('');
    listener.current(text);
    scheduleRecognition();
  }

  async function tryLocal(browser:RecognitionConstructor) {
    const current=++attempt.current;
    const lang=language.current;
    let status='';
    try {status=await browser.available?.({langs:[lang],processLocally:true})??'';}
    catch { /* The keyboard remains available. */ }
    if(current!==attempt.current || !enabled.current || paused.current) return;
    if(status!=='available') {unavailable();return;}
    local.current=true;
    listen();
  }

  function listen() {
    const browser=engine();
    if(!enabled.current || paused.current || recognition.current) return;
    if(!browser) {unavailable();return;}
    let instance:Recognition;
    try {instance=new browser();}
    catch {unavailable();return;}
    recognition.current=instance;
    instance.lang=language.current;
    instance.continuous=true;
    instance.interimResults=true;
    if(local.current) instance.processLocally=true;
    let speechEnded=false;
    instance.onstart=()=>{
      if(recognition.current===instance) setMicrophone('listening');
    };
    instance.onend=()=>{
      if(recognition.current!==instance) return;
      recognition.current=null;
      if(buffer.current) deliver();
      else scheduleRecognition();
    };
    instance.onerror=({error})=>{
      if(recognition.current!==instance || error==='no-speech' || error==='aborted') return;
      cancelRecognition();
      setInterim('');
      if(!local.current && browser.available && ['network','service-not-allowed','language-not-supported'].includes(error)) {
        setMicrophone('starting');
        void tryLocal(browser);
      } else unavailable();
    };
    instance.onresult=({results})=>{
      if(recognition.current!==instance || paused.current) return;
      const text=Array.from(results,result=>result[0].transcript.trim()).filter(Boolean).join(' ');
      if(!text || text===buffer.current) return;
      buffer.current=text;
      setInterim(text);
      clearTimeout(silence.current);
      silence.current=setTimeout(deliver,speechEnded?250:silenceMs);
    };
    instance.onspeechend=()=>{
      if(recognition.current!==instance) return;
      speechEnded=true;
      if(!buffer.current) return;
      clearTimeout(silence.current);
      silence.current=setTimeout(deliver,250);
    };
    try {setMicrophone('starting');instance.start();}
    catch {unavailable();}
  }

  function startMicrophone() {
    if(enabled.current) return;
    enabled.current=true;
    paused.current=false;
    local.current=false;
    listen();
  }

  return {available,microphone,interim,enabled,startMicrophone,stopMicrophone,pauseMicrophone,resumeMicrophone};
}
