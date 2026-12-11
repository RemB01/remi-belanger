import {env} from '../../../../db';
import {getOwner} from '../../../../auth';
import {isTicOwner,sameOrigin} from '../../../tic-auth';
import {validateCommunication,approvalAllowed,type Communication} from '../../../communications';
const headers={'Cache-Control':'private, no-store'};
export async function GET(){if(!await isTicOwner())return Response.json({error:'Accès réservé à l’administrateur.'},{status:403,headers});const rows=await env.DB!.prepare('SELECT * FROM communications ORDER BY created_at DESC LIMIT 250').all();return Response.json({documents:rows.results},{headers});}
export async function POST(request:Request){
 if(!await isTicOwner()||!sameOrigin(request))return Response.json({error:'Accès refusé.'},{status:403,headers});
 const text=await request.text();if(text.length>150000)return Response.json({error:'Document trop long.'},{status:413,headers});
 let data;try{data=JSON.parse(text);}catch{return Response.json({error:'Format invalide.'},{status:400,headers});}
 const now=new Date().toISOString();
 if(data.action==='save'){
 let doc;try{doc=validateCommunication(data.document);}catch(error){return Response.json({error:error instanceof Error?error.message:'Document invalide.'},{status:400,headers});}
 const status=doc.kind==='Courriel reçu'?'Reçu manuellement':'Brouillon';
 if(doc.id){if(!Number.isSafeInteger(doc.revision))return Response.json({error:'Révision invalide.'},{status:400,headers});const r=await env.DB!.prepare('UPDATE communications SET locale=?,recipient=?,subject=?,body=?,project_type=?,amount_cents=?,notes=?,quote_data=?,status=?,approved_by=NULL,approved_at=NULL,updated_at=?,revision=revision+1 WHERE id=? AND revision=? AND kind=?').bind(doc.locale,doc.recipient,doc.subject,doc.body,doc.project_type,doc.amount_cents,doc.notes,doc.quote_data,status,now,doc.id,doc.revision,doc.kind).run();if(!r.meta.changes)return Response.json({error:'Document modifié ailleurs. Rechargez avant de poursuivre.'},{status:409,headers});return Response.json({ok:true,id:doc.id},{headers});}
 const id=crypto.randomUUID();await env.DB!.prepare('INSERT INTO communications (id,created_at,updated_at,kind,status,locale,recipient,subject,body,project_type,amount_cents,notes,quote_data,revision) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,0)').bind(id,now,now,doc.kind,status,doc.locale,doc.recipient,doc.subject,doc.body,doc.project_type,doc.amount_cents,doc.notes,doc.quote_data).run();return Response.json({ok:true,id},{status:201,headers});
 }
 if(!['submit','approve','return','archive'].includes(data.action)||typeof data.id!=='string'||!Number.isSafeInteger(data.revision))return Response.json({error:'Action invalide.'},{status:400,headers});
 const doc=await env.DB!.prepare('SELECT * FROM communications WHERE id=? AND revision=?').bind(data.id,data.revision).first<Communication>();if(!doc)return Response.json({error:'Document modifié ailleurs. Rechargez.'},{status:409,headers});
 if(doc.kind==='Courriel reçu'&&data.action!=='archive')return Response.json({error:'Créez une réponse pour ce courriel.'},{status:400,headers});
 let status='Brouillon',by=null,at=null;
 if(data.action==='archive')status='Archivé';
 if(data.action==='submit'){if(doc.status!=='Brouillon'||!doc.recipient||!doc.body||!doc.subject)return Response.json({error:'Complétez et enregistrez le destinataire, l’objet et le contenu.'},{status:400,headers});status='À valider';}
 if(data.action==='approve'){if(!approvalAllowed(doc))return Response.json({error:'Vérifiez le destinataire et, pour une soumission, le montant et le type de chantier.'},{status:400,headers});status='Approuvé';by=(await getOwner())?.email || null;at=now;}
 const result=await env.DB!.prepare('UPDATE communications SET status=?,approved_by=?,approved_at=?,updated_at=?,revision=revision+1 WHERE id=? AND revision=?').bind(status,by,at,now,doc.id,doc.revision).run();if(!result.meta.changes)return Response.json({error:'Document modifié ailleurs. Rechargez.'},{status:409,headers});return Response.json({ok:true,id:doc.id},{headers});
}
