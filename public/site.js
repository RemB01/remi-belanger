(() => {
 const form=document.getElementById('project-form');
 if(!form)return;
 const locale=form.dataset.locale==='en'?'en':'fr';
 document.documentElement.lang=locale==='en'?'en-CA':'fr-CA';
 const copy=locale==='en'?{
  empty:'Describe the work in a few words.',
  pending:'Saving your enquiry…',
  received:'Enquiry received',
  error:'Your enquiry could not be saved.',
  retry:'Your entries are still here. You can try again.',
 }:{
  empty:'Décris le travail en quelques mots.',
  pending:'Enregistrement de ta demande…',
  received:'Demande reçue',
  error:'La demande n’a pas pu être enregistrée.',
  retry:'Tes renseignements sont encore là. Tu peux réessayer.',
 };
 const menu=document.querySelector('.menu-toggle');
 const navigation=document.getElementById('header-menu');
 function setMenu(open){
  menu?.setAttribute('aria-expanded',String(open));
  navigation?.classList.toggle('is-open',open);
 }
 menu?.addEventListener('click',()=>setMenu(menu.getAttribute('aria-expanded')!=='true'));
 navigation?.addEventListener('click',event=>{if(event.target.closest('a'))setMenu(false);});
 document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&menu?.getAttribute('aria-expanded')==='true'){setMenu(false);menu.focus();}
 });
 const description=document.getElementById('description');
 const service=document.getElementById('univers');
 const summary=document.getElementById('summary');
 const button=form.querySelector('button[type="submit"]');
 let lastPayload='',submissionKey='',pending=false;
 function syncService(){
  document.querySelectorAll('[data-universe]').forEach(link=>{
   const selected=link.dataset.universe===service.value;
   link.classList.toggle('is-selected',selected);
   if(selected)link.setAttribute('aria-current','true');
   else link.removeAttribute('aria-current');
  });
 }
 service.addEventListener('change',syncService);
 document.querySelectorAll('[data-universe]').forEach(link=>link.addEventListener('click',()=>{
  service.value=link.dataset.universe;
  syncService();
  setMenu(false);
 }));
 description.addEventListener('input',()=>description.setCustomValidity(''));
 form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(pending)return;
  const details=description.value.trim();
  if(!details){
   description.setCustomValidity(copy.empty);
   description.reportValidity();
   return;
  }
  const payload={...Object.fromEntries(new FormData(form)),description:details,locale};
  const serialized=JSON.stringify(payload);
  if(serialized!==lastPayload){
   submissionKey=crypto.randomUUID();
   lastPayload=serialized;
  }
  pending=true;
  button.disabled=true;
  summary.hidden=false;
  summary.textContent=copy.pending;
  try{
   const response=await fetch(form.action,{
    method:'POST',headers:{'Content-Type':'application/json','X-Site-Language':locale},
    body:JSON.stringify({...payload,key:submissionKey}),
   });
   const data=await response.json();
   if(!response.ok||typeof data.reference!=='string'||typeof data.acknowledgment!=='string'){
    throw new Error(data.error||copy.error);
   }
   summary.textContent=copy.received+' · '+data.reference+'\n\n'+data.acknowledgment;
   form.reset();
   syncService();
   lastPayload='';
  }catch(error){
   summary.textContent=(error instanceof Error?error.message:copy.error)+' '+copy.retry;
  }finally{
   pending=false;
   button.disabled=false;
  }
 });
})();
