import {agentPolicy, prompts} from './agent';
import {content, type Locale, type View} from './content';

const pageLines = {
  fr: {
    approche: 'De la première visite à la livraison, je reste ton contact. On prend le temps de préciser les travaux et de suivre l’avancement ensemble.',
    'etude-de-cas': 'Je te montre comment j’aborde la pose d’une membrane de toiture. Tu peux parcourir le diagnostic, la préparation du support, puis la pose et les finitions.',
    expertise: 'Je peux examiner avec toi des travaux de toiture, de peinture, de joints de gypse ou de petites réparations. Dis-moi ce que tu veux faire, et on verra ensemble par où commencer.',
    contact: 'Pour me joindre, décris les travaux et indique ton courriel. Tu peux aussi préciser ta ville et la période souhaitée. Quand tout est prêt, envoie-moi ta demande.',
  },
  en: {
    approche: 'From our first conversation to handover, I’m your point of contact. We’ll take the time to go over the work and keep track of progress together.',
    'etude-de-cas': 'Here’s how I approach a roofing membrane installation, from assessing and preparing the surface to installation and finishing.',
    expertise: 'I can talk through roofing, painting, drywall finishing or small repairs with you. Tell me what you have in mind, and we’ll see where to start.',
    contact: 'To reach me, describe the work and include your email address. You can also share your city and preferred time frame. When you’re ready, send me your enquiry.',
  },
};

export function recordedLines(locale:Locale) {
  return {
    ...pageLines[locale],
    agent:content[locale].greeting,
    stop:content[locale].stop,
    ...prompts[locale],
    ...agentPolicy[locale],
  };
}

export function pageLine(locale:Locale,view:View) {
  if(view==='accueil') return '';
  if(view==='agent') return content[locale].greeting;
  return pageLines[locale][view];
}

export function replyClips(locale:Locale,reply:string):string[] {
  const entries=Object.entries(recordedLines(locale));
  const exact=entries.find(([,text])=>text===reply);
  if(exact) return [exact[0]];
  const separator=entries.find(([,text])=>reply.startsWith(text+' '));
  if(!separator) return [];
  const follow=entries.find(([,text])=>text===reply.slice(separator[1].length+1));
  return follow?[separator[0],follow[0]]:[separator[0]];
}
