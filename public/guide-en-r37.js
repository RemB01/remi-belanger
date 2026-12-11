import {serviceProfiles} from './rb-services.mjs';
document.documentElement.lang="en-CA";
const displayValue=value=>serviceProfiles.find(service=>service.value===value)?.label||
 ({"À préciser":"To be confirmed","Maison":"House","Condo":"Condo","Logement locatif":"Rental property","Autre":"Other"})[value]||value;
import {composeProject} from './guide-model-en-r37.mjs';
const form=document.getElementById('project-form'),launcher=document.querySelector('[data-guide-start]');
if(form&&launcher){
 const intro=document.getElementById('rb-intro'),firstName=document.getElementById('rb-visitor-name'),stage=document.querySelector('.rb-avatar-stage'),universe=document.getElementById('univers');
 const service=()=>serviceProfiles.find(item=>item.value===draft.universe);
 const voiceRoot='/media/remi-voix-metiers-en/';
 const draft={universe:universe.value||'À préciser',need:'',building:'',sector:'',timing:'',priorities:'',constraints:'',budget:'',name:'',email:'',phone:''};
 let index=0,opened=false,generation=0,voiceEnabled=false,baseDescription='',lastPrepared=null,reviewValue=null;
 let quiet=false,visitorChoice=null,welcomeHeard=false,welcomeDone=false,welcomePending=false,activeKey=null,visualTimer=0,arrivedAt=0;
 const welcomeChoices=document.getElementById('rb-visitor-choices'),welcomeText=document.getElementById('rb-intro-invitation');
 const dialog=document.createElement('dialog');dialog.className='rb-visit';dialog.setAttribute('aria-labelledby','rb-visit-title');
 dialog.innerHTML="<header class=\"rb-visit-header\"><div class=\"rb-visit-character\" aria-label=\"Rémi is here to help\"><div class=\"rb-face\" role=\"img\" aria-label=\"Rémi in three-quarter view, with you throughout the visit\"><span class=\"rb-face-frame\"></span></div></div><span>With Rémi · Your project</span><button type=\"button\" id=\"rb-visit-close\" aria-label=\"Leave the guide\">Close</button><small id=\"rb-voice-playback-status\" role=\"status\">One question at a time.</small></header><div class=\"rb-visit-body\"><p id=\"rb-visit-progress\"></p><h1 id=\"rb-visit-title\" tabindex=\"-1\"></h1><p id=\"rb-visit-help\"></p><form id=\"rb-visit-answer\" novalidate></form><p id=\"rb-visit-error\" role=\"alert\"></p></div><footer class=\"rb-visit-footer\"><p>Preparation only · Nothing is sent here.</p><div><button type=\"button\" id=\"rb-visit-back\">Back</button><button type=\"button\" id=\"rb-visit-skip\">To be confirmed</button><button type=\"button\" id=\"rb-visit-next\">Continue</button></div></footer>";
 document.body.append(dialog);
 const title=dialog.querySelector('h1'),help=dialog.querySelector('#rb-visit-help'),answer=dialog.querySelector('form'),error=dialog.querySelector('#rb-visit-error'),back=dialog.querySelector('#rb-visit-back'),skip=dialog.querySelector('#rb-visit-skip'),next=dialog.querySelector('#rb-visit-next'),body=dialog.querySelector('.rb-visit-body');
 const playbackStatus=dialog.querySelector('#rb-voice-playback-status');
 const audio=document.createElement('audio');audio.id='rb-guide-audio';audio.preload='auto';audio.hidden=true;audio.src=voiceRoot+'welcome.mp3';document.body.append(audio);
 let manifest=null,clip=null,mouthFrame=0;
 fetch(voiceRoot+'manifest.json').then(r=>{if(!r.ok)throw new Error("Voice unavailable");return r.json();}).then(data=>{manifest=data;}).catch(()=>{});
 function resetFace(){document.querySelectorAll('.rb-face-frame').forEach(face=>face.style.setProperty('--rb-mouth-pos','0%'));}
 function stop(){generation++;welcomePending=false;cancelAnimationFrame(mouthFrame);audio.pause();dialog.classList.remove('is-speaking');document.body.classList.remove('rb-voice-speaking','rb-welcome-speaking');resetFace();}
 function clearVisual(){clearTimeout(visualTimer);visualTimer=0;}
 function removeWelcomeGestures(){document.removeEventListener('touchend',firstContact);document.removeEventListener('click',firstContact);document.removeEventListener('keydown',firstContact);}
 function finishWelcome(){
  if(welcomeDone||visitorChoice)return;
  welcomeDone=true;clearVisual();removeWelcomeGestures();stop();
  stage.closest('.rb-welcome').dataset.welcomePhase='choice';
  welcomeText.textContent="Would you like me to guide you, or would you rather explore on your own?";
  welcomeChoices.hidden=false;
 }
 function caption(elapsed,duration){
  const text=elapsed<duration*.45?"I’m a handyman in Montréal and the surrounding areas.":elapsed<duration*.85?"I can guide you, or you can look around on your own.":"It’s your choice.";
  if(welcomeText.textContent!==text)welcomeText.textContent=text;
 }
 function visualWelcome(){
  if(welcomeDone||visitorChoice||(!audio.paused&&activeKey==='welcome'))return;
  const duration=manifest?.clips.welcome?.duration||9;
  const elapsed=(performance.now()-arrivedAt)/1000;
  caption(elapsed,duration);
  if(elapsed>=duration){finishWelcome();return;}
  visualTimer=setTimeout(visualWelcome,200);
 }
 function currentClip(){
  if(index===0&&!welcomeHeard)return 'start';
  const profile=service();
  return index===1&&profile?'1-'+profile.slug:String(index);
 }
 function clipURL(key){return voiceRoot+key+'.mp3';}
 function play(key){
  stop();const request=generation;clip=null;activeKey=key;
  const welcoming=key==='welcome';if(welcoming)welcomePending=true;
  audio.src=clipURL(key);
  // Keep the actual play call inside the natural gesture, without a network await.
  const started=audio.play();
  return Promise.resolve(started).then(()=>{
   if(request!==generation)return false;
   welcomePending=false;document.body.classList.add('rb-voice-speaking');
   if(welcoming){clearVisual();document.body.classList.add('rb-welcome-speaking');}
   else{dialog.classList.add('is-speaking');playbackStatus.textContent="Rémi is here to help.";}
   const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
   function move(){
    if(request!==generation||audio.paused||audio.ended)return;
    clip=manifest?.clips[key];
    if((key==='welcome'||key==='start')&&audio.currentTime>=2.4)welcomeHeard=true;
    if(welcoming)caption(audio.currentTime,clip?.duration||audio.duration||9);
    const level=clip?.mouth[Math.floor(audio.currentTime/(manifest?.stepSeconds||.05))]||0;
    const pose=level<.12?0:level<.52?50:100;
    if(!reduced)document.querySelectorAll('.rb-face-frame').forEach(face=>face.style.setProperty('--rb-mouth-pos',pose+'%'));
    mouthFrame=requestAnimationFrame(move);
   }
   move();return true;
  }).catch(()=>{
   if(request!==generation)return false;
   stop();
   if(welcoming){if(!welcomeDone&&!visitorChoice){if(!arrivedAt)arrivedAt=performance.now();clearVisual();visualWelcome();}}
   else playbackStatus.textContent="You can read the question and continue at your own pace.";
   return false;
  });
 }
 function welcome(){if(welcomeDone||intro.hidden||visitorChoice||welcomePending||document.hidden||(!audio.paused&&activeKey==='welcome'))return;play('welcome');}
 function firstContact(event){
  if(welcomeDone||visitorChoice||event.target instanceof Element&&event.target.closest('a'))return;
  if(event.type==='keydown'&&(event.ctrlKey||event.metaKey||event.altKey||!['Enter',' '].includes(event.key)&&event.key.length!==1))return;
  const rect=stage.closest('.rb-welcome').getBoundingClientRect();if(rect.bottom<0||rect.top>innerHeight)return;
  if(!arrivedAt){arrive();return;}
  welcome();
 }
 document.addEventListener('touchend',firstContact,{passive:true});document.addEventListener('click',firstContact);document.addEventListener('keydown',firstContact);
 audio.addEventListener('ended',()=>{const key=activeKey;stop();if(key==='welcome'){welcomeHeard=true;finishWelcome();}else playbackStatus.textContent="Your turn · Take your time to answer";});
 audio.addEventListener('error',()=>{if(!audio.error)return;const welcoming=activeKey==='welcome';stop();if(welcoming&&!welcomeDone&&!visitorChoice){clearVisual();visualWelcome();}else playbackStatus.textContent="You can read the question and continue at your own pace.";});
 function grow(input){if(!input||input.hidden||!input.isConnected)return;input.style.height='auto';input.style.height=Math.max(150,input.scrollHeight+2)+'px';}
 const mainDescription=document.getElementById('description');mainDescription.addEventListener('input',()=>grow(mainDescription));requestAnimationFrame(()=>grow(mainDescription));
 const screens=[
  {title:"What would you like help with?",help:"Choose the main type of work. You can also leave it to be confirmed."},
  {title:()=>service()?.questionEn||"What would you like done?",help:"Describe what needs attention and the result you want.",key:"need",label:"Your answer",placeholder:()=>service()?.exampleEn||"For example, fix a door that won’t close properly.",max:900},
  {title:"Where is the project?",help:"A city or neighbourhood is enough. No exact address is needed at this stage."},
  {title:"When would you like the work done?",help:"Give a time frame and let me know if your dates are flexible.",key:'timing',label:"Your preferred time frame",placeholder:"For example: in the spring, with flexible dates",max:200},
  {title:"What matters most to you?",help:"What result would you like? What’s essential, and what could wait?",key:'priorities',label:"Your priorities",placeholder:"What matters most to me is…",max:700},
  {title:"What constraints should we know about?",help:"Think about access, occupied spaces, working hours or anything that needs to stay in place.",key:'constraints',label:"Any constraints",placeholder:"For example: access is available only in the afternoon…",max:700},
  {title:"Do you have a budget in mind?",help:"This is optional. A range helps prepare the conversation; it is not a price or a quote.",key:'budget',label:"Your estimated budget",placeholder:"A range, or “to be confirmed”",max:200},
  {title:"How can I reach you?",help:"You can prepare these details now, or add them in the final form."},
  {title:"Here’s what you’ve prepared",help:"Review your summary. You can edit it here or go back to earlier steps. The button prepares the form; it does not send anything."}
 ];
 function control(key,label,{type='text',placeholder='',max=150,area=false}={}){const wrap=document.createElement('div'),lab=document.createElement('label'),input=document.createElement(area?'textarea':'input');lab.htmlFor='rb-answer-'+key;lab.textContent=label;input.id=lab.htmlFor;input.name=key;if(!area)input.type=type;input.maxLength=max;input.placeholder=placeholder;input.value=draft[key]||'';input.autocomplete=({name:'name',email:'email',phone:'tel'})[key]||'off';input.addEventListener('input',()=>{draft[key]=input.value;reviewValue=null;error.textContent='';if(area)grow(input);});wrap.append(lab,input);answer.append(wrap);}
 function choices(key,items){const group=document.createElement('div');group.className='rb-visit-choices';for(const value of items){const button=document.createElement('button');button.type='button';button.textContent=displayValue(value);button.setAttribute('aria-pressed',String(draft[key]===value));button.addEventListener('click',()=>{draft[key]=value;reviewValue=null;group.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));});group.append(button);}answer.append(group);}
 function render(){const screen=screens[index];title.textContent=typeof screen.title==='function'?screen.title():screen.title;help.textContent=typeof screen.help==='function'?screen.help():screen.help;dialog.querySelector('#rb-visit-progress').textContent="Step "+(index+1)+" of "+screens.length;answer.replaceChildren();error.textContent='';back.disabled=index===0;skip.hidden=index===8;next.textContent=index===8?"Review in the form":"Continue";
 if(index===0)choices('universe',[...serviceProfiles.map(item=>item.value),'À préciser']);
 else if(index===2){control('sector',"City or neighbourhood",{max:150,placeholder:"For example: Longueuil"});const label=document.createElement('p');label.className='rb-field-label';label.textContent="Building type (optional)";answer.append(label);choices('building',['Maison','Condo','Logement locatif','Autre','À préciser']);}
 else if(index===7){control('name',"Your name",{max:100});control('email',"Your email",{type:'email',max:254});control('phone',"Your phone number (optional)",{type:'tel',max:40});}
 else if(index===8){const meta=document.createElement('p');meta.className='rb-visit-review-meta';meta.textContent="Project type: "+displayValue(draft.universe)+" · Area: "+(draft.sector||'To be confirmed')+"\nContact: "+(draft.name||'To be confirmed')+' · '+(draft.email||"email to add")+(draft.phone?' · '+draft.phone:'');answer.append(meta);const label=document.createElement('label');label.htmlFor='rb-review';label.textContent="Your summary";const read=document.createElement('article');read.id='rb-review-read';read.tabIndex=0;read.setAttribute('aria-label',"Your project summary");const input=document.createElement('textarea');input.id='rb-review';input.maxLength=5000;input.className='rb-review';input.value=reviewValue??composeProject(draft,baseDescription);input.hidden=true;read.textContent=input.value||"No details have been added yet.";const edit=document.createElement('button');edit.type='button';edit.className='rb-review-edit';edit.textContent="Edit this summary";edit.addEventListener('click',()=>{const writing=input.hidden;input.hidden=!writing;read.hidden=writing;edit.textContent=writing?"Back to reading":"Edit this summary";label.textContent=writing?"Edit your summary":"Your summary";if(writing){grow(input);input.focus({preventScroll:true});}else{read.textContent=input.value||"No details have been added yet.";}});input.addEventListener('input',()=>{reviewValue=input.value;read.textContent=input.value;error.textContent='';grow(input);});answer.append(label,read,edit,input);}

 else control(screen.key,screen.label,{area:true,max:screen.max,placeholder:typeof screen.placeholder==='function'?screen.placeholder():screen.placeholder});
 body.scrollTop=0;title.focus({preventScroll:true});requestAnimationFrame(()=>answer.querySelectorAll('textarea').forEach(grow));if(voiceEnabled)play(currentClip());else{stop();playbackStatus.textContent="You can read at your own pace.";}}
 function dimensions(){if(!dialog.open)return;const viewport=window.visualViewport;if(viewport){dialog.style.width=Math.floor(viewport.width)+'px';dialog.style.left=Math.round(viewport.offsetLeft)+'px';dialog.style.right='auto';dialog.style.height=Math.round(viewport.height)+'px';dialog.style.top=Math.round(viewport.offsetTop)+'px';dialog.classList.toggle('rb-keyboard-active',viewport.height<550);requestAnimationFrame(()=>answer.querySelectorAll('textarea').forEach(grow));}}
 function open(){if(opened)return;clearVisual();removeWelcomeGestures();opened=true;intro.hidden=true;document.body.classList.remove('rb-onboarding');draft.name ||= document.getElementById('client-name').value||firstName.value.trim();draft.email ||= document.getElementById('client-email').value;draft.phone ||= document.getElementById('client-phone').value;draft.sector ||= document.getElementById('secteur').value;const current=document.getElementById('description').value;if(current!==lastPrepared)baseDescription=current;dialog.showModal();dimensions();render();}
 function standby(){stop();if(dialog.open)dialog.close();opened=false;launcher.focus({preventScroll:true});}
 function prepare(){const value=answer.querySelector('#rb-review').value.trim();if(value.length>5000){error.textContent="The summary is too long. Please shorten it to 5,000 characters or fewer.";return;}reviewValue=value;lastPrepared=value;document.getElementById('description').value=value;grow(mainDescription);universe.value=draft.universe;universe.dispatchEvent(new Event('change',{bubbles:true}));for(const [key,id]of [['name','client-name'],['email','client-email'],['phone','client-phone'],['sector','secteur']])document.getElementById(id).value=draft[key]||'';standby();document.getElementById('projet').scrollIntoView({behavior:'instant',block:'start'});document.getElementById('description').focus({preventScroll:true});const summary=document.getElementById('summary');if(summary){summary.hidden=false;summary.textContent="Summary prepared. Nothing has been sent. Check your contact details before choosing “Send my enquiry”.";}}
 next.addEventListener('click',()=>{if(index===8)prepare();else{index++;render();}});back.addEventListener('click',()=>{if(index>0){index--;render();}});skip.addEventListener('click',()=>{index=Math.min(index+1,8);render();});dialog.querySelector('#rb-visit-close').addEventListener('click',standby);dialog.addEventListener('close',()=>{opened=false;stop();});answer.addEventListener('submit',e=>{e.preventDefault();next.click();});
 function guided(){quiet=false;visitorChoice='guided';voiceEnabled=true;open();}
 launcher.addEventListener('click',guided);document.getElementById('rb-accept-guide').addEventListener('click',guided);document.getElementById('rb-explore').addEventListener('click',()=>{visitorChoice='solo';quiet=true;voiceEnabled=false;intro.hidden=true;document.body.classList.remove('rb-onboarding');stop();launcher.focus({preventScroll:true});});
 document.querySelectorAll('[data-universe]').forEach(link=>link.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();visitorChoice='project';voiceEnabled=!quiet;draft.universe=link.dataset.universe;universe.value=draft.universe;universe.dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('.menu-toggle')?.setAttribute('aria-expanded','false');document.getElementById('header-menu')?.classList.remove('is-open');index=1;reviewValue=null;open();},true));
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});window.visualViewport?.addEventListener('resize',dimensions);window.visualViewport?.addEventListener('scroll',dimensions);document.body.classList.add('rb-onboarding');
 // Present first; show the two visit choices only when the introduction ends.
 function arrive(){if(arrivedAt)return;arrivedAt=performance.now();stage.closest('.rb-welcome').dataset.welcomePhase='presenting';requestAnimationFrame(()=>stage.classList.add('is-arrived'));visualWelcome();welcome();}
 if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)&&!visitorChoice){arrive();observer.disconnect();}},{threshold:.08});observer.observe(stage.closest('.rb-welcome'));}else arrive();
}
