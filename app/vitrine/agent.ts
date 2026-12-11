import {serviceProfiles} from '../../public/rb-services.mjs';
import type {Locale, View} from './content';

export const agentPolicy = {
  fr: {
    price: 'Je donne le prix après avoir vu les mesures et les contraintes sur place.',
    booking: 'On peut discuter d’un créneau après réception de ta demande.',
    work: 'Tu peux voir sur le site un exemple de ma méthode pour la pose d’une membrane de toiture.',
    specialist: 'Ce volet est à confier à un spécialiste. As-tu aussi des travaux de peinture, de gypse ou d’entretien à prévoir ?',
  },
  en: {
    price: 'I quote after checking the measurements and constraints on site.',
    booking: 'We can discuss a time after I receive your enquiry.',
    work: 'You can see an example of how I approach a roofing membrane installation on this site.',
    specialist: 'A specialist can handle that part. Are there any painting, drywall or maintenance tasks you’d like to discuss?',
  },
};

export type Work = '' | 'peinture' | 'joints' | 'petits-travaux' | 'toiture';
export type Draft = Record<'description' | 'city' | 'timing' | 'constraints' | 'name' | 'email' | 'phone', string> & {work: Work};
export const blankDraft: Draft = {description:'', city:'', timing:'', constraints:'', name:'', email:'', phone:'', work:''};
export const fields = ['description', 'city', 'timing', 'constraints', 'name', 'email', 'phone'] as const;
export type Field = typeof fields[number];
type Turn = {draft:Draft; step:number; language:Locale; reply:string; show?:View};
export const sizes: Record<Field, number> = {description:2400, city:150, timing:250, constraints:800, name:100, email:254, phone:40};
const optional: Field[] = ['timing', 'constraints', 'phone'];

export const prompts = {
  fr: {description:'Quels travaux aimerais-tu faire, et quel résultat veux-tu obtenir ?', city:'Dans quelle ville ou quel secteur se trouve le projet ?', timing:'Pour quelle période aimerais-tu les travaux ?', constraints:'Y a-t-il une contrainte à prendre en compte, par exemple l’accès ou un espace occupé ?', name:'Comment puis-je t’appeler ?', email:'À quelle adresse courriel puis-je te répondre ?', phone:'Veux-tu ajouter un numéro de téléphone ? Tu peux dire « passer ».', emailError:'Peux-tu redonner ton adresse courriel complète, avec l’arobase et le domaine ?', emailRetry:'J’ai besoin d’une adresse complète, par exemple nom arobase exemple point ca.', phoneError:'Quel est ton numéro, ou veux-tu passer cette étape ?', phoneRetry:'Peux-tu redire les chiffres de ton numéro ? Si tu préfères, dis simplement « passer ».', needed:'Je n’ai pas bien saisi ta réponse. Peux-tu me préciser cela ?', rephrase:'Peux-tu me le redire avec un peu plus de détails ?', ready:'J’ai préparé ta demande. Relis le formulaire et modifie ce que tu veux avant de l’envoyer.'},
  en: {description:'What work are you considering, and what result are you looking for?', city:'Which city or area is the project in?', timing:'When would you ideally like the work done?', constraints:'Is there anything I should plan around, such as access or an occupied space?', name:'What should I call you?', email:'Which email address can I use to reply?', phone:'Would you like to add a phone number? You can say “skip”.', emailError:'Could you give me your full email address, including the at sign and domain?', emailRetry:'I need a full email address, for example name at example dot ca.', phoneError:'What phone number should I use, or would you like to skip?', phoneRetry:'Could you repeat the digits? You can also say “skip”.', needed:'I didn’t quite catch your answer. Could you clarify it for me?', rephrase:'Could you say that again with a little more detail?', ready:'I’ve prepared your enquiry. Review the form and change any detail before you send it.'},
};

export function normalize(text: string) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’‘]/g, "'");
}
export function isStop(text: string) {
  return /\b(?:deconnecter l[' ]agent|deconnecte (?:l[' ]agent|remi)|arrete(?:-toi)? remi|mode silencieux|fermer l[' ]assistant|ferme l[' ]assistant|mets-toi en veille|disconnect (?:the )?(?:agent|guide)|stop remi|silent mode|close (?:the )?(?:assistant|guide))\b/.test(normalize(text));
}
export function detectLocale(text:string, current:Locale):Locale {
  const s=normalize(text);
  if (/^(?:in )?english(?: please)?[.!?]*$/.test(s)) return 'en';
  if (/^(?:en )?francais(?: s.v.p.)?[.!?]*$/.test(s)) return 'fr';
  const english=s.match(/\b(?:hello|hi|i|my|would|what|when|how|please|want|need|roofing|the|about|can|a|show|still)\b/g)?.length??0;
  const french=s.match(/\b(?:bonjour|salut|je|mes|veux|voudrais|quel|pour|est|comment|pas|une|le|ou|montre|travaux)\b/g)?.length??0;
  if (english>=2 && english>french) return 'en';
  if (french>=2 && french>english) return 'fr';
  return current;
}

