(()=>{
 const guide=document.getElementById('rb-guide'),start=document.querySelector('[data-guide-start]'),form=document.getElementById('project-form');
 if(!guide||!start||!form)return;
 const submit=form.querySelector('[type="submit"]'),originalLabel=submit.textContent,stage=document.querySelector('.rb-avatar-stage'),avatar=stage.querySelector('img');
 const slot=document.createElement('div');slot.className='rb-guide-portrait';guide.querySelector('.rb-guide-top img').replaceWith(slot);
 const title=document.getElementById('rb-guide-title'),message=document.getElementById('rb-guide-message'),progress=document.getElementById('rb-guide-progress'),recap=document.getElementById('rb-guide-recap'),prev=document.getElementById('rb-guide-prev'),next=document.getElementById('rb-guide-next'),end=document.getElementById('rb-guide-end');
 const steps=[
  {target:'.rb-welcome-choices',title:'Votre type de projet',text:'Rénovation, aménagement ou entretien ? Un choix prépare le formulaire. Vous pouvez aussi parcourir l’essai sans rien remplir.'},
  {target:'#travaux',title:'Voir le travail de Rémi',text:'La vidéo donne un aperçu d’un chantier partagé par Rémi. Vous gardez la main sur sa lecture ; le guide n’ajoute aucun son.'},
  {target:'#demarche',title:'Comprendre la suite',text:'Votre besoin, les détails utiles, puis les possibilités à confirmer ensemble. Le guide ne fixe ni prix ni rendez-vous.'},
  {target:'#description',title:'Décrire votre idée',text:'Quelques mots suffisent pour présenter votre besoin. Dans cet essai, vous pouvez laisser les champs vides. Rien ne sera envoyé.'},
  {target:'#client-name',title:'Préparer vos coordonnées',text:'Le formulaire prévoit votre nom et votre courriel ; téléphone et secteur sont facultatifs. L’envoi reste désactivé pendant cet essai.'},
  {target:'#project-form',title:'Relire avant de décider',text:'Voici uniquement ce qui est affiché dans les champs. Terminer l’essai ne transmet rien. Vous pourrez ensuite compléter et envoyer volontairement une vraie demande.'}
 ];
 let active=false,index=0,target=null;
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 function summary(){recap.replaceChildren();for(const [label,id] of [['Univers','univers'],['Projet','description'],['Nom','client-name'],['Courriel','client-email'],['Téléphone','client-phone'],['Secteur','secteur']]){const p=document.createElement('p'),strong=document.createElement('strong');strong.textContent=label+' : ';p.append(strong,document.createTextNode(document.getElementById(id).value.trim()||'Non renseigné dans cet essai'));recap.append(p);}}
 function render(scroll=true){if(target)target.classList.remove('rb-guide-target');const step=steps[index];target=document.querySelector(step.target);target?.classList.add('rb-guide-target');title.textContent=step.title;message.textContent=step.text;progress.textContent='Étape '+(index+1)+' sur '+steps.length;prev.disabled=index===0;next.textContent=index===steps.length-1?'Terminer l’essai':'Suivant';recap.hidden=index!==steps.length-1;if(!recap.hidden)summary();if(scroll)target?.scrollIntoView({behavior:reduced()?'auto':'smooth',block:'start'});title.focus({preventScroll:true});}
 function close(finished=false){if(!active)return;active=false;delete document.documentElement.dataset.rbDemo;document.body.classList.remove('rb-guide-active');target?.classList.remove('rb-guide-target');stage.append(avatar);guide.hidden=true;submit.disabled=false;submit.textContent=originalLabel;end.hidden=false;end.textContent=finished?'Essai terminé. Aucune demande transmise. Les champs restent à votre disposition pour préparer une vraie demande.':'Essai fermé. Aucune demande transmise par le guide.';start.focus({preventScroll:true});}
 start.addEventListener('click',()=>{if(active)return;if(submit.disabled)return;active=true;index=0;end.hidden=true;document.documentElement.dataset.rbDemo='true';document.body.classList.add('rb-guide-active');slot.append(avatar);guide.hidden=false;submit.disabled=true;submit.textContent='Envoi suspendu pendant l’essai';render();});
 prev.addEventListener('click',()=>{if(index>0){index--;render();}});
 next.addEventListener('click',()=>{if(index===steps.length-1)close(true);else{index++;render();}});
 document.getElementById('rb-guide-close').addEventListener('click',()=>close());
 document.addEventListener('keydown',e=>{if(active&&e.key==='Escape')close();});
 document.querySelectorAll('[data-universe]').forEach(link=>link.addEventListener('click',e=>{if(active&&index===0){e.preventDefault();index=1;render();}}));
 form.addEventListener('submit',e=>{if(active){e.preventDefault();e.stopImmediatePropagation();index=steps.length-1;render();}},true);
})();
