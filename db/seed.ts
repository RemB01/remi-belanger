import nextEnv from '@next/env';
import {and,eq} from 'drizzle-orm';
import {enquiryMailbox,serviceProfiles} from '../public/rb-services.mjs';
nextEnv.loadEnvConfig(process.cwd());
const {getDb,getClient}=await import('./index');
const s=await import('./schema');
const db=getDb(),now=new Date().toISOString(),date=now.slice(0,10),base={created_at:now,updated_at:now};
// Stable IDs + ON CONFLICT DO NOTHING: safe to run again, never overwrite Rémi's edits.
await db.insert(s.clients).values([
 {id:'demo-client-residentiel',...base,name:'EXEMPLE · Client résidentiel',email:'client-residentiel@example.invalid',notes:'Dossier de démonstration à remplacer par votre client. Aucun SMS ou courriel envoyé.'},
 {id:'demo-client-commercial',...base,name:'EXEMPLE · Client anglophone',email:'client-commercial@example.invalid',locale:'en',notes:'Demonstration only. Replace with a real client.'},
]).onConflictDoNothing();
await db.insert(s.jobs).values([
 {id:'demo-salle-bain',...base,client_id:'demo-client-residentiel',title:'EXEMPLE · Réparation de gypse et joints',status:'En cours',progress:25,notes:'Exemple : valider les mesures, les contraintes et les prix. Ajouter la vraie adresse.'},
 {id:'demo-terrasse',...base,client_id:'demo-client-residentiel',title:'EXEMPLE · Peinture intérieure',status:'Planifié',notes:'Modèle de chantier à adapter.'},
 {id:'demo-commercial',...base,client_id:'demo-client-commercial',title:'EXEMPLE · Étanchéité de toiture',status:'Planifié',notes:'Example job. Confirm actual scope before estimating.'},
 {id:'demo-petits-travaux',...base,client_id:'demo-client-residentiel',title:'EXEMPLE · Montage d’une étagère et réparation de porte',status:'Planifié',notes:'Modèle à adapter au besoin du client.'},
]).onConflictDoNothing();
for(const [id,oldTitle,newTitle] of [
 ['demo-salle-bain','EXEMPLE · Rénovation de salle de bain','EXEMPLE · Réparation de gypse et joints'],
 ['demo-terrasse','EXEMPLE · Réfection de terrasse','EXEMPLE · Peinture intérieure'],
 ['demo-commercial','EXEMPLE · Rafraîchissement commercial','EXEMPLE · Étanchéité de toiture'],
]){
 await db.update(s.jobs).set({title:newTitle,updated_at:now})
  .where(and(eq(s.jobs.id,id),eq(s.jobs.title,oldTitle),eq(s.jobs.revision,0)));
}
await db.insert(s.tasks).values([
 {id:'demo-task-mesures',...base,job_id:'demo-salle-bain',title:'Relever les mesures et confirmer la portée',due_date:date},
 {id:'demo-task-photos',...base,job_id:'demo-salle-bain',title:'Ajouter les photos avant avec accord du client'},
 {id:'demo-task-stock',...base,job_id:'demo-terrasse',title:'Vérifier les surfaces, la protection et la peinture'},
]).onConflictDoNothing();
await db.insert(s.suppliers).values([
 {id:'supplier-rona',...base,name:'RONA · Succursale à choisir',notes:'Répertoire initial : renseigner le contact local, les conditions et les prix. https://www.rona.ca'},
 {id:'supplier-home-depot',...base,name:'Home Depot · Succursale à choisir',notes:'Confirmer le fournisseur local et les conditions. https://www.homedepot.ca'},
 {id:'supplier-local',...base,name:'Fournisseur spécialisé local · À compléter',notes:'Plomberie, électricité, matériaux ou location selon les besoins.'},
]).onConflictDoNothing();
const materialNames=[['Gypse 1/2 po','panneau'],['Montant de bois 2 × 4','pièce'],['Contreplaqué 3/4 po','panneau'],['Vis à bois','boîte'],['Composé à joints','seau'],['Ruban à joints','rouleau'],['Apprêt intérieur','gallon'],['Peinture intérieure','gallon'],['Membrane d’étanchéité','rouleau'],['Bâche de protection','pièce'],['Ruban de peintre','rouleau'],['Scellant silicone','cartouche'],['Papier à poncer','paquet'],['Sacs de protection / débris','boîte']];
await db.insert(s.materials).values(materialNames.map(([name,unit],i)=>({id:'material-'+i,...base,name,unit,stock:0,minimum:2,unit_cents:0,supplier_id:i===8?'supplier-local':'supplier-rona'}))).onConflictDoNothing();
await db.insert(s.employees).values({id:'employee-remi',...base,name:'Rémi Bélanger',role:'Responsable de chantier',phone:process.env.REMI_PHONE||'',hourly_cents:0}).onConflictDoNothing();
await db.insert(s.jobEvents).values({id:'demo-event-created',job_id:'demo-salle-bain',created_at:now,action:'Dossier EXEMPLE initialisé. Aucune opération réelle.'}).onConflictDoNothing();
const quoteTemplates=(['fr','en'] as const).flatMap(locale=>serviceProfiles.map(profile=>{
 const english=locale==='en';
 const title=english?profile.label:profile.value;
 const scope=english?profile.en:profile.fr;
 const details=english
  ?`Client: [name]\nScope to confirm: ${scope}\nIncluded and excluded: [specify after review]\nPrice and tax: [enter confirmed amounts]\nTiming and terms: [to be agreed]`
  :`Client : [nom]\nPortée à confirmer : ${scope}\nInclusions et exclusions : [préciser après vérification]\nPrix et taxes : [saisir les montants confirmés]\nÉchéancier et modalités : [à convenir]`;
 return {
  id:`template-${profile.slug}-${locale}`,createdAt:now,updatedAt:now,kind:'Soumission',locale,
  recipient:'',subject:(english?'TEMPLATE · ':'MODÈLE · ')+title,
  body:`Rémi Bélanger — ${enquiryMailbox}\n\n${details}`,projectType:'Résidentiel',
  notes:english?'Example to adapt.':'Modèle à adapter.',
 };
}));
await db.insert(s.communications).values(quoteTemplates).onConflictDoNothing();
for(const [id,subject] of [
 ['template-bath-fr','MODÈLE · Rénovation de salle de bain'],
 ['template-deck-fr','MODÈLE · Réfection de terrasse'],
 ['template-commercial-en','TEMPLATE · Commercial refresh'],
]){
 // Archive earlier untouched starter templates while leaving edited dossiers in place.
 await db.update(s.communications).set({status:'Archivé',updatedAt:now})
  .where(and(eq(s.communications.id,id),eq(s.communications.subject,subject),eq(s.communications.status,'Brouillon'),eq(s.communications.revision,0)));
}
const {pools}=await import('../lib/growth-content');
await db.insert(s.growthProspects).values([
 {id:'directory-courtiers',...base,pool:'courtiers',name:'OACIQ · Repérer un courtier local',sector:'Grand Montréal',source:pools[0].source},
 {id:'directory-immeubles',...base,pool:'immeubles',name:'RGCQ · Repérer une copropriété',sector:'Grand Montréal',source:pools[1].source},
 {id:'directory-fournisseurs',...base,pool:'fournisseurs',name:'BMR · Repérer un comptoir local',sector:'Grand Montréal',source:pools[2].source},
 {id:'directory-voisinage',...base,pool:'voisinage',name:'Un contact à ajouter près du chantier',sector:'Grand Montréal',source:'Cartes de voisinage générées pour les chantiers en cours.'},
]).onConflictDoNothing();
await (await import('../lib/growth-store')).startGrowth(new Date(now));
console.log('Initialisation terminée : exemples clairement identifiés, matériaux, fournisseurs et modèles FR/EN. Dossiers personnalisés conservés. Aucun appel externe.');
getClient().close();
