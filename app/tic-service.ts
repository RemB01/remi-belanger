import {serviceProfiles,enquiryMailbox} from '../public/rb-services.mjs';

export const statuses=['Nouvelle','À préciser','À rappeler','En cours','Terminée','Archivée'];
export function validateRequest(raw:any){
 const text=(key:string,max:number)=>typeof raw?.[key]==='string'?raw[key].trim().slice(0,max):'';
 const name=text('name',100),email=text('email',254).toLowerCase(),phone=text('phone',40),description=text('description',5000),sector=text('sector',150),universe=text('universe',40),key=text('key',64);
 if(text('website',100))throw new Error('Demande refusée.');
 if(!name||!description||!email||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||! /^[a-f0-9-]{36}$/i.test(key))throw new Error('Indique ton nom, un courriel valide et ton projet.');
 if(universe&&!serviceProfiles.some(service=>service.value===universe)&&!['Rénovation','Aménagement','Entretien'].includes(universe))throw new Error('Choisis un univers proposé.');
 const locale:'fr'|'en'=raw?.locale==='en'?'en':'fr';
 return {name,email,phone,description,sector,universe,key,locale};
}
export function prepareDraft(data:{name:string,universe:string,sector:string,locale?:'fr'|'en'}){
 if(data.locale==='en'){
  const kind=serviceProfiles.find(service=>service.value===data.universe)?.label.toLowerCase()||({'Rénovation':'renovation','Aménagement':'improvements','Entretien':'maintenance'} as Record<string,string>)[data.universe]||'';
  const missing=[!data.sector?'the project area':'',!data.universe?'the type of work':''].filter(Boolean);
  return 'Hi '+data.name+',\n\nThank you for your enquiry'+(kind?' about '+kind:'')+'. '+(missing.length?'To prepare the next steps, could you clarify '+missing.join(' and ')+'?':'To prepare the next steps, could you tell us about any constraints and your preferred time frame?')+'\n\nThe work, availability and terms will need to be confirmed after we discuss your project.\n\nRémi Bélanger';
 }
 const missing=[!data.sector?'le secteur du projet':'',!data.universe?'la nature des travaux':''].filter(Boolean);
 return 'Bonjour '+data.name+',\n\nMerci pour ta demande'+(data.universe?' concernant '+data.universe.toLowerCase():'')+'. '+(missing.length?'Pour préparer la suite, peux-tu préciser '+missing.join(' et ')+' ?':'Pour préparer la suite, peux-tu préciser tes contraintes et la période souhaitée ?')+'\n\nLes travaux possibles, les disponibilités et les modalités seront à confirmer après échange.\n\nRémi Bélanger';
}
export const acknowledgment='Merci. Ton projet est enregistré pour être examiné. Les modalités et les disponibilités seront confirmées après échange.';

export const acknowledgmentEnglish="Thank you. Your project has been saved for review. Terms and availability will be confirmed after we discuss your project.";

export function prepareIntakeMail(data:ReturnType<typeof validateRequest>,reference:string){
 const english=data.locale==='en';
 const service=serviceProfiles.find(profile=>profile.value===data.universe);
 const fields:[string,string][]=[
  [english?'Reference':'Référence',reference],
  [english?'Name':'Nom',data.name],
  [english?'Email':'Courriel',data.email],
  [english?'Phone':'Téléphone',data.phone],
  [english?'Work':'Type de travaux',(english?service?.label:service?.value)||data.universe],
  [english?'Area':'Secteur',data.sector],
 ];
 return {
  recipient:enquiryMailbox,
  subject:(english?'New website enquiry':'Nouvelle demande du site')+' — '+reference,
  body:fields.filter(([,value])=>value).map(([label,value])=>label+' : '+value).join('\n')+
   '\n\n'+(english?'Message from the client':'Message du client')+'\n'+data.description,
 };
}
