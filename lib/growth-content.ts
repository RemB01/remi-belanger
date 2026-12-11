import {z} from 'zod';
import {serviceProfiles,slogan} from '../public/rb-services.mjs';
import {torontoInstant} from '../app/exports.mjs';

export const toronto='America/Toronto';
const parts=new Intl.DateTimeFormat('en-CA',{timeZone:toronto,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export function localClock(value:Date|string=new Date()){
 const p=Object.fromEntries(parts.formatToParts(new Date(value)).map(part=>[part.type,part.value]));
 return {date:p.year+'-'+p.month+'-'+p.day,time:p.hour+':'+p.minute};
}
export function shiftDay(date:string,days:number){
 const value=new Date(date+'T12:00:00Z');
 value.setUTCDate(value.getUTCDate()+days);
 return value.toISOString().slice(0,10);
}
export function scheduledInstant(date:string,time:string){
 try{return new Date(torontoInstant(date,time)).toISOString();}
 catch{throw new Error('Choisissez une date et une heure valides à Montréal, hors des heures ambiguës du changement d’heure.');}
}

export const posts=[
 {id:'presentation',title:'Présentation de Rémi',caption:'Je suis Rémi Bélanger. '+slogan.fr+' À Montréal et dans les environs, je peux t’aider avec la toiture, la peinture, les joints de gypse et les petits travaux. Parle-moi de ce qui demande de l’attention chez toi.'},
 {id:'before-after',title:'Avant et après',caption:'Un avant/après permet de voir ce qui change et de comprendre les choix de finition. Je prends les photos du même angle pour bien montrer la différence.',photo:'Prends une photo avant et une après sous le même angle, à la lumière du jour. Évite les visages, plaques et numéros de porte.',alternative:'Comment préparer un avant/après? Je garde le même point de vue, la même lumière et je vérifie que rien de personnel n’apparaît.'},
 {id:'protection',title:'Protection du chantier',caption:'Avant de peindre ou de reprendre des joints, je protège le sol et ce qui reste dans la pièce. Ça me permet de préparer les murs et de soigner les finitions.',photo:'Prends une vue large des protections au sol et des zones de passage, avant de commencer les travaux.'},
 {id:'faq',title:'Une visite avant la soumission?',caption:'Des mesures, des photos et une visite lorsque nécessaire me permettent de préciser la portée des travaux et de préparer une soumission adaptée.'},
 {id:'technique',title:'Le geste technique',caption:'Reprendre un raccord de membrane ou un joint de gypse commence par vérifier le support. Je choisis ensuite la préparation qui convient à son état.',photo:'Photographie en gros plan un raccord, un support préparé ou une protection technique, même avant la finition.'},
 {id:'bilan',title:'Bilan des travaux',caption:'La dernière vérification compte. Je reprends les points convenus, je note les éléments à surveiller et je fais le tour avec le client.'},
] as const;
export const englishPosts:Record<string,{title:string;caption:string;alternative?:string}>={
 presentation:{title:'Meet Rémi',caption:`I’m Rémi Bélanger. ${slogan.en} I help with roofing and waterproofing, painting, drywall and small jobs in Montréal and the surrounding areas.`},
 'before-after':{title:'Before and after',caption:'A before-and-after comparison shows what changed and helps explain the finishing choices. I take both photos from the same angle so the difference is clear.',alternative:'For a clear before-and-after comparison, I use the same angle and lighting and make sure personal details stay out of the picture.'},
 protection:{title:'Protecting the work area',caption:'Before painting or taping joints, I protect the floor and anything that stays in the room. Then I can focus on preparing the walls and finishing the work carefully.'},
 faq:{title:'Will I need a visit for a quote?',caption:'Photos, measurements and a visit when needed help me understand the work and prepare a quote that fits.'},
 technique:{title:'Preparing the surface',caption:'Repairing a membrane junction or a drywall joint starts with checking the surface. What I do next depends on its condition.'},
 bilan:{title:'Checking the finished work',caption:'I go over the work we agreed on, note anything worth keeping an eye on and walk through the result with you.'},
 completed:{title:'Work completed',caption:'I’ve finished a job in the Montréal area. If you’re looking for help with painting, drywall joints, roof maintenance or a small repair, tell me what needs attention.'},
};
export function sixWeekCalendar(now=new Date()){
 const day=localClock(now).date;
 const weekday=new Date(day+'T12:00Z').getUTCDay();
 const lead=((2-weekday+7)%7)||7;
 return posts.map((post,i)=>({...post,scheduledAt:scheduledInstant(shiftDay(day,lead+7*i),'18:30')}));
}
export const pools=[
 {id:'courtiers',label:'Courtiers immobiliers',en:'Real estate brokers',angle:'de la peinture, du tirage de joints ou de petits travaux pour préparer une propriété avant la mise en marché ou après l’achat',source:'https://www.oaciq.com/fr/trouver-un-courtier/'},
 {id:'immeubles',label:'Gestionnaires et syndicats de copropriété',en:'Property managers and condo syndicates',angle:'des interventions d’entretien planifiées et des réparations ciblées pour vos immeubles',source:'https://www.rgcq.org/'},
 {id:'fournisseurs',label:'Quincailleries et fournisseurs',en:'Hardware stores and suppliers',angle:'une collaboration pour recommander une ressource locale aux clients du comptoir',source:'https://www.bmr.ca/fr/trouver-un-magasin'},
 {id:'voisinage',label:'Voisinage de chantier',en:'Job-site neighbourhood',angle:'des petits travaux dans le secteur',source:''},
] as const;
export type Pool=typeof pools[number]['id'];
export const pipeline=[
 ['Demande reçue','Enquiry received'],['Qualification','Qualification'],['Visite','Site visit'],
 ['Soumission envoyée','Quote sent'],['Accord client','Client approval'],
 ['Chantier réalisé','Job completed'],['Facturation','Invoicing'],
] as const;
export const roadmap=[
 {period:'J1–J7',title:'Poser les bases et choisir le territoire',en:'Set up the business and territory',tasks:[
  ['territoire','Choisir les quartiers et services prioritaires','Choose priority services and neighbourhoods'],
  ['google','Compléter la fiche Google et enregistrer le lien d’avis','Complete the Google profile and save the review link'],
  ['modeles','Valider les modèles de réponse et le premier calendrier','Review reply templates and the first publishing calendar'],
 ]},
 {period:'J8–J30',title:'Créer des partenariats et répondre rapidement',en:'Build partnerships and respond quickly',tasks:[
  ['partenaires','Repérer les premiers partenaires et consigner les démarches','Identify first partners and log outreach'],
  ['reponse','Faire le point quotidien d’une demande et de ses prochaines étapes','Review enquiries and next steps daily'],
  ['lot','Regrouper les visites par secteur','Group appointments by area'],
 ]},
 {period:'J31–J60',title:'Améliorer les devis et obtenir des avis',en:'Improve quotes and request reviews',tasks:[
  ['devis','Comparer les heures prévues et les heures réelles','Compare planned and actual hours'],
  ['avis','Préparer la demande d’avis à chaque fin de chantier','Prepare a review request when each job ends'],
  ['photos','Documenter les avant/après avec l’autorisation du client','Document before-and-after photos with client permission'],
 ]},
 {period:'J61–J90',title:'Mesurer la rentabilité',en:'Review profitability',tasks:[
  ['marge','Analyser la marge de chaque chantier terminé','Review the margin on each completed job'],
  ['canaux','Comparer les demandes utiles par canal','Compare qualified enquiries by channel'],
  ['suite','Choisir les trois actions à poursuivre le prochain trimestre','Choose three priorities for the next quarter'],
 ]},
] as const;
export const reviewURL=z.string().url().max(600).refine(value=>{
 if(!URL.canParse(value))return false;
 const url=new URL(value);
 return url.protocol==='https:'&&!url.username&&!url.password&&['g.page','maps.app.goo.gl','maps.google.com','www.google.com','search.google.com'].includes(url.hostname);
});
export const nextRelance=(p:{first_day:string|null;third_day:string|null;seventh_day:string|null;closed:number})=>{
 if(p.closed||p.seventh_day)return null;
 if(!p.first_day)return {step:0 as const,date:null};
 if(!p.third_day)return {step:3 as const,date:shiftDay(p.first_day,3)};
 return {step:7 as const,date:shiftDay(p.first_day,7)};
};
export function prospectDraft(pool:Pool,name:string,step:0|3|7){
 const angle=pools.find(item=>item.id===pool)!.angle;
 const intro=step===0?`Je suis Rémi Bélanger, homme à tout faire à Montréal et dans les environs. Je vous propose une courte discussion sur ${angle}.`
  :step===3?`Je reviens vers vous au sujet de notre premier échange possible sur ${angle}.`
  :'Je me permets un dernier suivi. Si le moment n’est pas propice, je laisse la porte ouverte pour une prochaine occasion.';
 const close='Si vous préférez ne plus être contacté, dites-le-moi et je retirerai votre contact de ma liste.';
 return {subject:(step?'Suivi · ':'')+'Travaux et entretien dans le Grand Montréal',
  body:`Bonjour ${name},\n\n${intro}\n\n${close}\n\nRémi Bélanger\ninfo.remibelanger@gmail.com`,
  sms:`Bonjour ${name}, ici Rémi Bélanger. ${intro} ${close}`};
}
export const services=serviceProfiles.map(profile=>profile.value);
export function campaignDraft(service:string,area:string,date=localClock().date,locale:'fr'|'en'='fr'){
 const week=shiftDay(date,-((new Date(date+'T12:00Z').getUTCDay()+6)%7));
 const slot=Math.floor(Date.parse(week+'T12:00Z')/604800000)%3;
 const profile=serviceProfiles.find(item=>item.value===service);
 const label=locale==='en'?profile?.label||service:service;
 const intro=locale==='en'?['Let’s talk about the work','What needs attention?','Planning a small job?'][slot]:['Parlons des travaux','Qu’est-ce qui demande de l’attention?','Besoin d’un coup de main?'][slot];
 const body=locale==='en'
  ?`I’m Rémi Bélanger, a handyman serving ${area} and the surrounding areas. ${profile?.en||''} Tell me about your neighbourhood, the work you have in mind and your preferred time frame.\n\n${slogan.en}\ninfo.remibelanger@gmail.com`
  :`Je suis Rémi Bélanger, homme à tout faire à ${area} et dans les environs. ${profile?.fr||''} Écris-moi avec ton quartier, le travail à faire et la période qui t’arrange.\n\n${slogan.fr}\ninfo.remibelanger@gmail.com`;
 return {week,title:`${label} · ${area} · ${intro}`,body};
}
export function neighbourhoodDraft(area:string,locale:'fr'|'en'='fr'){
 return locale==='en'
  ?`I’m working in your area (${area}). Need help with painting, drywall taping, roof maintenance or a small repair? Tell me what needs attention and we can discuss my availability nearby. Rémi Bélanger · info.remibelanger@gmail.com.`
  :`Je travaille dans votre secteur (${area}). Besoin de peinture, de tirage de joints, d’entretien de toiture ou d’une petite réparation? Dites-moi ce dont vous avez besoin et on verra si je peux passer. Rémi Bélanger · info.remibelanger@gmail.com.`;
}
export function reviewSMS(name:string,link:string,locale:'fr'|'en'='fr'){
 const first=name.trim().split(/\s+/)[0];
 return locale==='en'?`Hello ${first}, thank you for trusting Rémi Bélanger with your project. If you’d like to share your experience, you can leave a Google review here: ${link}. Thank you!`:`Bonjour ${first}, merci d’avoir confié ton projet à Rémi Bélanger. Si tu veux partager ton expérience, voici le lien pour laisser un avis Google : ${link}. Merci!`;
}
export function referralSMS(name:string,code:string,locale:'fr'|'en'='fr'){
 const first=name.trim().split(/\s+/)[0];
 return locale==='en'?`Hello ${first}, refer Rémi Bélanger to someone you know: share code ${code} for $50 off your next small maintenance job after the referral becomes a completed job. Thank you!`:`Bonjour ${first}, recommande Rémi à un proche avec le code ${code}. Une fois le chantier recommandé réalisé, tu reçois 50 $ de rabais sur tes prochains petits travaux d’entretien. Merci!`;
}
