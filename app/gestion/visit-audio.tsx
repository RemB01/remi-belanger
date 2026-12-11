'use client';
import {useEffect,useRef,useState} from 'react';
import type {Locale} from '../drafts';
type Recognition={lang:string;continuous:boolean;interimResults:boolean;onresult:((e:any)=>void)|null;onerror:((e:any)=>void)|null;onend:(()=>void)|null;start:()=>void;stop:()=>void;abort:()=>void};
export default function VisitAudio({value,onChange,locale}:{value:string;onChange:(s:string)=>void;locale:Locale}){
 const [available,setAvailable]=useState(false),[listening,setListening]=useState(false),[message,setMessage]=useState('');
 const recognition=useRef<Recognition|null>(null),latest=useRef(value),change=useRef(onChange);latest.current=value;change.current=onChange;
 const t=(fr:string,en:string)=>locale==='en'?en:fr;
 useEffect(()=>{setAvailable(Boolean((window as any).SpeechRecognition||(window as any).webkitSpeechRecognition));return()=>{if(recognition.current){recognition.current.onresult=null;recognition.current.onerror=null;recognition.current.onend=null;recognition.current.abort();recognition.current=null;}};},[]);
 function start(){
  if(recognition.current||!available)return;
  const Engine=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition,r:Recognition=new Engine();recognition.current=r;r.lang=locale==='en'?'en-CA':'fr-CA';r.continuous=true;r.interimResults=false;
  r.onresult=(e:any)=>{let text='';for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)text+=e.results[i][0].transcript+' ';if(text.trim()){const next=(latest.current+(latest.current?'\n':'')+text.trim()).slice(0,10000);latest.current=next;change.current(next);}};
  r.onerror=()=>{setMessage(t('La dictée s’est arrêtée. Tes notes sont conservées ; tu peux utiliser le micro du clavier.','Dictation stopped. Your notes remain; you can use your keyboard microphone.'));r.abort();};
  r.onend=()=>{if(recognition.current===r){recognition.current=null;setListening(false);}};
  try{r.start();setListening(true);setMessage(t('Dicte ton compte rendu. Garde cet écran ouvert et relis la transcription.','Dictate your recap. Keep this screen open and review the transcript.'));}catch{recognition.current=null;setListening(false);setMessage(t('La dictée n’est pas disponible ici. Utilise le micro du clavier dans les notes.','Dictation is unavailable here. Use your keyboard microphone in the notes field.'));}
 }
 return <div className="rb-visit-voice">{available&&<button type="button" aria-pressed={listening} onClick={()=>{if(listening){recognition.current?.stop();setListening(false);}else start();}}>{listening?t('Terminer la dictée','Stop dictation'):t('Dicter mon compte rendu','Dictate my visit recap')}</button>}<p role="status">{message}</p><p className="tic-hint">{available?t('Dicte ton propre résumé après la visite. Le service vocal du navigateur peut traiter le son en ligne. Aucun fichier audio n’est conservé dans le dossier ; ce bouton ne transcrit pas un enregistrement de réunion.','Dictate your own recap after the visit. The browser speech service may process audio online. No audio file is kept in the record; this button does not transcribe meeting recordings.'):t('Tu peux dicter dans les notes avec le micro du clavier de ton téléphone. Relis le texte avant d’enregistrer.','You can dictate into the notes using your phone keyboard microphone. Review the text before saving.')}</p></div>;
}
