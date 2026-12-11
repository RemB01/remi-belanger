'use client';
import {useState, type MouseEvent, type RefObject} from 'react';
import {Avatar} from './avatar';
import {content, type Locale} from './content';
import {Icon} from './icons';
import {roofCaseCopy, roofStages} from './roof-case';
import type {useRoofGuide} from './roof-guide';
import {RoofPlan} from './roof-plan';
import type {useVoice} from './voice';

type Props = {
  locale:Locale;
  roof:ReturnType<typeof useRoofGuide>;
  voice:ReturnType<typeof useVoice>;
  avatar:RefObject<HTMLDivElement|null>;
  onEvaluate:(event:MouseEvent<HTMLAnchorElement>)=>void;
  onReturnToGuide?:()=>void;
};

export function CaseStudy({locale,roof,voice,avatar,onEvaluate,onReturnToGuide}:Props) {
  const [input,setInput]=useState('');
  const copy=roofCaseCopy[locale];
  const c=content[locale];
  const {stage,speaker}=roof;
  const current=roofStages[stage][locale];
  const listening=voice.microphone==='starting'||voice.microphone==='listening';
  const microphoneOn=listening||voice.microphone==='paused';

  return (
    <section className="v62-panel v73-case" aria-labelledby="v73-case-title">
      <div className="v62-section-heading">
        <p className="v62-kicker">{c.caseEyebrow}</p>
        <h1 id="v73-case-title">{c.caseTitle}</h1>
        <p>{copy.summary}</p>
      </div>
      <div className="v76-case-grid">
        <div className="v79-case-narrator">
          <div className="v65-avatar v73-case-avatar" ref={avatar}>
            <Avatar label={locale==='fr'?'Avatar de Rémi Bélanger':'Rémi Bélanger’s avatar'}/>
          </div>
          <div className="v73-case-actions">
            <button type="button" className="v62-pill" aria-pressed={speaker!=='on'} onClick={roof.toggleSpeaker}>
              <Icon name={speaker==='on'?'audio':'mute'}/>{speaker==='on'?copy.disconnect:copy.reconnect}
            </button>
            {voice.available&&<button type="button" className="v62-icon" onClick={roof.toggleMicrophone} aria-pressed={microphoneOn} aria-label={microphoneOn?copy.micOff:copy.ask} title={microphoneOn?copy.micOff:copy.ask}>
              <Icon name={microphoneOn?'micOff':'mic'}/>
            </button>}
          </div>
        </div>
        <div className="v62-glass v73-case-card">
          <figure className="v73-case-figure">
            <RoofPlan stage={stage} label={copy.diagram}/>
            <figcaption>{copy.diagram}</figcaption>
          </figure>
          <ol className="v73-case-steps" aria-label={copy.steps}>
            {roofStages.map((item,index)=>(
              <li key={item.clip}>
                <button type="button" aria-current={stage===index?'step':undefined} onClick={()=>roof.selectStage(index)}>
                  <span>{String(index+1).padStart(2,'0')}</span>{item[locale].label}
                </button>
              </li>
            ))}
          </ol>
        </div>
        <div className="v73-case-story" aria-live="polite" aria-atomic="true">
          <h2>{current.title}</h2>
          <p>{current.text}</p>
        </div>
      </div>
      <form className="v62-composer v62-glass v74-case-composer" onSubmit={event=>{
        event.preventDefault();
        const value=voice.interim||input;
        if(voice.interim) voice.pauseMicrophone();
        if(value.trim()) roof.answer(value);
        setInput('');
      }}>
        <label className="v62-sr" htmlFor="v74-roof-question">{copy.question}</label>
        <input id="v74-roof-question" value={voice.interim||input} onChange={event=>{
          if(microphoneOn) voice.stopMicrophone();
          setInput(event.target.value);
        }} placeholder={copy.question} maxLength={450} autoComplete="off"/>
        <button type="submit" className="v62-icon" aria-label={c.send} title={c.send} disabled={!(voice.interim||input).trim()}><Icon name="send"/></button>
      </form>
      {roof.question&&<p className="v74-case-question">{roof.question}</p>}
      {roof.reply&&<p className="v74-case-reply" role="status">{roof.reply}</p>}
      <div className="v73-case-audio-status" role="status">
        {speaker==='blocked'?copy.unavailable:
          listening?c.listening:
          voice.microphone==='paused'?c.voicePaused:
          (!voice.available||voice.microphone==='unavailable')?c.voiceUnavailable:''}
      </div>
      <div className="v73-case-contact">
        <a className="v62-pill" href="#contact" onClick={onEvaluate}>{copy.request}</a>
        {onReturnToGuide&&<button className="v62-quiet" type="button" onClick={onReturnToGuide}>{c.reviewing}</button>}
      </div>
    </section>
  );
}
