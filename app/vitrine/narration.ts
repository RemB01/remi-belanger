'use client';
import {useEffect, useRef, useState} from 'react';
import type {Locale} from './content';
import timing from './narration-timing.json';

type Track = {duration:number; frames:number[];src?:string};
type OnIdle = (completed:boolean,reason?:'muted'|'failed')=>void;
type Playback = {locale:Locale;clips:string[];index:number;onIdle?:OnIdle};
type Status = 'idle'|'loading'|'playing'|'paused';
const tracks:Record<Locale,Record<string,Track>>=timing;

export function useNarration() {
  const media=useRef<HTMLAudioElement>(null);
  const avatar=useRef<HTMLDivElement>(null);
  const queue=useRef<Playback|null>(null);
  const frame=useRef(0);
  const generation=useRef(0);
  const open=useRef(0);
  const rounded=useRef(0);
  const mutedRef=useRef(false);
  const busy=useRef(false);
  const [muted,setMuted]=useState(false);
  const [status,setStatus]=useState<Status>('idle');

  function closeMouth() {
    cancelAnimationFrame(frame.current);
    open.current=0;
    rounded.current=0;
    if(avatar.current) {
      avatar.current.style.setProperty('--jaw','0');
      avatar.current.style.setProperty('--rounded','0');
      avatar.current.dataset.talking='false';
    }
  }

  function stop() {
    generation.current++;
    queue.current=null;
    busy.current=false;
    setStatus('idle');
    media.current?.pause();
    closeMouth();
  }

  function finish(completed=false) {
    const onIdle=queue.current?.onIdle;
    stop();
    onIdle?.(completed,completed?undefined:'failed');
  }

  function playCurrent(resume=false) {
    const current=queue.current;
    const audio=media.current;
    if(!current || mutedRef.current) return;
    const clip=current.clips[current.index];
    const track=tracks[current.locale][clip];
    if(!audio || !track) {finish();return;}
    const src=track.src??`/v71/voix/${current.locale}-${clip}.mp3`;
    const id=++generation.current;
    busy.current=true;
    setStatus('loading');
    if(audio.getAttribute('src')!==src) audio.src=src;
    else if(!resume) audio.currentTime=0;
    void audio.play().catch(()=>{
      if(generation.current===id) finish();
    });
  }

  function play(locale:Locale,clips:string[],onIdle?:OnIdle) {
    stop();
    if(clips.length===0 || mutedRef.current) {
      onIdle?.(false,mutedRef.current?'muted':'failed');
      return;
    }
    queue.current={locale,clips,index:0,onIdle};
    playCurrent();
  }

  function onPlaying() {
    const current=queue.current;
    const audio=media.current;
    if(!current || !audio || mutedRef.current) return;
    const track=tracks[current.locale][current.clips[current.index]];
    if(!track) return;
    setStatus('playing');
    if(avatar.current) avatar.current.dataset.talking='true';
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    cancelAnimationFrame(frame.current);
    let lastTime=performance.now();
    function draw(time:number) {
      if(!audio || audio.paused || audio.ended || queue.current!==current) return;
      const pose=track.frames[Math.floor(audio.currentTime/.04)]??0;
      const voiced=Math.min(1,Math.max(0,(pose%10-1)/7));
      const roundedVowel=pose>=10?1:0;
      const decay=voiced>open.current?42:75;
      const elapsed=Math.min(90,time-lastTime);
      open.current+=(voiced-open.current)*(1-Math.exp(-elapsed/decay));
      rounded.current+=(roundedVowel-rounded.current)*(1-Math.exp(-elapsed/55));
      lastTime=time;
      if(avatar.current) {
        avatar.current.dataset.talking='true';
        avatar.current.style.setProperty('--jaw',open.current.toFixed(3));
        avatar.current.style.setProperty('--rounded',rounded.current.toFixed(3));
      }
      frame.current=requestAnimationFrame(draw);
    }
    frame.current=requestAnimationFrame(draw);
  }

  function onEnded() {
    const current=queue.current;
    if(!media.current?.ended) return;
    closeMouth();
    if(!current || mutedRef.current) return;
    if(current.index+1===current.clips.length) {finish(true);return;}
    current.index++;
    playCurrent();
  }

  function pause() {
    if(!queue.current) return;
    generation.current++;
    busy.current=false;
    setStatus('paused');
    media.current?.pause();
    closeMouth();
  }

  function resume() {
    playCurrent(true);
  }

  function toggleMute(beforeResume:()=>void) {
    mutedRef.current=!mutedRef.current;
    setMuted(mutedRef.current);
    if(mutedRef.current) {
      pause();
      queue.current?.onIdle?.(false,'muted');
    } else if(queue.current) {
      beforeResume();
      playCurrent(true);
    }
  }

  useEffect(()=>()=>{cancelAnimationFrame(frame.current);},[]);
  return {media,avatar,play,stop,pause,resume,onPlaying,onEnded,onPause:closeMouth,onError:()=>finish(),toggleMute,muted,busy,status};
}
