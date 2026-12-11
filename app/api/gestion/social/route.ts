import {readText} from '../../../../lib/http';
import {isTicOwner,sameOrigin} from '../../../tic-auth';
import {database,getClient} from '../../../../db';
import {socialTemplate} from '../../../../lib/social-template';
import {requestPhoto,syncPhotoRequests} from '../../../../lib/social';
import {syncGrowth} from '../../../../lib/growth-publishing';
import {storeTemplate} from '../../../../lib/uploads';
export const maxDuration=30;
export async function POST(r:Request){
 if(!await isTicOwner()||!sameOrigin(r))return Response.json({error:'Accès refusé.'},{status:403});
 try{const raw=await readText(r,5000);if(raw.length>5000)throw new Error('Requête trop longue.');const d=JSON.parse(raw);
 if(d.action==='sync'){const original=await syncPhotoRequests();return Response.json({...original,growth:await syncGrowth()});}
 if(d.action==='read-notification'){await database.prepare('UPDATE notifications SET read_at=? WHERE id=?').bind(new Date().toISOString(),String(d.id)).run();return Response.json({ok:true});}
 if(d.action==='photo'){return Response.json(await requestPhoto(d.id));}
 if(d.action==='calendar'){
  const jobs=(await database.prepare("SELECT id,title FROM jobs WHERE status='En cours' ORDER BY created_at LIMIT 12").all()).results;
  if(!jobs.length)throw new Error('Ajoutez un chantier en cours avant de préparer le calendrier.');
  const date=new Date(),now=date.toISOString(),month=now.slice(0,7),statements=[];
  const angles=[['Montrer le soin apporté à la préparation','Un résultat durable commence par une bonne préparation. Voici une étape de nos travaux.'],['Expliquer un choix de matériaux','Choisir les matériaux selon l’usage et les contraintes : une étape essentielle de la rénovation.'],['Présenter les finitions','Les détails font la différence. Un aperçu des finitions et du travail réalisé avec soin.']];
  for(let i=0;i<jobs.length;i++){for(let n=0;n<3;n++){const day=new Date(date);day.setUTCDate(day.getUTCDate()+i+7*n);const id='calendar:'+month+':'+jobs[i].id+':'+n;statements.push({sql:"INSERT OR IGNORE INTO social_posts (id,created_at,updated_at,job_id,scheduled_date,platform,strategy,caption) VALUES (?,?,?,?,?,'Facebook',?,?)",args:[id,now,now,jobs[i].id,day.toISOString().slice(0,10),angles[n][0]+' · objectif : confiance locale, preuve du travail, invitation à demander une soumission. Photo réelle avec consentement ; aucun visage ni adresse.',angles[n][1]+'\nUn projet ? info.remibelanger@gmail.com\n#Renovation #RemiBelanger']});}}
  const results=await getClient().batch(statements,'write');return Response.json({ok:true,created:results.reduce((s,v)=>s+v.rowsAffected,0),message:'Calendrier éditorial préparé : 3 publications par chantier actif. À adapter avant publication.'});
 }
 if(d.action!=='image')throw new Error('Action invalide.');
 const post=await database.prepare('SELECT s.*,j.title FROM social_posts s JOIN jobs j ON j.id=s.job_id WHERE s.id=?').bind(d.id).first<{id:string;revision:number;title:string;image_prompt:string}>();
 if(!post||post.revision!==d.revision)throw new Error('Publication modifiée. Actualisez.');
 const imageId=await storeTemplate(socialTemplate(post.title,post.image_prompt||'Un projet ? Parlons-en.'),post.id);
 const result=await database.prepare("UPDATE social_posts SET image_id=?,status='À valider',updated_at=?,revision=revision+1 WHERE id=? AND revision=?").bind(imageId,new Date().toISOString(),post.id,post.revision).run();
 return Response.json({ok:true,imageId,message:result.meta.changes?'Visuel RB créé gratuitement, sans appel externe.':'Visuel conservé dans la galerie ; publication modifiée pendant la création.'});
 }catch(e){return Response.json({error:e instanceof Error?e.message:'Action impossible.'},{status:400});}
}
