import {env} from '../../../../db';
import {isTicOwner,sameOrigin} from '../../../tic-auth';
import {validatePlanning} from '../../../planning';
import {statuses} from '../../../tic-service';
const headers={'Cache-Control':'private, no-store'};
export async function GET(request:Request){
 if(!await isTicOwner())return Response.json({error:'Accès réservé au propriétaire.'},{status:403,headers});
 const archived=new URL(request.url).searchParams.get('archives')==='1';
 const results=await env.DB!.prepare('SELECT locale,id,created_at,updated_at,name,email,phone,universe,description,sector,status,draft,notes,revision,hidden,appointment_date,appointment_time,appointment_duration,appointment_status,site_address,sms_phone,sms_draft FROM requests WHERE hidden='+ (archived?'1':'0') +' ORDER BY created_at DESC LIMIT 250').all();
 return Response.json({requests:results.results}, {headers});
}
export async function PATCH(request:Request){
 if(!await isTicOwner()||!sameOrigin(request))return Response.json({error:'Accès refusé.'},{status:403,headers});
 let data;const raw=await request.text();if(raw.length>16000)return Response.json({error:'Contenu trop long.'},{status:413,headers});
 try{data=JSON.parse(raw);}catch{return Response.json({error:'Format invalide.'},{status:400,headers});}
 if(typeof data.id!=='string'||!statuses.includes(data.status)||typeof data.draft!=='string'||data.draft.length>8000||typeof data.notes!=='string'||data.notes.length>4000||!Number.isSafeInteger(data.revision)||!['','fr','en'].includes(data.locale))return Response.json({error:'Données invalides.'},{status:400,headers});
 let planning;try{planning=validatePlanning(data);}catch(error){return Response.json({error:error instanceof Error?error.message:'Planning invalide.'},{status:400,headers});}
 if(typeof data.sector!=='string'||data.sector.length>150)return Response.json({error:'Secteur invalide.'},{status:400,headers});
 if(data.hidden!==undefined&&![0,1].includes(data.hidden))return Response.json({error:'Archivage invalide.'},{status:400,headers});
 const now=new Date().toISOString();
 const result=await env.DB!.prepare('UPDATE requests SET sector=?,locale=?,hidden=?,status=?,draft=?,notes=?,appointment_date=?,appointment_time=?,appointment_duration=?,appointment_status=?,site_address=?,sms_phone=?,sms_draft=?,updated_at=?,revision=revision+1 WHERE id=? AND revision=?').bind(data.sector,data.locale,data.hidden??0,data.status,data.draft,data.notes,planning.appointment_date,planning.appointment_time,planning.appointment_duration,planning.appointment_status,planning.site_address,planning.sms_phone,planning.sms_draft,now,data.id,data.revision).run();
 if(!result.meta.changes)return Response.json({error:'Le dossier a changé. Rechargez-le avant de sauvegarder.'},{status:409,headers});
 await env.DB!.prepare('INSERT INTO request_events (id,request_id,created_at,action) VALUES (?,?,?,?)').bind(crypto.randomUUID(),data.id,now,'Suivi enregistré · '+data.status).run();
 return Response.json({ok:true,revision:data.revision+1},{headers});
}
