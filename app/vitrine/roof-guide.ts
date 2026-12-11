'use client';
import {useRef, useState} from 'react';
import {agentPolicy, isStop, normalize} from './agent';
import type {Locale} from './content';
import type {useNarration} from './narration';
import {roofHelp, roofStages} from './roof-case';
import type {useVoice} from './voice';

type Speaker = 'on'|'off'|'blocked';

function topic(phrase:string) {
  const text=normalize(phrase);
  if (isStop(text) || /^(?:coupe(?:r)? (?:remi|le son)|silence|mute(?: remi)?)[.!?]*$/.test(text)) return 'stop';
  if (/\b(?:formulaire|demande d'evaluation|contact|soumission|assessment|enquiry|contact form)\b/.test(text)) return 'contact';
  if (/\b(?:mon projet|mes travaux|my project|my renovation)\b/.test(text)) return 'agent';
  if (/\b(?:prix|estimation|tarif|budget|price|quote|cost)\b/.test(text)) return 'price';
  if (/\b(?:rendez-vous|disponibilite|appointment|book a visit)\b/.test(text)) return 'booking';
  if (/\b(?:suivant\w*|continue|continuons|la suite|next)\b/.test(text)) return 'next';
  if (/\b(?:precedent\w*|etape d'avant|previous)\b/.test(text)) return 'previous';
  if (/\b(?:repete|reexplique|recommence|repeat|again)\b/.test(text)) return 'repeat';
  if (/\b(?:controle\w*|finition\w*|verifi\w*|inspection finale|final check|finish\w*)\b/.test(text)) return 3;
  if (/\b(?:prepar\w*|solins?|raccord\w*|releves?|evacu\w*|drain\w*|upstands?|junction\w*)\b/.test(text)) return 1;
  if (/\b(?:membrane|etancheite|pose|recouvrement\w*|waterproof\w*|overlap\w*|install\w*|seam\w*)\b/.test(text)) return 2;
  if (/\b(?:diagnostic|support|observer|proteger|assessment|surface|protect\w*)\b/.test(text)) return 0;
  return 'help';
}

export function useRoofGuide(
  locale:Locale,
  narration:ReturnType<typeof useNarration>,
  voice:ReturnType<typeof useVoice>,
  navigate:(target:'contact'|'agent')=>void,
) {
  const [stage,setStage]=useState(0);
  const [speaker,setSpeaker]=useState<Speaker>('on');
  const [question,setQuestion]=useState('');
  const [reply,setReply]=useState('');
  const current=useRef(0);
  const mode=useRef<Speaker>('on');

  function updateSpeaker(next:Speaker) {
    mode.current=next;
    setSpeaker(next);
  }

  function play(clip:string,onEnd?:()=>void) {
    voice.pauseMicrophone();
    narration.play(locale,[clip],completed=>{
      if(!completed) {
        updateSpeaker('blocked');
        voice.stopMicrophone();
      } else if(onEnd) onEnd();
      else voice.resumeMicrophone();
    });
  }

  function show(index:number,advance=false) {
    current.current=index;
    setStage(index);
    setReply('');
    if(mode.current!=='on') return;
    play(roofStages[index].clip,()=>{
      if(advance && !voice.enabled.current && index+1<roofStages.length) show(index+1,true);
      else voice.resumeMicrophone();
    });
  }

  function enter() {
    setQuestion('');
    updateSpeaker(mode.current==='off'||narration.muted?'off':'on');
    if(mode.current==='off') voice.stopMicrophone();
    show(0,true);
  }

  function restore() {
    updateSpeaker('on');
    if(narration.muted) {
      narration.stop();
      narration.toggleMute(()=>{});
    }
  }

  function toggleSpeaker() {
    if(mode.current==='on') {
      updateSpeaker('off');
      voice.stopMicrophone();
      narration.pause();
    } else {
      restore();
      if(narration.status==='paused') narration.resume();
      else show(current.current,true);
    }
  }

  function selectStage(index:number) {
    narration.stop();
    show(index);
  }

  function toggleMicrophone() {
    if(voice.enabled.current) {voice.stopMicrophone();return;}
    restore();
    narration.stop();
    voice.startMicrophone();
  }

  function answer(value:string) {
    const text=value.trim();
    if(!text) return;
    const intent=topic(text);
    setQuestion(text);
    if(intent==='stop') {
      if(mode.current==='on') toggleSpeaker();
      return;
    }
    if(intent==='agent'||intent==='contact') {
      navigate(intent);
      return;
    }
    if(typeof intent==='number') {show(intent);return;}
    if(intent==='next') {show(Math.min(current.current+1,roofStages.length-1));return;}
    if(intent==='previous') {show(Math.max(current.current-1,0));return;}
    if(intent==='repeat') {show(current.current);return;}
    const message=intent==='help'?roofHelp[locale]:agentPolicy[locale][intent];
    setReply(message);
    if(mode.current==='on') play(intent==='help'?'toiture-assistance':intent);
  }

  return {stage,speaker,question,reply,enter,selectStage,toggleSpeaker,toggleMicrophone,answer};
}
