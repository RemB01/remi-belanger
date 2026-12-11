import {validateWorkbook,quoteTotals,quoteMissing,renderQuote} from './quote-workbook';
export const communicationKinds=['Courriel reçu','Réponse courriel','Soumission','Avis de demande du site'];
export const communicationStates=['Brouillon','À valider','Approuvé'];
export type Communication={locale:string;id:string;kind:string;status:string;recipient:string;subject:string;body:string;project_type:string;amount_cents:number|null;notes:string;revision:number;approved_by:string|null;approved_at:string|null;created_at:string;quote_data?:string|null};
export function validateCommunication(data:any){
 if(!['','fr','en'].includes(data.locale))throw new Error('Choisissez la langue du client.');
 const fields=['recipient','subject','body','notes','project_type'] as const;
 const limits={recipient:254,subject:200,body:data.quote_data?50000:12000,notes:4000,project_type:40};
 for(const field of fields)if(typeof data[field]!=='string'||data[field].length>limits[field])throw new Error('Vérifiez les champs du document.');
 if(!communicationKinds.includes(data.kind)||!['À préciser','Résidentiel','Commercial'].includes(data.project_type))throw new Error('Type de document ou de chantier invalide.');
 if(!data.subject.trim()||!data.body.trim())throw new Error('Renseignez l’objet et le contenu.');
 if(data.recipient&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.recipient.trim()))throw new Error('Adresse courriel invalide.');
 if(data.amount_cents!==null&&(!Number.isSafeInteger(data.amount_cents)||data.amount_cents<0||data.amount_cents>10000000000))throw new Error('Montant de soumission invalide.');
 let quote_data:string|null=null;
 if(data.quote_data!==undefined&&data.quote_data!==null){
  if(data.kind!=='Soumission'||typeof data.quote_data!=='string'||data.quote_data.length>50000)throw new Error('Fiche de soumission invalide.');
  const q=validateWorkbook(JSON.parse(data.quote_data));quote_data=JSON.stringify(q);
  data={...data,body:renderQuote(q,data.locale),amount_cents:quoteTotals(q).subtotal};
 }
 return {...data,quote_data,recipient:data.recipient.trim(),subject:data.subject.trim(),body:data.body.trim()};
}
export function approvalAllowed(doc:Communication){
 if(doc.quote_data){try{const q=validateWorkbook(JSON.parse(doc.quote_data));if(quoteMissing(q,doc.locale).length||doc.amount_cents!==quoteTotals(q).subtotal||doc.body!==renderQuote(q,doc.locale))return false;}catch{return false;}}
 return doc.kind!=='Courriel reçu'&&doc.status==='À valider'&&Boolean(doc.locale&&doc.recipient&&doc.subject&&doc.body)&&(doc.kind==='Avis de demande du site'||!(/\[[^\]]+\]/.test(doc.body+doc.subject)))&&(doc.kind!=='Soumission'||(doc.amount_cents!==null&&doc.project_type!=='À préciser'));
}
