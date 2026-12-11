import {isTicOwner,sameOrigin} from '../../../tic-auth';
import {database} from '../../../../db';
import {readText} from '../../../../lib/http';
import {suggestSlots,type AgendaEntry} from '../../../planning';
export async function POST(r:Request){
 if(!await isTicOwner()||!sameOrigin(r))return Response.json({error:'Accès refusé.'},{status:403});
 try{const d=JSON.parse(await readText(r,3000));if(typeof d.address!=='string'||typeof d.sector!=='string'||d.address.length>500||d.sector.length>150||!Number.isInteger(d.duration)||d.duration<15||d.duration>480)throw new Error('Adresse, secteur ou durée invalide.');
 const rows=await database.prepare(`SELECT id,appointment_date AS date,appointment_time AS time,appointment_duration AS duration,site_address AS address,sector,name FROM requests WHERE hidden=0 AND appointment_status!='Annulé' AND appointment_date!='' UNION ALL SELECT id,start_date AS date,appointment_time AS time,appointment_duration AS duration,address,sector,title AS name FROM jobs WHERE status IN ('Planifié','En cours') AND start_date!=''`).all();
 const date=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Toronto',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()),time=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Toronto',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());
 return Response.json({slots:suggestSlots(d.address,d.sector,rows.results.filter(e=>e.id!==d.excludeId) as unknown as AgendaEntry[],d.duration,date,time),method:'postal-or-district',notice:'Regroupement approximatif par secteur ; aucun temps de trajet calculé.'},{headers:{'Cache-Control':'private, no-store'}});
 }catch(e){return Response.json({error:e instanceof Error?e.message:'Planning indisponible.'},{status:400});}
}