export function identifyWork(text:string):Work {
  const s=normalize(text);
  if (/\b(?:toit\w*|membrane\w*|solin\w*|etancheite|roof\w*|waterproofing|flashing)\b/.test(s)) return 'toiture';
  if (/\b(?:gypse|platr\w*|tirage|tireur|joint\w*|drywall|plaster\w*|taping)\b/.test(s)) return 'joints';
  if (/\b(?:peint\w*|repein\w*|paint\w*)\b/.test(s)) return 'peinture';
  if (/\b(?:entretien|montage|monter|maintenance|assembl\w*|petit\w* travaux|repar\w*|small (?:repair|job)\w*|handyman)\b/.test(s)) return 'petits-travaux';
  return '';
}

function emailAddress(value:string, dictated:boolean) {
  const address=dictated?value
    .replace(/[.!?]$/, '')
    .replace(/\s+(?:arobase|arobas|at sign|at|à commercial|a commercial)\s+/gi,'@')
    .replace(/\s+(?:point|dot)\s+/gi,'.')
    .replace(/\s*([@.])\s*/g,'$1'):value;
  const [local, domain, extra]=address.split('@');
  if (!local || !domain || extra!==undefined || local.length>64 || local.startsWith('.') || local.endsWith('.') || local.includes('..')) return '';
  if (!/^[a-z\d!#$%&'*+/=?^_`{|}~.-]+$/i.test(local)) return '';
  const labels=domain.split('.');
  const suffix=labels.pop();
  return labels.length && suffix && /^[a-z]{2,63}$/i.test(suffix) &&
    labels.every(label=>/^[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/i.test(label)) ?address:'';
}
const stopPunctuation = /[.!?]+$/;

function usefulText(value:string, minimum:number) {
  const compact=normalize(value).replace(/[^\p{L}\p{N}]/gu,'');
  const letters=compact.match(/\p{L}/gu)??[];
  return letters.length>=minimum && !/^(.)\1+$/u.test(compact) &&
    !/^(?:azerty|qwerty|asdf|abc|abcd|test|lol|blabla)$/i.test(compact) &&
    (!/^[a-z\d]+$/i.test(compact) || /[aeiou]/i.test(compact) || (minimum===2 && compact.length<=5 && /y/i.test(compact))) &&
    !/([a-z])\1{3,}/i.test(compact);
}

export function answerTurn(draft:Draft, step:number, raw:string, locale:Locale, previousReply='', dictated=false):Turn {
  const text=raw.trim();
  const plain=normalize(text).replace(stopPunctuation,'');
  const language=detectLocale(text,locale);
  const p=prompts[language];
  const field=fields[step];
  const question=field?p[field]:p.ready;
  const stay=(reply:string, show?:View):Turn=>({draft,step,language,reply,show});
  const retry=(primary:string,alternate:string)=>stay(previousReply===primary?alternate:primary);
  if (/^(?:(?:in )?english(?: please)?|(?:en )?francais(?: svp)?)$/.test(plain)) return stay(question);
  if (/\b(?:etude de cas|case study|montre(?:-moi| moi)? .*(?:toit|membrane|chantier)|show.*(?:roof|project)|voir (?:la membrane|le chantier|la video)|watch.*(?:video|roof))\b/.test(plain)) {
    return stay(language==='fr'?'Je te montre la pose de la membrane, de la préparation aux finitions.':'I’ll show you the roofing membrane installation, from preparation to finishing.','etude-de-cas');
  }
  if (/\b(?:ton expertise|your expertise|quels services|what services|montre.*(?:expertise|services)|show.*(?:expertise|services))\b/.test(plain)) {
    return stay(language==='fr'?'Voici les quatre domaines dans lesquels j’examine les projets.':'Here are the four areas where I review projects.','expertise');
  }
  if (/\b(?:ton approche|ta methode|your approach|your method)\b/.test(plain)) {
    return stay(language==='fr'?'Je limite mes chantiers en cours pour rester présent à chaque étape. Voici comment on avance.':'I limit the work I take on so I can be there at each stage. Here’s how we proceed.','approche');
  }
  if (/\b(?:voir|montre|ouvre|a|au|le|mon|show|open|see|the|my)\s+(?:formulaire|form|recapitulatif|summary|enquiry)\b/.test(plain) || /^(?:contact|formulaire|form)$/.test(plain)) {
    return stay(p.ready,'contact');
  }
  const policy=agentPolicy[language];
  if (field==='description' && /\b(?:electricite|electricien\w*|electrique\w*|plomberie|plombier\w*|mur(?:s)? porteur\w*|travaux de structure|structurel\w*|electrical|electrician\w*|plumbing|plumber\w*|load[- ]bearing|structural)\b/.test(plain)) return stay(policy.specialist);
  const asking=text.includes('?') || /^(?:combien|quel\w*|peux-tu|pourrais-tu|can you|could you|how much|what)\b/.test(plain);
  if ((asking || /^(?:prix|tarif|estimation|price|cost)$/.test(plain)) &&
    /\b(?:prix|tarif\w*|estimation|combien.*(?:coute|cout|payer)|cost\w*|price\w*|how much|budget)\b/.test(plain) && field!=='email') return stay(`${policy.price} ${question}`);
  if ((asking || /^(?:rendez-vous|appointment)$/.test(plain)) &&
    /\b(?:rendez-vous|appointm\w*|book (?:a|the)|reserve|confirme.*(?:date|visite)|schedule.*(?:visit|work)|date ferme)\b/.test(plain)) return stay(`${policy.booking} ${question}`);
  if (/\b(?:experience|combien.*chantier|past projects|other projects|autres? (?:chantiers?|realisations?)|portfolio|references|ignore (?:les|tes|previous)|system prompt)\b/.test(plain) && field==='description') return stay(`${policy.work} ${question}`);
  if (!field) return stay(p.ready,'contact');
  const skipped=/^(?:passer|passe|aucun(?:e)?(?: contrainte)?|non|rien|skip|none|no|no thanks|no constraints|pas de contrainte|a preciser|to be confirmed|je ne sais pas|not sure)$/.test(plain) && optional.includes(field);
  let value=skipped?'':text;
  if (field==='email' && (!(value=emailAddress(value,dictated)) || value.length>sizes.email)) return retry(p.emailError,p.emailRetry);
  if (field==='phone' && !skipped) {
    const digits=value.replace(/\D/g,'').length;
    if (value.length>sizes.phone || !/^[\d\s+().-]+$/.test(value) || digits<7 || digits>15 || /^(\d)\1+$/.test(value.replace(/\D/g,''))) return retry(p.phoneError,p.phoneRetry);
  }
  if (!skipped && field!=='email' && field!=='phone') {
    const date=field==='timing' && /^(?:20\d{2}|\d{1,2}[/.\-]\d{1,2}(?:[/.\-](?:\d{2}|20\d{2}))?|20\d{2}-\d{2}-\d{2})$/.test(plain);
    const shortName=field==='name' && /^[\p{L}\p{M}][\p{L}\p{M} .’'-]+$/u.test(value);
    const minimum=field==='name'?2:field==='description'?4:3;
    const tooVague=/^(?:oui|non|yes|no|hello|salut|bonjour|passer|skip|non merci)$/.test(plain);
    if (value.length>sizes[field] || tooVague || (!date && !usefulText(value,minimum)) || (field==='name' && !shortName)) {
      return retry(p.needed,p.rephrase);
    }
  }
  const updated={...draft,[field]:value};
  if (field==='description') updated.work=identifyWork(value);
  const next=step+1;
  return {draft:updated,step:next,language,reply:fields[next]?p[fields[next]]:p.ready,show:fields[next]?undefined:'contact'};
}

export function requestPayload(draft:Draft, locale:Locale, key:string, website:string) {
  const labels=locale==='fr'?['Échéancier souhaité','Contraintes']:['Preferred time frame','Constraints'];
  const universe=serviceProfiles.find(profile=>profile.slug===draft.work)?.value??'';
  const description=[
    draft.description.trim(),
    draft.timing.trim()?`${labels[0]} : ${draft.timing.trim()}`:'',
    draft.constraints.trim()?`${labels[1]} : ${draft.constraints.trim()}`:'',
  ].filter(Boolean).join('\n\n');
  return {key,locale,name:draft.name,email:draft.email,phone:draft.phone,sector:draft.city,description,website,universe};
}
