'use client';
import {useEffect, useRef, useState, type FormEvent} from 'react';
import {enquiryMailbox, serviceProfiles} from '../../public/rb-services.mjs';
import {content, navigation, views, type Locale, type View} from './content';
import {answerTurn, blankDraft, isStop, requestPayload, sizes, type Draft, type Work} from './agent';
import {TechnicalDiagram} from './diagrams';
import {useVoice} from './voice';
import {interpretQuestion} from './browser-intent';
import {Monogram} from './monogram';
import {Avatar} from './avatar';
import {CaseStudy} from './case-study';
import {useRoofGuide} from './roof-guide';
import {Icon} from './icons';
import {useNarration} from './narration';
import {pageLine,replyClips} from './narration-lines';

const mainLink=(view:View)=>view==='accueil'?'#accueil':`#${view}`;
const hashView=()=>views.find(item=>window.location.hash===mainLink(item))??'accueil';
const isPresentation=(view:View)=>view==='approche'||view==='expertise'||view==='contact';

export default function Experience({locale}:{locale:Locale}) {
  const c=content[locale];
  const [openingTrade, openingQuote] = c.trades.split(' — ', 2);
  const [view,setView]=useState<View>('accueil');
  const [menu,setMenu]=useState(false);
  const [active,setActive]=useState(false);
  const [seenAgent,setSeenAgent]=useState(false);
  const [shown,setShown]=useState(false);
  const [language,setLanguage]=useState<Locale>(locale);
  const [draft,setDraft]=useState<Draft>(blankDraft);
  const [prefilled,setPrefilled]=useState(false);
  const [message,setMessage]=useState(c.greeting);
  const [lastAnswer,setLastAnswer]=useState('');
  const [input,setInput]=useState('');
  const [sending,setSending]=useState(false);
  const [result,setResult]=useState<{text:string; reference?:string; error?:boolean}|null>(null);
  const working=useRef(false);
  const pendingTurn=useRef<AbortController|null>(null);
  const submission=useRef<{key:string; fingerprint:string}|null>(null);
  const root=useRef<HTMLDivElement>(null);
  const panel=useRef<HTMLElement>(null);
  const currentView=useRef<View>('accueil');
  const sleeping=useRef(false);
  const started=useRef(false);
  const conversation=useRef({draft:blankDraft,step:0,language:locale,reply:c.greeting});
  const spokenLine=useRef('');
  const [transcript,setTranscript]=useState({text:c.greeting,locale});
  const [presentationBlocked,setPresentationBlocked]=useState(false);
  const localeLink=locale==='fr'?'/en':'/';
  const stageLanguage=content[language];

  const narration=useNarration();
  const voice=useVoice(spoken=>{
    if (narration.busy.current) return;
    if (currentView.current==='etude-de-cas') {roof.answer(spoken);return;}
    if (!sleeping.current && currentView.current==='agent') void submitAnswer(spoken,true);
  }, view==='etude-de-cas'?c.lang:stageLanguage.lang);
  const roof=useRoofGuide(locale,narration,voice,target=>{
    if(target==='agent') startExperience();
    else navigate('contact');
  });

  function changeView(next:View, byAgent=false, focus=true, spokenLocale:Locale=locale, line?:string) {
    if (next===currentView.current && isPresentation(next) && !line) {setMenu(false);return;}
    pendingTurn.current?.abort();
    pendingTurn.current=null;
    const keepMicrophone=next==='etude-de-cas' && currentView.current==='agent';
    if (next!=='agent' && !keepMicrophone) voice.stopMicrophone();
    currentView.current=next;
    setView(next);
    setMenu(false);
    setShown(byAgent && next!=='agent');
    narration.stop();
    if (next==='etude-de-cas') roof.enter();
    else if (isPresentation(next)) present(line||pageLine(spokenLocale,next),spokenLocale);
    else if (next==='agent' && line && !sleeping.current) speak(line,spokenLocale);
    if(focus) requestAnimationFrame(()=>{
      window.scrollTo({top:0,behavior:'instant'});
      panel.current?.focus({preventScroll:true});
    });
  }

  function navigate(next:View, byAgent=false, spokenLocale:Locale=locale, line?:string) {
    if (window.location.hash!==mainLink(next)) window.history.pushState(null,'',mainLink(next));
    changeView(next,byAgent,true,spokenLocale,line);
  }

  useEffect(()=>{
    if(locale==='en') document.documentElement.lang='en-CA';
    const accessibleView=()=>{const next=hashView();return next==='agent'&&!started.current?'accueil':next;};
    const onHistory=()=>{const next=accessibleView();if(next!==currentView.current)changeView(next,false);};
    changeView(accessibleView(),false,false);
    window.addEventListener('hashchange',onHistory);
    window.addEventListener('popstate',onHistory);
    const info=window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointer=window.matchMedia('(pointer:fine)');
    let frame=0;
    let x=0,y=0;
    function draw() {
      frame=0;
      const element=root.current;
      if (!element) return;
      element.style.setProperty('--drift-x',`${x}px`);
      element.style.setProperty('--drift-y',`${y-Math.min(window.scrollY*.055,38)}px`);
    }
    function schedule() {if(!info.matches && !frame) frame=requestAnimationFrame(draw);}
    function move(event:PointerEvent) {
      if(!pointer.matches) return;
      x=(event.clientX/window.innerWidth-.5)*22;
      y=(event.clientY/window.innerHeight-.5)*16;
      schedule();
    }
    function reset() {x=0;y=0;schedule();}
    window.addEventListener('pointermove',move,{passive:true});
    document.documentElement.addEventListener('pointerleave',reset);
    window.addEventListener('scroll',schedule,{passive:true});
    return ()=>{
      window.removeEventListener('hashchange',onHistory);
      window.removeEventListener('popstate',onHistory);
      window.removeEventListener('pointermove',move);
      document.documentElement.removeEventListener('pointerleave',reset);
      window.removeEventListener('scroll',schedule);
      cancelAnimationFrame(frame);
    };
  // Navigation and the background motion are initialized once per language.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[locale]);

  function speak(text:string, responseLocale=language) {
    setTranscript({text,locale:responseLocale});
    if (spokenLine.current===text) {
      voice.resumeMicrophone();
      return;
    }
    spokenLine.current=text;
    voice.pauseMicrophone();
    narration.play(responseLocale,replyClips(responseLocale,text),voice.resumeMicrophone);
  }

  function present(text:string, responseLocale:Locale) {
    setTranscript({text,locale:responseLocale});
    setPresentationBlocked(false);
    if(!sleeping.current) narration.play(responseLocale,replyClips(responseLocale,text),(_,reason)=>{
      if (reason==='failed') setPresentationBlocked(true);
    });
  }

  function togglePresentation() {
    const restart=presentationBlocked || sleeping.current || (narration.muted && narration.status!=='paused');
    if (narration.muted) narration.toggleMute(voice.pauseMicrophone);
    else if (!restart) narration.toggleMute(voice.pauseMicrophone);
    if (restart) {
      sleeping.current=false;
      present(transcript.text,transcript.locale);
    }
  }

  function disconnect(fromSpeech=false) {
    sleeping.current=true;
    pendingTurn.current?.abort();
    pendingTurn.current=null;
    voice.stopMicrophone();
    narration.stop();
    setActive(false);
    setShown(false);
    if (fromSpeech) speak(stageLanguage.stop);
  }

  function startExperience() {
    const first=!started.current;
    started.current=true;
    sleeping.current=false;
    setActive(true);
    setSeenAgent(true);
    navigate('agent',false,language,first?stageLanguage.greeting:undefined);
  }

  function toggleMicrophone() {
    if (voice.enabled.current) {voice.stopMicrophone();return;}
    narration.stop();
    voice.startMicrophone();
  }

  async function submitAnswer(value:string, fromVoice=false) {
    if (sleeping.current || currentView.current!=='agent' || !started.current || pendingTurn.current) return;
    if (isStop(value)) {disconnect(fromVoice);setInput('');return;}
    const previous=conversation.current;
    let turn=answerTurn(previous.draft,previous.step,value,previous.language,previous.reply,fromVoice);
    if(previous.step===0 && turn.step===1 && value.includes('?')) {
      const controller=new AbortController();
      pendingTurn.current=controller;
      const interpreted=await interpretQuestion(value,turn.language,controller.signal);
      if(pendingTurn.current===controller) pendingTurn.current=null;
      if(controller.signal.aborted || sleeping.current) return;
      if(interpreted) turn=answerTurn(previous.draft,previous.step,interpreted,turn.language,previous.reply);
    }
    conversation.current={draft:turn.draft,step:turn.step,language:turn.language,reply:turn.reply};
    setLanguage(turn.language);
    setDraft(turn.draft);
    setMessage(turn.reply);
    setLastAnswer(value.trim());
    setInput('');
    if (turn.show) {
      if (turn.show==='contact') setPrefilled(Boolean(turn.draft.description));
      navigate(turn.show,true,turn.language,turn.reply);
    } else speak(turn.reply,turn.language);
  }

  function updateDraft<K extends keyof Draft>(field:K,value:Draft[K]) {
    const updated={...conversation.current.draft,[field]:value};
    conversation.current.draft=updated;
    setDraft(updated);
    if (result?.reference) {setResult(null);submission.current=null;}
  }

  async function submitRequest(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (working.current || result?.reference) return;
    if(!draft.description.trim() || !draft.name.trim()) {
      setResult({text:c.required,error:true});
      return;
    }
    const website=String(new FormData(event.currentTarget).get('website')??'');
    const details=requestPayload(draft,locale,'',website);
    const fingerprint=JSON.stringify(details);
    if(submission.current?.fingerprint!==fingerprint) {
      submission.current={key:crypto.randomUUID(),fingerprint};
    }
    const payload={...details,key:submission.current.key};
    working.current=true;
    setSending(true);
    setResult(null);
    try {
      const response=await fetch(event.currentTarget.action,{
        method:'POST',headers:{'Content-Type':'application/json','X-Site-Language':locale},
        body:JSON.stringify(payload),
      });
      const data=await response.json() as {reference?:unknown; acknowledgment?:unknown; error?:unknown}|null;
      if (!response.ok || typeof data?.reference!=='string' || typeof data.acknowledgment!=='string') {
        setResult({text:typeof data?.error==='string'?data.error:c.retry,error:true});
      } else setResult({text:data.acknowledgment,reference:data.reference});
    } catch {setResult({text:c.retry,error:true});}
    finally {working.current=false;setSending(false);}
  }

  const navLinks=navigation.map(key=><a key={key} href={mainLink(key)} aria-current={view===key?'page':undefined} onClick={event=>{event.preventDefault();navigate(key);}}>{c.nav[key]}</a>);
  const presenting=isPresentation(view);
  const visibleAgent=presenting||(view==='agent'&&seenAgent);
  const presentationMuted=narration.muted||presentationBlocked||sleeping.current;
  const audioMuted=presenting?presentationMuted:narration.muted;
  const audioLabel=presenting
    ?(audioMuted?c.presentationResume:c.presentationMute)
    :(audioMuted?c.introResume:c.introPause);
  const compact=active && view!=='agent';
  const isListening=voice.microphone==='listening' || voice.microphone==='starting';
  const microphoneOn=isListening || voice.microphone==='paused';
  const agentText=active?message:stageLanguage.sleeping;
  const languageLabel=locale==='fr'?'English':'Français';
  const className=`v62 v65 v62-${view}${shown?' v62-presenting':''}`;

  const portrait=visibleAgent?(
    <aside className="v65-presence" aria-label={presenting?c.presentationLabel:c.agent}>
      <div className="v65-avatar" ref={narration.avatar}>
        <Avatar label={locale==='fr'?'Avatar de Rémi Bélanger':'Rémi Bélanger’s avatar'}/>
      </div>
      <div className="v79-voice-panel">
        <div className="v65-voice-tools">
          <button type="button" className="v62-quiet v65-sound" aria-pressed={audioMuted} onClick={presenting?togglePresentation:()=>narration.toggleMute(voice.pauseMicrophone)}><Icon name={audioMuted?'mute':'audio'}/><span>{audioLabel}</span></button>
          <details className="v65-transcript"><summary>{c.introText}</summary><p lang={content[transcript.locale].lang}>{transcript.text}</p></details>
        </div>
        {presenting&&presentationBlocked&&<p className="v62-agent-meta" role="status">{c.presentationFallback}</p>}
        {(!presenting||active)&&<div className="v65-agent-actions">
          {active&&compact&&<button type="button" className="v62-quiet" onClick={()=>navigate('agent')}>{c.reviewing}</button>}
          {!presenting&&<button type="button" className="v62-quiet" onClick={()=>active?disconnect():startExperience()}><Icon name="power"/>{active?c.disconnect:c.reconnect}</button>}
        </div>}
      </div>
    </aside>
  ):null;

  return <div ref={root} className={className} lang={c.lang}>
    <a className="v62-skip" href="#v62-main">{c.skip}</a>
    {!visibleAgent&&view!=='etude-de-cas'&&<div className="v62-architecture" aria-hidden="true"/>}
    <header className="v62-header">
      <a className="v74-header-logo" href={mainLink('accueil')} aria-label={`Rémi Bélanger — ${c.home}`} onClick={event=>{event.preventDefault();navigate('accueil');}}>
        <Monogram animated header/>
        <span className="rb-header-name">Rémi Bélanger</span>
      </a>
      <button className="v62-menu v62-quiet" type="button" aria-expanded={menu} aria-controls="v62-nav" onClick={()=>setMenu(!menu)}><Icon name={menu?'close':'menu'}/><span>{c.menu}</span></button>
      <a className="v62-language" href={localeLink} hrefLang={locale==='fr'?'en-CA':'fr-CA'} aria-label={languageLabel} lang={locale==='fr'?'en-CA':'fr-CA'}>{locale==='fr'?'EN':'FR'}</a>
      <nav id="v62-nav" className={menu?'v62-nav v62-nav-open':'v62-nav'} aria-label={c.navLabel} onKeyDown={e=>{if(e.key==='Escape'&&menu){setMenu(false);document.querySelector<HTMLButtonElement>('.v62-menu')?.focus();}}}>
        <a className="v75-menu-home" href={mainLink('accueil')} aria-current={view==='accueil'?'page':undefined} onClick={event=>{event.preventDefault();navigate('accueil');}}>{c.home}</a>
        {navLinks}
      </nav>
    </header>
    <audio ref={narration.media} preload="none" playsInline onPlaying={narration.onPlaying} onPause={narration.onPause} onEnded={narration.onEnded} onError={narration.onError}/>
    <main id="v62-main" tabIndex={-1} ref={panel} className="v62-main" data-view={view}>
      <div className="v65-scene" data-agent-visible={visibleAgent&&!presenting}>
      <div className="v65-content">
      {view==='accueil'&&<section className="v62-opening" aria-labelledby="v62-home-title">
        <Monogram animated/>
        <div className="rb-opening-copy">
          <h1 id="v62-home-title" className="rb-opening-trade">{openingTrade}</h1>
          <p className="rb-opening-quote"><q>{openingQuote}</q></p>
          <p className="rb-opening-proof">{c.openingProof}</p>
        </div>
        <button type="button" className="v62-pill v62-discover" onClick={startExperience}>{c.explore}<Icon name="arrow"/></button>
      </section>}
      {view==='agent'&&<section className="v62-dialogue" aria-label={c.agent}>
        <div className="v62-conversation" lang={stageLanguage.lang}>
          <div className="v62-glass v62-message" role="log" aria-live="polite" aria-atomic="true">
            {active && lastAnswer && <p className="v62-last-answer">{lastAnswer}</p>}
            <h1>{agentText}</h1>
          </div>
          {active&&<form className="v62-composer v62-glass" onSubmit={event=>{
            event.preventDefault();
            const spoken=voice.interim;
            if (microphoneOn) voice.stopMicrophone();
            void submitAnswer(spoken||input,Boolean(spoken));
          }}>
            <label className="v62-sr" htmlFor="v62-answer">{stageLanguage.answer}</label>
            <input id="v62-answer" value={voice.interim||input} onChange={event=>{
              if (microphoneOn) voice.stopMicrophone();
              setInput(event.target.value);
            }} placeholder={stageLanguage.input} maxLength={sizes.description} autoComplete="off" />
            {voice.available&&<button type="button" className="v62-icon" onClick={toggleMicrophone} aria-pressed={microphoneOn} title={microphoneOn?stageLanguage.voiceOff:stageLanguage.voice} aria-label={microphoneOn?stageLanguage.voiceOff:stageLanguage.voice}><Icon name={microphoneOn?'micOff':'mic'}/></button>}
            <button type="submit" className="v62-icon" title={stageLanguage.send} aria-label={stageLanguage.send}><Icon name="send"/></button>
          </form>}
          <div className="v62-agent-meta">
            {active&&<><p>{stageLanguage.agentNote}</p>
              {isListening&&<p role="status">{stageLanguage.listening}</p>}
              {voice.microphone==='paused'&&<p role="status">{stageLanguage.voicePaused}</p>}
              {(!voice.available || voice.microphone==='unavailable')&&<p role="status">{stageLanguage.voiceUnavailable}</p>}
            </>}
          </div>
        </div>
      </section>}
      {view==='etude-de-cas'&&<CaseStudy
        locale={locale}
        roof={roof}
        voice={voice}
        avatar={narration.avatar}
        onEvaluate={event=>{event.preventDefault();navigate('contact');}}
        onReturnToGuide={active?()=>navigate('agent'):undefined}
      />}
      {view==='approche'&&<section className="v62-panel v79-presentation-page">
        <div className="v62-section-heading"><p className="v62-kicker">{c.nav.approche}</p><h1>{c.approachTitle}</h1><p>{c.approachLead}</p></div>
        <div className="v79-presentation-grid">
          {portrait}
          <div className="v62-approach-grid">{c.approachSteps.map(([title,desc],index)=><article key={title} className="v62-glass v62-card v62-skill"><TechnicalDiagram index={index}/><h2>{title}</h2><p>{desc}</p></article>)}</div>
        </div>
      </section>}
      {view==='expertise'&&<section className="v62-panel v79-presentation-page">
        <div className="v62-section-heading"><p className="v62-kicker">{c.nav.expertise}</p><h1>{c.expertiseTitle}</h1><p>{c.expertiseLead}</p></div>
        <div className="v79-presentation-grid">
          {portrait}
          <div className="v62-skills-grid">{c.specialties.map(([title,desc],index)=><article key={title} className="v62-glass v62-card v62-skill"><TechnicalDiagram index={index}/><h2>{title}</h2><p>{desc}</p></article>)}</div>
        </div>
      </section>}
      {view==='contact'&&<section className="v62-panel v62-contact v79-presentation-page">
        <div className="v62-section-heading"><p className="v62-kicker">{c.nav.contact}</p><h1>{c.contactTitle}</h1><p>{c.contactLead}</p><p><a href={`mailto:${enquiryMailbox}`}>{enquiryMailbox}</a></p></div>
        <div className="v79-presentation-grid">
          {portrait}
          <form id="project-form" className="v62-glass v62-contact-form" method="post" action="/api/demandes" onSubmit={submitRequest}>
            {prefilled&&<p className="v62-form-notice">{c.prefilled}</p>}
            <div className="v62-form-grid">
              <label>{c.name}<input autoComplete="name" name="name" required maxLength={sizes.name} value={draft.name} onChange={event=>updateDraft('name',event.target.value)}/></label>
              <label>{c.email}<input autoComplete="email" name="email" required type="email" maxLength={sizes.email} value={draft.email} onChange={event=>updateDraft('email',event.target.value)}/></label>
              <label>{c.phone}<input autoComplete="tel" name="phone" type="tel" maxLength={sizes.phone} value={draft.phone} onChange={event=>updateDraft('phone',event.target.value)}/></label>
              <label>{c.city}<input autoComplete="address-level2" name="city" maxLength={sizes.city} value={draft.city} onChange={event=>updateDraft('city',event.target.value)}/></label>
              <label>{c.trade}<select name="trade" value={draft.work} onChange={event=>updateDraft('work',event.target.value as Work)}><option value="">{c.choose}</option>{serviceProfiles.map(profile=><option key={profile.slug} value={profile.slug}>{locale==='fr'?profile.value:profile.label}</option>)}</select></label>
              <label>{c.timing}<input name="timing" maxLength={sizes.timing} value={draft.timing} onChange={event=>updateDraft('timing',event.target.value)}/></label>
              <label className="v62-field-wide">{c.description}<textarea required name="description" rows={4} maxLength={sizes.description} placeholder={c.projectPlaceholder} value={draft.description} onChange={event=>updateDraft('description',event.target.value)}/></label>
              <label className="v62-field-wide">{c.constraints}<textarea name="constraints" rows={2} maxLength={sizes.constraints} value={draft.constraints} onChange={event=>updateDraft('constraints',event.target.value)}/></label>
            </div>
            <div hidden aria-hidden="true"><input name="website" tabIndex={-1} autoComplete="off"/></div>
            <p>{c.privacy}</p>
            <button className="v62-pill" type="submit" disabled={sending||Boolean(result?.reference)}>{sending?c.submitting:c.submit}<Icon name="arrow"/></button>
            {result && <p id="v62-response" className="v62-form-notice" role={result.error?'alert':'status'}>{result.text}{result.reference&&<span className="v62-reference">{c.reference} {result.reference}</span>}</p>}
          </form>
        </div>
      </section>}
      </div>
      {!presenting&&portrait}
      </div>
    </main>
    <footer className="v62-footer"><span>{c.area}</span></footer>
  </div>;
}
