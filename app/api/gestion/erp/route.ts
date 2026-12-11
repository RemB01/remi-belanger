import {readText} from '../../../../lib/http';
import { database, getClient } from '../../../../db';
import { isTicOwner,sameOrigin } from '../../../tic-auth';
import { entities,erpSchemas,type Entity } from '../../../../lib/erp';
import { jobMargins,queueCompletedJobs } from '../../../../lib/growth-store';
const headers={'Cache-Control':'private, no-store'};
export async function GET(){
 if(!await isTicOwner())return Response.json({error:'Accès refusé.'},{status:403,headers});
 const tables=[...entities,'job_events','media_files','notifications'];
 const results=await Promise.all(tables.map(async t=>[t,(await database.prepare('SELECT * FROM '+t+' ORDER BY '+(t==='job_events'||t==='media_files'||t==='notifications'?'created_at':'updated_at')+' DESC LIMIT 1000').all()).results]));
 const totals=await database.prepare(`SELECT
 (SELECT COALESCE(SUM(amount_cents),0) FROM bank_transactions) AS bank_movement,
 (SELECT COALESCE(SUM(subtotal_cents+ROUND(subtotal_cents*tax_milli/100000.0)),0) FROM invoices WHERE status='Émise') AS receivable,
 (SELECT COALESCE(SUM(total_cents),0) FROM expenses WHERE status='À payer') AS payable,
 (SELECT COALESCE(SUM(total_cents),0) FROM expenses WHERE status='Payée') AS spent,
 (SELECT COUNT(*) FROM bank_transactions) AS bank_count`).first();
 return Response.json({data:Object.fromEntries(results),totals,openingBalanceCents:Number(process.env.BANK_OPENING_BALANCE_CENTS||0),bankConfigured:false,margins:await jobMargins()},{headers});
}
export async function POST(r:Request){
 if(!await isTicOwner()||!sameOrigin(r))return Response.json({error:'Accès refusé.'},{status:403,headers});
 let tx:Awaited<ReturnType<ReturnType<typeof getClient>['transaction']>>|undefined;
 try{
 const raw=await readText(r,30000);if(raw.length>30000)throw new Error('Contenu trop long.');const d=JSON.parse(raw);
 if(!entities.includes(d.entity))throw new Error('Module invalide.');const entity=d.entity as Entity;
 const now=new Date().toISOString();tx=await getClient().transaction('write');
 if(d.action==='receive'&&entity==='purchase_orders'){
  const row=(await tx.execute({sql:'SELECT * FROM purchase_orders WHERE id=?',args:[d.id]})).rows[0];
  if(!row||row.status!=='Commandé'||row.revision!==d.revision)throw new Error('Bon modifié ou déjà reçu.');
  await tx.execute({sql:"UPDATE purchase_orders SET status='Reçu',updated_at=?,revision=revision+1 WHERE id=?",args:[now,d.id]});
  await tx.execute({sql:'UPDATE materials SET stock=stock+?,updated_at=?,revision=revision+1 WHERE id=?',args:[row.quantity,now,row.material_id]});
  await tx.commit();return Response.json({ok:true,id:d.id},{headers});
 }
 if(d.action!=='save')throw new Error('Action invalide.');
 const parsed=erpSchemas[entity].safeParse(d.record);if(!parsed.success)throw new Error(parsed.error.issues.map(i=>i.path.join('.')+': '+i.message).join(' ; '));
 const record={...parsed.data} as Record<string,string|number|null>;
 // Validate every relation even for a remote database configured without FK enforcement.
 const refs:Record<string,string>={client_id:'clients',job_id:'jobs',employee_id:'employees',supplier_id:'suppliers',material_id:'materials'};
 for(const [field,table] of Object.entries(refs)){if(record[field]&&!((await tx.execute({sql:'SELECT id FROM '+table+' WHERE id=?',args:[record[field]]})).rows.length))throw new Error('Référence introuvable : '+field);}
 if(entity==='invoices'&&record.job_id){const job=(await tx.execute({sql:'SELECT client_id FROM jobs WHERE id=?',args:[record.job_id]})).rows[0];if(job.client_id!==record.client_id)throw new Error('Le chantier appartient à un autre client.');}
 const id=d.id||crypto.randomUUID();
 if(entity==='timesheets'&&record.status==='Validé'){
  const employee=(await tx.execute({sql:'SELECT hourly_cents FROM employees WHERE id=?',args:[record.employee_id]})).rows[0];
  const previous=d.id?(await tx.execute({sql:'SELECT rate_cents,employee_id FROM timesheets WHERE id=?',args:[id]})).rows[0]:undefined;
  record.rate_cents=Number(previous?.employee_id===record.employee_id&&previous.rate_cents!=null?previous.rate_cents:employee.hourly_cents);
 }
 if(d.id){
  if(!Number.isInteger(d.revision))throw new Error('Révision requise.');
  const old=(await tx.execute({sql:'SELECT * FROM '+entity+' WHERE id=?',args:[id]})).rows[0];
  const fields=Object.keys(record);
  if(!old||old.revision!==d.revision)throw new Error('Données modifiées ailleurs. Actualisez avant de poursuivre.');
  if(entity==='purchase_orders'&&old.status==='Reçu')throw new Error('Un bon reçu ne peut plus être modifié. Ajustez le stock dans Matériaux.');
  await tx.execute({sql:'UPDATE '+entity+' SET '+fields.map(f=>f+'=?').join(',')+',updated_at=?,revision=revision+1 WHERE id=? AND revision=?',args:[...Object.values(record),now,id,d.revision]});
 }else{
  const fields=Object.keys(record);
  await tx.execute({sql:'INSERT INTO '+entity+' (id,created_at,updated_at,'+fields.join(',')+') VALUES ('+Array(fields.length+3).fill('?').join(',')+')',args:[id,now,now,...Object.values(record)]});
 }
 const jobId=entity==='jobs'?id:entity==='tasks'?record.job_id:null;
 if(jobId)await tx.execute({sql:'INSERT INTO job_events (id,job_id,created_at,action) VALUES (?,?,?,?)',args:[crypto.randomUUID(),jobId,now,(d.id?'Mise à jour : ':'Création : ')+(record.title||entity)+(entity==='jobs'?' · '+record.status+' · '+record.progress+' %':'')]});
 if(entity==='jobs'||entity==='invoices')await queueCompletedJobs(tx,now);
 await tx.commit();return Response.json({ok:true,id},{headers});
 }catch(e){await tx?.rollback();const message=e instanceof Error?e.message:'Échec de sauvegarde.';return Response.json({error:message.includes('UNIQUE')?'Cette référence existe déjà.':message.includes('SQLITE')?'Enregistrement invalide. Vérifiez les références.':message},{status:400,headers});}finally{tx?.close();}
}
