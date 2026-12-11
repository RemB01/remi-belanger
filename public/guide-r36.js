import {projectQuestion,composeProject} from './guide-model-r31.mjs';
const form=document.getElementById('project-form'),launcher=document.querySelector('[data-guide-start]');
if(form&&launcher){
 const intro=document.getElementById('rb-intro'),firstName=document.getElementById('rb-visitor-name'),stage=document.querySelector('.rb-avatar-stage'),universe=document.getElementById('univers');
 const draft={universe:universe.value||'À préciser',need:'',building:'',sector:'',timing:'',priorities:'',constraints:'',budget:'',name:'',email:'',phone:''};
 let index=0,opened=false,generation=0,voiceEnabled=false,baseDescription='',lastPrepared=null,reviewValue=null;
 let visitorChoice=null,welcomeStarted=false,welcomeIntroduced=false,welcomeCompleted=false,welcomePending=false,welcomeSuppressed=false,activeKey=null;
 const welcomeButton=document.getElementById('rb-welcome-play'),welcomeStatus=document.getElementById('rb-welcome-audio-status'),welcomeCue=document.getElementById('rb-welcome-cue-text');
 const dialog=document.createElement('dialog');dialog.className='rb-visit';dialog.setAttribute('aria-labelledby','rb-visit-title');
 dialog.innerHTML=`<header class="rb-visit-header"><div class="rb-visit-character" aria-label="Rémi t’accompagne"><div class="rb-face" role="img" aria-label="Rémi de trois quarts, qui reste avec toi pendant la visite"><span class="rb-face-frame"></span></div></div><span>Avec Rémi · Ton projet</span><button type="button" id="rb-visit-close" aria-label="Mettre en veille">Veille</button><button type="button" id="rb-voice-toggle">Activer la voix</button><small id="rb-voice-playback-status" role="status">Voix de démonstration</small></header><div class="rb-visit-body"><p id="rb-visit-progress"></p><h1 id="rb-visit-title" tabindex="-1"></h1><p id="rb-visit-help"></p><form id="rb-visit-answer" novalidate></form><p id="rb-visit-error" role="alert"></p></div><footer class="rb-visit-footer"><p>Préparation seulement · Rien n’est envoyé ici.</p><div><button type="button" id="rb-visit-back">Retour</button><button type="button" id="rb-visit-skip">À préciser</button><button type="button" id="rb-visit-next">Continuer</button></div></footer>`;
 document.body.append(dialog);
 const title=dialog.querySelector('h1'),help=dialog.querySelector('#rb-visit-help'),answer=dialog.querySelector('form'),error=dialog.querySelector('#rb-visit-error'),back=dialog.querySelector('#rb-visit-back'),skip=dialog.querySelector('#rb-visit-skip'),next=dialog.querySelector('#rb-visit-next'),body=dialog.querySelector('.rb-visit-body');
 const voiceButton=dialog.querySelector('#rb-voice-toggle'),playbackStatus=dialog.querySelector('#rb-voice-playback-status');
 // One media element for welcome and questions. Gesture playback stays synchronous.
 const audio=document.createElement('audio');audio.id='rb-guide-audio';audio.preload='auto';audio.hidden=true;audio.src='/media/remi-welcome-r35/welcome.mp3';document.body.append(audio);
 let manifest=null,clip=null,mouthFrame=0;
 fetch('/media/remi-welcome-r35/manifest.json').then(r=>{if(!r.ok)throw new Error('Voix indisponible');return r.json();}).then(data=>{manifest=data;}).catch(()=>{});
 function voiceUI(){voiceButton.textContent=voiceEnabled?'Couper la voix':'Activer la voix';voiceButton.setAttribute('aria-pressed',String(voiceEnabled));}
 function welcomeUI(){
  const talking=activeKey==='welcome'&&!audio.paused;
  welcomeButton.setAttribute('aria-label',intro.hidden?'Rappeler Rémi pour être guidé':talking?'Couper la présentation de Rémi':welcomeCompleted?'Réécouter la présentation de Rémi':'Écouter la présentation de Rémi');
  welcomeCue.textContent=intro.hidden?'Besoin d’aide ?':talking?'Couper la voix':welcomeCompleted?'Réécouter Rémi':'Écouter Rémi';
 }
 function resetFace(){document.querySelectorAll('.rb-face-frame').forEach(face=>face.style.setProperty('--rb-mouth-pos','0%'));}
 function stop(){generation++;welcomePending=false;cancelAnimationFrame(mouthFrame);audio.pause();dialog.classList.remove('is-speaking');document.body.classList.remove('rb-voice-speaking','rb-welcome-speaking');welcomeUI();resetFace();voiceUI();}
 function currentClip(){if(index===0&&!welcomeIntroduced)return 'start';return index===1?'1-'+(draft.universe==='Entretien'?'entretien':draft.universe==='Aménagement'?'amenagement':'renovation'):String(index);}
 function clipURL(key){return (key==='welcome'||key==='start'?'/media/remi-welcome-r35/':'/media/remi-voice-r34/')+key+'.mp3';}
 function play(key){
  stop();const request=generation;clip=null;activeKey=key;
  const welcoming=key==='welcome';if(welcoming)welcomePending=true;
  audio.src=clipURL(key);
  if(welcoming)welcomeStatus.textContent='Rémi se prépare à te souhaiter la bienvenue…';else playbackStatus.textContent='La voix démarre…';
  // In click/keydown handlers, call play before any fetch/await for iPhone.
  const started=audio.play();
  return Promise.resolve(started).then(()=>{
   if(request!==generation)return false;
   welcomePending=false;document.body.classList.add('rb-voice-speaking');
   if(welcoming){
    welcomeStarted=true;document.body.classList.add('rb-welcome-speaking');welcomeUI();welcomeStatus.textContent='Rémi se présente. Tu peux choisir ta visite à tout moment.';
   }else{dialog.classList.add('is-speaking');playbackStatus.textContent='Rémi te guide · Voix de démonstration';}
   const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
   function move(){
    if(request!==generation||audio.paused||audio.ended)return;
    if((key==='welcome'||key==='start')&&audio.currentTime>=2.4)welcomeIntroduced=true;
    clip=manifest?.clips[key];
    const level=clip?.mouth[Math.floor(audio.currentTime/(manifest?.stepSeconds||.05))]||0;
    const pose=level<.12?0:level<.52?50:100;
    if(!reduced)document.querySelectorAll('.rb-face-frame').forEach(face=>face.style.setProperty('--rb-mouth-pos',pose+'%'));
    mouthFrame=requestAnimationFrame(move);
   }
   move();return true;
  }).catch(()=>{
   if(request!==generation)return false;
   if(welcoming){stop();welcomeStatus.textContent='Touche cet accueil ou « Écouter Rémi » pour lancer sa présentation.';}
   else{voiceEnabled=false;stop();playbackStatus.textContent='Lecture bloquée : touche « Activer la voix ».';}
   return false;
  });
 }
 function welcome(){if(intro.hidden||visitorChoice||welcomeStarted||welcomePending||welcomeSuppressed||document.hidden)return;play('welcome');}
 welcomeButton.addEventListener('click',()=>{
  if(intro.hidden){guided();return;}
  if(activeKey==='welcome'&&!audio.paused){welcomeSuppressed=true;stop();welcomeStatus.textContent='Présentation en pause. Touche Rémi pour la relancer.';}
  else if(!intro.hidden&&!visitorChoice){welcomeSuppressed=false;play('welcome');}
 });
 // The welcome itself supplies the first user gesture; name entry is not
 // the audio control. Explicit choices and controls retain their own action.
 const welcomeCard=stage.closest('.rb-welcome');
 welcomeCard.addEventListener('click',event=>{
  if(!(event.target instanceof Element)||event.target.closest('button,a'))return;
  welcome();
 });
 welcomeCard.addEventListener('keydown',event=>{
  if(!(event.target instanceof Element)||event.target.closest('button,a')||event.ctrlKey||event.metaKey||event.altKey||event.key.length!==1)return;
  welcome();
 });
 audio.addEventListener('ended',()=>{
  const key=activeKey;stop();if(key==='welcome'){welcomeCompleted=true;welcomeIntroduced=true;welcomeStatus.textContent='À toi de choisir : accompagné ou à ton rythme.';welcomeUI();}
  else{if(key==='start')welcomeIntroduced=true;playbackStatus.textContent='À toi · Prends ton temps pour répondre';}
 });
 audio.addEventListener('error',()=>{if(!audio.error)return;const welcoming=activeKey==='welcome';voiceEnabled=false;stop();if(welcoming)welcomeStatus.textContent='Tu peux lire l’accueil ou toucher Rémi pour réessayer.';else playbackStatus.textContent='Voix indisponible · Tu peux continuer à lire';});
 voiceButton.addEventListener('click',()=>{voiceEnabled=!voiceEnabled;if(voiceEnabled)play(currentClip());else{stop();playbackStatus.textContent='Voix coupée · Le guide reste avec toi';}});
 function grow(input){if(!input||input.hidden||!input.isConnected)return;input.style.height='auto';input.style.height=Math.max(150,input.scrollHeight+2)+'px';}
 const mainDescription=document.getElementById('description');mainDescription.addEventListener('input',()=>grow(mainDescription));requestAnimationFrame(()=>grow(mainDescription));
 const screens=[
  {title:'Quel est ton projet ?',help:'Choisis le besoin principal. Tu peux aussi le laisser à préciser.'},
  {title:()=>projectQuestion(draft.universe),help:()=>draft.universe==='Entretien'?'Décris ce que tu observes et depuis quand.':'Indique l’espace concerné, ce qui existe déjà et ce que tu veux changer.',key:'need',label:'Ta réponse',placeholder:'Ex. : je voudrais transformer…',max:900},
  {title:'Où se trouve le projet ?',help:'Une ville ou un quartier suffit. Pas d’adresse précise à ce stade.'},
  {title:'Pour quelle période aimerais-tu les travaux ?',help:'Indique une période et dis-nous si les dates sont flexibles.',key:'timing',label:'Ta période souhaitée',placeholder:'Ex. : au printemps, dates flexibles',max:200},
  {title:'Qu’est-ce qui compte le plus pour toi ?',help:'Quel résultat veux-tu obtenir ? Qu’est-ce qui est indispensable, et qu’est-ce qui peut attendre ?',key:'priorities',label:'Tes priorités',placeholder:'Le plus important pour moi, c’est…',max:700},
  {title:'Quelles contraintes faut-il connaître ?',help:'Pense à l’accès, à un espace occupé, aux horaires ou à ce qui doit être conservé.',key:'constraints',label:'Tes contraintes, s’il y en a',placeholder:'Ex. : le commerce reste ouvert pendant les travaux…',max:700},
  {title:'As-tu une idée du budget ?',help:'C’est facultatif. Une fourchette aide à préparer l’échange, mais ce n’est ni un prix ni une soumission.',key:'budget',label:'Ton budget indicatif',placeholder:'Une fourchette, ou « à préciser »',max:200},
  {title:'Comment Rémi pourra-t-il te joindre ?',help:'Tu peux préparer ces renseignements maintenant ou les compléter dans le formulaire final.'},
  {title:'Voici ce que tu as préparé',help:'Relis ton résumé. Tu peux le corriger ici ou revenir aux étapes précédentes. Le bouton prépare le formulaire ; il n’envoie rien.'}
 ];
 function control(key,label,{type='text',placeholder='',max=150,area=false}={}){const wrap=document.createElement('div'),lab=document.createElement('label'),input=document.createElement(area?'textarea':'input');lab.htmlFor='rb-answer-'+key;lab.textContent=label;input.id=lab.htmlFor;input.name=key;if(!area)input.type=type;input.maxLength=max;input.placeholder=placeholder;input.value=draft[key]||'';input.autocomplete=({name:'name',email:'email',phone:'tel'})[key]||'off';input.addEventListener('input',()=>{draft[key]=input.value;reviewValue=null;error.textContent='';if(area)grow(input);});wrap.append(lab,input);answer.append(wrap);}
 function choices(key,items){const group=document.createElement('div');group.className='rb-visit-choices';for(const value of items){const button=document.createElement('button');button.type='button';button.textContent=value;button.setAttribute('aria-pressed',String(draft[key]===value));button.addEventListener('click',()=>{draft[key]=value;reviewValue=null;group.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));});group.append(button);}answer.append(group);}
 function render(){const screen=screens[index];title.textContent=typeof screen.title==='function'?screen.title():screen.title;help.textContent=typeof screen.help==='function'?screen.help():screen.help;dialog.querySelector('#rb-visit-progress').textContent='Étape '+(index+1)+' sur '+screens.length;answer.replaceChildren();error.textContent='';back.disabled=index===0;skip.hidden=index===8;next.textContent=index===8?'Revoir dans le formulaire':'Continuer';
 if(index===0)choices('universe',['Rénovation','Aménagement','Entretien','À préciser']);
 else if(index===2){control('sector','Ville ou quartier',{max:150,placeholder:'Ex. : Longueuil'});const label=document.createElement('p');label.className='rb-field-label';label.textContent='Type de bâtiment (facultatif)';answer.append(label);choices('building',['Maison','Condo','Logement locatif','Local commercial','À préciser']);}
 else if(index===7){control('name','Ton nom',{max:100});control('email','Ton courriel',{type:'email',max:254});control('phone','Ton téléphone (facultatif)',{type:'tel',max:40});}
 else if(index===8){const meta=document.createElement('p');meta.className='rb-visit-review-meta';meta.textContent='Univers : '+draft.universe+' · Secteur : '+(draft.sector||'À préciser')+'\nContact : '+(draft.name||'À préciser')+' · '+(draft.email||'courriel à compléter')+(draft.phone?' · '+draft.phone:'');answer.append(meta);const label=document.createElement('label');label.htmlFor='rb-review';label.textContent='Ton résumé';const read=document.createElement('article');read.id='rb-review-read';read.tabIndex=0;read.setAttribute('aria-label','Résumé de ton projet');const input=document.createElement('textarea');input.id='rb-review';input.maxLength=5000;input.className='rb-review';input.value=reviewValue??composeProject(draft,baseDescription);input.hidden=true;read.textContent=input.value||'Aucune précision ajoutée pour le moment.';const edit=document.createElement('button');edit.type='button';edit.className='rb-review-edit';edit.textContent='Modifier ce résumé';edit.addEventListener('click',()=>{const writing=input.hidden;input.hidden=!writing;read.hidden=writing;edit.textContent=writing?'Revenir à la lecture':'Modifier ce résumé';label.textContent=writing?'Ton résumé à modifier':'Ton résumé';if(writing){grow(input);input.focus({preventScroll:true});}else{read.textContent=input.value||'Aucune précision ajoutée pour le moment.';}});input.addEventListener('input',()=>{reviewValue=input.value;read.textContent=input.value;error.textContent='';grow(input);});answer.append(label,read,edit,input);}

 else control(screen.key,screen.label,{area:true,max:screen.max,placeholder:screen.placeholder});
 body.scrollTop=0;title.focus({preventScroll:true});requestAnimationFrame(()=>answer.querySelectorAll('textarea').forEach(grow));if(voiceEnabled)play(currentClip());else{stop();playbackStatus.textContent='Voix coupée · Tu peux lire à ton rythme';}}
 function dimensions(){if(!dialog.open)return;const viewport=window.visualViewport;if(viewport){dialog.style.width=Math.floor(viewport.width)+'px';dialog.style.left=Math.round(viewport.offsetLeft)+'px';dialog.style.right='auto';dialog.style.height=Math.round(viewport.height)+'px';dialog.style.top=Math.round(viewport.offsetTop)+'px';dialog.classList.toggle('rb-keyboard-active',viewport.height<550);requestAnimationFrame(()=>answer.querySelectorAll('textarea').forEach(grow));}}
 function open(){if(opened)return;opened=true;intro.hidden=true;document.body.classList.remove('rb-onboarding');draft.name ||= document.getElementById('client-name').value||firstName.value.trim();draft.email ||= document.getElementById('client-email').value;draft.phone ||= document.getElementById('client-phone').value;draft.sector ||= document.getElementById('secteur').value;const current=document.getElementById('description').value;if(current!==lastPrepared)baseDescription=current;dialog.showModal();dimensions();render();}
 function standby(){stop();if(dialog.open)dialog.close();opened=false;launcher.focus({preventScroll:true});}
 function prepare(){const value=answer.querySelector('#rb-review').value.trim();if(value.length>5000){error.textContent='Le résumé est trop long. Raccourcis-le à 5 000 caractères maximum.';return;}reviewValue=value;lastPrepared=value;document.getElementById('description').value=value;grow(mainDescription);universe.value=draft.universe;universe.dispatchEvent(new Event('change',{bubbles:true}));for(const [key,id]of [['name','client-name'],['email','client-email'],['phone','client-phone'],['sector','secteur']])document.getElementById(id).value=draft[key]||'';standby();document.getElementById('projet').scrollIntoView({behavior:'instant',block:'start'});document.getElementById('description').focus({preventScroll:true});const summary=document.getElementById('summary');if(summary){summary.hidden=false;summary.textContent='Résumé préparé. Rien n’a été envoyé. Vérifie tes coordonnées avant de choisir « Envoyer ma demande ».';}}
 next.addEventListener('click',()=>{if(index===8)prepare();else{index++;render();}});back.addEventListener('click',()=>{if(index>0){index--;render();}});skip.addEventListener('click',()=>{index=Math.min(index+1,8);render();});dialog.querySelector('#rb-visit-close').addEventListener('click',standby);dialog.addEventListener('close',()=>{opened=false;stop();});answer.addEventListener('submit',e=>{e.preventDefault();next.click();});
 function guided(){visitorChoice='guided';voiceEnabled=true;open();}
 launcher.addEventListener('click',guided);document.getElementById('rb-accept-guide').addEventListener('click',guided);document.getElementById('rb-explore').addEventListener('click',()=>{visitorChoice='solo';welcomeSuppressed=true;voiceEnabled=false;intro.hidden=true;document.body.classList.remove('rb-onboarding');stop();launcher.focus({preventScroll:true});});
 document.querySelectorAll('[data-universe]').forEach(link=>link.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();visitorChoice='project';draft.universe=link.dataset.universe;universe.value=draft.universe;universe.dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('.menu-toggle')?.setAttribute('aria-expanded','false');document.getElementById('header-menu')?.classList.remove('is-open');index=1;reviewValue=null;open();},true));
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});window.visualViewport?.addEventListener('resize',dimensions);window.visualViewport?.addEventListener('scroll',dimensions);document.body.classList.add('rb-onboarding');
 // The visual welcome arrives independently of audio permission. A refused
 // autoplay never hides the greeting or makes the name field an unlock step.
 function arrive(){requestAnimationFrame(()=>stage.classList.add('is-arrived'));welcome();}
 if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)&&!visitorChoice){arrive();observer.disconnect();}},{threshold:.45});observer.observe(stage);}else arrive();
}
