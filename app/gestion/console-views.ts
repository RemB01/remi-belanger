export type Destination = 'overview'|'enquiries'|'schedule'|'email'|'quotes'|'review'|'jobs'|'team'|'finance'|'factures'|'assistants'|'social'|'outreach'|'campaigns'|'tracker'|'presentation';
export const pages = {
  overview:'Vue d’ensemble', enquiries:'Réception', schedule:'Agenda', email:'Courriels', quotes:'Soumissions',
  review:'À valider', jobs:'Chantiers', team:'Équipe', finance:'Finances', factures:'Finances',
  assistants:'Assistants', social:'Réseaux Sociaux', outreach:'Prospection & Partenaires',
  campaigns:'Campagnes 0 $', tracker:'Pilotage', presentation:'Présentation',
} as const satisfies Record<Destination,string>;
export type View = typeof pages[Destination];

export function readDestination(value:string|null):Destination {
  return value && Object.hasOwn(pages,value)?value as Destination:'overview';
}
