import {database} from '../db';
import {sendPhotoEmail} from './mail';
export async function requestPhoto(id:string){
 const p=await database.prepare('SELECT s.*,j.title,j.status AS job_status FROM social_posts s JOIN jobs j ON j.id=s.job_id WHERE s.id=?').bind(id).first<{id:string;title:string;job_id:string;job_status:string;image_id:string|null}>();
 if(!p||p.job_status!=='En cours'||p.job_id.startsWith('demo-'))throw new Error('Choisissez un vrai chantier en cours.');
 if(p.image_id)throw new Error('Une image est déjà jointe.');
 const now=new Date().toISOString(),notificationId='photo:'+id,message='Rémi, une photo pour « '+p.title+' » ? Prends une vue des travaux avec accord du client, sans visage ni coordonnées visibles. Ajoute-la dans Réseaux Sociaux.';
 const result=await database.prepare('INSERT OR IGNORE INTO notifications (id,created_at,social_id,message) VALUES (?,?,?,?)').bind(notificationId,now,id,message).run();
 if(result.meta.changes)await database.prepare("UPDATE social_posts SET photo_requested_at=?,status='Photo demandée',updated_at=?,revision=revision+1 WHERE id=?").bind(now,now,id).run();
 // Claim once before SMTP: an uncertain timeout never causes automatic duplicate mail.
 if(process.env.ENABLE_PHOTO_EMAIL==='true'){
  const claim=await database.prepare("UPDATE notifications SET email_status='pending' WHERE id=? AND email_status='off'").bind(notificationId).run();
  if(claim.meta.changes){try{await sendPhotoEmail('RB · Une photo de chantier à ajouter',message+'\n'+(process.env.NEXTAUTH_URL||'')+'/gestion');await database.prepare("UPDATE notifications SET email_status='sent' WHERE id=?").bind(notificationId).run();}catch{await database.prepare("UPDATE notifications SET email_status='unknown' WHERE id=?").bind(notificationId).run();}}
 }
 return {status:'requested',message:'Demande de photo enregistrée dans les alertes de Rémi.'};
}
export async function syncPhotoRequests(){
 const date=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Toronto',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const limit=process.env.ENABLE_PHOTO_EMAIL==='true'?1:5;
 const rows=(await database.prepare("SELECT s.id FROM social_posts s JOIN jobs j ON j.id=s.job_id WHERE j.status='En cours' AND j.id NOT LIKE 'demo-%' AND s.photo_requested_at IS NULL AND s.image_id IS NULL AND s.scheduled_date<=? ORDER BY s.scheduled_date LIMIT ?").bind(date,limit).all()).results;
 let created=0;for(const row of rows){await requestPhoto(String(row.id));created++;}return {created};
}
