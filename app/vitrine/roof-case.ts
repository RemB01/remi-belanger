import type {Locale} from './content';

export const roofStages = [
  {
    clip:'toiture-support',
    fr:{label:'Diagnostic', title:'Observer et protéger', text:'Je vérifie d’abord le support, les accès et les endroits où l’eau pourrait s’accumuler. Je repère les zones à protéger avant de commencer les travaux.'},
    en:{label:'Assessment', title:'Inspect and protect', text:'I start by checking the roof surface, access and places where water could collect. I identify what needs to be protected before work begins.'},
  },
  {
    clip:'toiture-details',
    fr:{label:'Préparation', title:'Préparer les points sensibles', text:'Je prépare une surface propre et stable. Je porte une attention particulière aux évacuations, aux relevés et aux raccords, parce que c’est souvent là que l’étanchéité se joue.'},
    en:{label:'Preparation', title:'Prepare vulnerable areas', text:'I prepare a clean, stable surface. I pay close attention to drains, upstands and junctions, because those are often the points that determine how watertight the roof is.'},
  },
  {
    clip:'toiture-membrane',
    fr:{label:'Membrane', title:'Poser la membrane', text:'Je pose la membrane en assurant la continuité entre les lés. Le schéma montre comment les recouvrements rejoignent les relevés, pour éviter de laisser un passage à l’eau.'},
    en:{label:'Membrane', title:'Install the membrane', text:'I install the membrane so the sheets form one continuous layer. The diagram shows how the overlaps meet the upstands, to keep water from finding a way through.'},
  },
  {
    clip:'toiture-controle',
    fr:{label:'Contrôle', title:'Vérifier les finitions', text:'Je termine par une vérification des joints, des pourtours et des évacuations. Je fais ensuite le point avec toi sur les travaux réalisés et les endroits à surveiller au fil des saisons.'},
    en:{label:'Final check', title:'Check the finishing details', text:'I finish by checking the seams, edges and drains. Then I go over the work with you and point out what to watch as the seasons change.'},
  },
] as const;

export const roofHelp = {
  fr:'Tu peux me demander comment je prépare les raccords, comment la membrane se pose ou ce que je vérifie à la fin.',
  en:'You can ask me how I prepare the junctions, how the membrane is installed or what I check at the end.',
};

export const roofCaseCopy = {
  fr:{
    summary:'Un exemple de méthode, du diagnostic aux finitions : découvre comment Rémi aborde l’étanchéité d’une toiture.',
    diagram:'Schéma de principe de l’étanchéité d’une toiture',
    steps:'Étapes de la visite',
    disconnect:'Couper Rémi', reconnect:'Réactiver Rémi',
    ask:'Parler à Rémi', micOff:'Couper le micro', question:'Ta question sur la toiture…',
    unavailable:'La lecture n’a pas démarré. Touche « Réactiver Rémi » pour l’écouter.',
    request:'Demander une évaluation',
  },
  en:{
    summary:'This example walks through how Rémi approaches roof waterproofing, from the initial assessment to the finishing details.',
    diagram:'Illustrated overview of roof waterproofing',
    steps:'Tour steps',
    disconnect:'Mute Rémi', reconnect:'Unmute Rémi',
    ask:'Talk to Rémi', micOff:'Turn off the microphone', question:'Your roofing question…',
    unavailable:'Audio didn’t start. Tap “Unmute Rémi” to listen.',
    request:'Request an assessment',
  },
} satisfies Record<Locale, Record<string,string>>;
