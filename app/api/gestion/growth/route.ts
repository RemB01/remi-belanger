import {z} from 'zod';
import {database} from '../../../../db';
import {isTicOwner,sameOrigin} from '../../../tic-auth';
import {readText} from '../../../../lib/http';
import {campaignDraft,localClock,nextRelance,pools,prospectDraft,roadmap,scheduledInstant,services,type Pool} from '../../../../lib/growth-content';
import {editablePost,growthSnapshot,publishableJob} from '../../../../lib/growth-store';
import {brandedPNG,comparePhotos} from '../../../../lib/growth-visual';
import {fallbackVisual,persistVisual,publisherAvailability,removeGeneratedVisual,syncGrowth} from '../../../../lib/growth-publishing';
import {normalizePhone} from '../../../../lib/sms';
import {createDraft} from '../../../../lib/mail';

export const maxDuration=45;
const headers={'Cache-Control':'private, no-store'};
const json=(data:unknown,status=200)=>Response.json(data,{status,headers});
const id=z.string().trim().min(1).max(140);
const revision=z.number().int().min(0);
const row=z.object({id,revision});
const text=(max:number)=>z.string().trim().max(max);
const timestamps=new Set<string>(roadmap.flatMap(phase=>phase.tasks.map(task=>task[0])));
const prospectSchema=z.object({
 id:id.optional(),revision:revision.optional(),pool:z.string().refine((v):v is Pool=>pools.some(p=>p.id===v)),
 name:text(120).min(1),sector:text(100).min(1),email:z.union([z.string().email().max(254),z.literal('')]),
 phone:text(30),source:text(350),eligible:z.boolean(),closed:z.boolean(),
});
type Prospect=z.infer<typeof prospectSchema>&{first_day:string|null;third_day:string|null;seventh_day:string|null};
const changes=(count:number|undefined)=>{if(count!==1)throw new Error('Ce dossier a changé. Actualisez avant de continuer.');};
export async function GET(){
 if(!await isTicOwner())return json({error:'Accès refusé.'},403);
 try{return json({...await growthSnapshot(),publishers:publisherAvailability()});}
 catch{return json({error:'Le suivi commercial est indisponible. Appliquez les migrations si vous venez de mettre à jour l’application.'},503);}
}
export async function POST(r:Request){
 if(!await isTicOwner()||!sameOrigin(r))return json({error:'Accès refusé.'},403);
 try{
  const input=JSON.parse(await readText(r,14000));
  const now=new Date().toISOString(),day=localClock(now).date;
  switch(input.action){
   case 'refresh': return json(await syncGrowth());
   case 'save-post': {
    const d=row.extend({title:text(100).min(1),caption:text(1500).min(1),channel:z.enum(['facebook','google','instagram']),job:id.nullable(),date:text(10),time:text(5)}).parse(input);
    const old=await editablePost(d.id,d.revision);
    if(!old)throw new Error('Publication indisponible à modifier.');
    if(d.job&&!await database.prepare("SELECT id FROM jobs WHERE id=? AND id NOT LIKE 'demo-%'").bind(d.job).first())throw new Error('Choisissez un chantier réel.');
    if(old.template==='completed'&&old.job_id!==d.job)throw new Error('Cette publication est liée à son chantier terminé.');
    const res=await database.prepare(`UPDATE growth_posts SET title=?,caption=?,channel=?,job_id=?,scheduled_at=?,status='draft',
      asset_id=?,visual=?,photo_at=?,photo_seen_at=?,photo_email=?,updated_at=?,revision=revision+1 WHERE id=? AND revision=? AND status IN ('draft','approved')`)
     .bind(d.title,d.caption,d.channel,d.job,scheduledInstant(d.date,d.time),
      old.job_id===d.job?old.asset_id:null,old.job_id===d.job?old.visual:'',
      old.job_id===d.job?old.photo_at:null,old.job_id===d.job?old.photo_seen_at:null,old.job_id===d.job?old.photo_email:'off',
      now,d.id,d.revision).run();
    changes(res.meta.changes);
    if(old.job_id!==d.job)await removeGeneratedVisual(old.asset_id);
    return json({message:'Brouillon enregistré. Il doit être validé avant publication.'});
   }
   case 'photo': {
    const d=row.parse(input),post=await editablePost(d.id,d.revision);
    if(!post?.job_id||!post.photo_note)throw new Error('Associez un chantier en cours à une publication qui prévoit une photo.');
    const res=await database.prepare(`UPDATE growth_posts SET photo_at=?,status='draft',updated_at=?,revision=revision+1
      WHERE id=? AND revision=? AND asset_id IS NULL AND photo_at IS NULL
      AND EXISTS(SELECT 1 FROM jobs WHERE id=growth_posts.job_id AND status='En cours' AND id NOT LIKE 'demo-%')`).bind(now,now,d.id,d.revision).run();
    changes(res.meta.changes);return json({message:'Demande prête dans les alertes de Rémi.'});
   }
   case 'photo-seen': {
    const d=z.object({id}).parse(input);
    await database.prepare('UPDATE growth_posts SET photo_seen_at=? WHERE id=? AND photo_at IS NOT NULL').bind(now,d.id).run();
    return json({ok:true});
   }
   case 'photo-attach': {
    const d=row.extend({photo:id,after:id.optional()}).parse(input),post=await editablePost(d.id,d.revision);
    if(!post?.job_id)throw new Error('Associez le chantier avant de choisir une photo.');
    const before=await database.prepare(`SELECT m.id,m.kind FROM media_files m JOIN media_contents c ON c.media_id=m.id
     WHERE m.id=? AND m.job_id=? AND m.kind IN ('avant','après')`).bind(d.photo,post.job_id).first<{id:string;kind:string}>();
    if(!before)throw new Error('Choisissez une photo du chantier associé.');
    if(post.template==='before-after'){
     if(before.kind!=='avant'||!d.after||!await database.prepare(`SELECT m.id FROM media_files m JOIN media_contents c ON c.media_id=m.id
      WHERE m.id=? AND m.job_id=? AND m.kind='après'`).bind(d.after,post.job_id).first())throw new Error('Une photo avant et une photo après de ce chantier sont requises.');
     if(!await persistVisual(post,await comparePhotos(d.photo,d.after),'growth-comparison'))throw new Error('Actualisez la publication et réessayez.');
    }else{
     const res=await database.prepare(`UPDATE growth_posts SET asset_id=?,visual='job-photo',status='draft',updated_at=?,revision=revision+1
      WHERE id=? AND revision=? AND status IN ('draft','approved')`).bind(d.photo,now,d.id,d.revision).run();
     changes(res.meta.changes);
     await removeGeneratedVisual(post.asset_id);
    }
    return json({message:'Photo ajoutée. Le brouillon attend la validation.'});
   }
   case 'graphic': {
    const d=row.parse(input),post=await editablePost(d.id,d.revision);
    if(!post||!await fallbackVisual(post))throw new Error('Actualisez la publication et réessayez.');
    return json({message:'Carte PNG prête à vérifier.'});
   }
   case 'approve': {
    const d=row.extend({confirmed:z.literal(true)}).parse(input);
    const res=await database.prepare(`UPDATE growth_posts SET status='approved',delivery_note='',updated_at=?,revision=revision+1
     WHERE id=? AND revision=? AND status='draft' AND (photo_note='' OR asset_id IS NOT NULL) AND ${publishableJob}`).bind(now,d.id,d.revision).run();
    if(!res.meta.changes)throw new Error('Actualisez ou ajoutez le visuel avant de valider cette publication.');
    return json({message:'Publication validée pour le créneau enregistré.'});
   }
   case 'reopen':
   case 'published': {
    const d=row.parse(input),manual=input.action==='published';
    const res=await database.prepare(`UPDATE growth_posts SET status=?,delivery_note='',updated_at=?,revision=revision+1
     WHERE id=? AND revision=? AND status IN ('approved','unknown')`).bind(manual?'published':'draft',now,d.id,d.revision).run();
    changes(res.meta.changes);return json({message:manual?'Publication consignée.':'Publication retirée de la file.'});
   }
   case 'save-prospect': {
    const d=prospectSchema.parse(input),phone=d.phone?normalizePhone(d.phone):'';
    const values=[d.pool,d.name,d.sector,d.email,phone,d.source,+d.eligible,+d.closed];
    if(d.eligible&&(!d.source||!(phone||d.email)))throw new Error('Documentez la source et ajoutez un moyen de contact.');
    if(d.id){
     const result=await database.prepare(`UPDATE growth_prospects SET pool=?,name=?,sector=?,email=?,phone=?,source=?,eligible=?,closed=?,
      updated_at=?,revision=revision+1 WHERE id=? AND revision=?`).bind(...values,now,d.id,d.revision??-1).run();
     changes(result.meta.changes);
    }else{
     await database.prepare(`INSERT INTO growth_prospects(id,created_at,updated_at,pool,name,sector,email,phone,source,eligible,closed)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`).bind(crypto.randomUUID(),now,now,...values).run();
    }
    return json({message:'Contact enregistré.'});
   }
   case 'draft':
   case 'sent': {
    const d=row.parse(input);
    const p=await database.prepare('SELECT * FROM growth_prospects WHERE id=? AND revision=? AND eligible=1 AND closed=0').bind(d.id,d.revision).first<Prospect>();
    if(!p)throw new Error('Validez le contact et sa source avant la prise de contact.');
    const next=nextRelance({...p,closed:0});
    if(!next||next.date&&day<next.date)throw new Error('La prochaine relance n’est pas encore due.');
    if(input.action==='sent'){
     const column=next.step===0?'first_day':next.step===3?'third_day':'seventh_day';
     const result=await database.prepare(`UPDATE growth_prospects SET ${column}=?,updated_at=?,revision=revision+1 WHERE id=? AND revision=? AND ${column} IS NULL`).bind(day,now,d.id,d.revision).run();
     changes(result.meta.changes);return json({message:'Date d’envoi enregistrée.'});
    }
    if(!p.email)throw new Error('Ajoutez le courriel.');
    const key=`prospect:${d.id}:${next.step}:${d.revision}`;
    const claim=await database.prepare("INSERT OR IGNORE INTO gmail_drafts(id,communication_id,revision,status,created_at) VALUES (?,?,?,'pending',?)")
     .bind(key,'prospect:'+d.id,d.revision,now).run();
    if(!claim.meta.changes){
     const prior=await database.prepare('SELECT status FROM gmail_drafts WHERE id=?').bind(key).first<{status:string}>();
     if(prior?.status==='ready')return json({message:'Le brouillon existe déjà dans la boîte info.'});
     throw new Error('Vérifiez les brouillons dans la boîte info avant de réessayer.');
    }
    try{
     const draft=prospectDraft(p.pool,p.name,next.step);
     await createDraft({recipient:p.email,subject:draft.subject,body:draft.body});
     await database.prepare("UPDATE gmail_drafts SET status='ready' WHERE id=?").bind(key).run();
     return json({message:'Brouillon créé dans la boîte info. Relisez-le avant d’envoyer.'});
    }catch{
     await database.prepare("UPDATE gmail_drafts SET status='unknown' WHERE id=?").bind(key).run();
     throw new Error('Création Gmail non confirmée. Vérifiez les brouillons ou copiez le texte.');
    }
   }
   case 'pipeline': {
    const d=z.object({id,revision:revision.nullable(),stage:z.number().int().min(0).max(6),job:id.nullable()}).parse(input);
    if(!await database.prepare('SELECT id FROM requests WHERE id=? AND hidden=0').bind(d.id).first())throw new Error('Demande introuvable.');
    if(d.job&&!await database.prepare("SELECT id FROM jobs WHERE id=? AND id NOT LIKE 'demo-%'").bind(d.job).first())throw new Error('Chantier introuvable.');
    const result=d.revision===null?await database.prepare(`INSERT OR IGNORE INTO growth_pipeline(request_id,job_id,stage,updated_at) VALUES (?,?,?,?)`).bind(d.id,d.job,d.stage,now).run()
     :await database.prepare(`UPDATE growth_pipeline SET job_id=?,stage=?,updated_at=?,revision=revision+1 WHERE request_id=? AND revision=?`).bind(d.job,d.stage,now,d.id,d.revision).run();
    if(!result.meta.changes)throw new Error('Étape modifiée ailleurs ou chantier déjà associé à une demande.');
    return json({message:'Étape enregistrée.'});
   }
   case 'check': {
    const d=z.object({id:z.string().refine(value=>timestamps.has(value)),done:z.boolean()}).parse(input);
    if(d.done)await database.prepare('INSERT OR IGNORE INTO growth_checks(id,checked_at) VALUES (?,?)').bind('plan:'+d.id,now).run();
    else await database.prepare('DELETE FROM growth_checks WHERE id=?').bind('plan:'+d.id).run();
    return json({ok:true});
   }
   case 'closure-sent': {
    const d=z.object({id,kind:z.enum(['review','referral'])}).parse(input);
    const column=d.kind==='review'?'review_sent_at':'referral_sent_at';
    await database.prepare(`UPDATE growth_closures SET ${column}=? WHERE job_id=? AND ${column} IS NULL`).bind(now,d.id).run();
    return json({message:'Envoi consigné.'});
   }
   case 'neighbourhood-image': {
    const d=z.object({id,locale:z.enum(['fr','en']).default('fr')}).parse(input);
    const job=await database.prepare("SELECT id FROM jobs WHERE id=? AND status='En cours' AND trim(address)<>'' AND id NOT LIKE 'demo-%'").bind(d.id).first();
    if(!job)throw new Error('Chantier en cours introuvable.');
    const graphic=await brandedPNG(d.locale==='en'?'Small jobs in your area':'Petits travaux près de chez vous',d.locale==='en'?'Tell Rémi what needs attention':'Parlez à Rémi du travail à faire',d.locale);
    return new Response(new Uint8Array(graphic),{headers:{...headers,'Content-Type':'image/png','Content-Disposition':'attachment; filename="RB-voisinage.png"','X-RB-Template':'neighbourhood'}});
   }
   case 'ad-image':
   case 'ad-posted': {
    const d=z.object({service:z.string().refine((v):v is typeof services[number]=>services.some(s=>s===v)),area:text(60).min(1),
     channel:z.enum(['facebook','kijiji','google']),locale:z.enum(['fr','en']).default('fr')}).parse(input);
    const ad=campaignDraft(d.service,d.area,day,d.locale);
    if(input.action==='ad-image'){
     const image=await brandedPNG(ad.title,d.locale==='en'?'Montréal and surrounding areas':'Montréal et environs',d.locale);
     return new Response(new Uint8Array(image),{headers:{...headers,'Content-Type':'image/png','Content-Disposition':'attachment; filename="RB-annonce.png"'}});
    }
    await database.prepare('INSERT OR IGNORE INTO growth_checks(id,checked_at) VALUES (?,?)').bind(`ad:${d.channel}:${ad.week}:${d.service}:${d.area.toLowerCase()}`,now).run();
    return json({message:'Annonce consignée pour cette semaine.'});
   }
   default:return json({error:'Action inconnue.'},400);
  }
 }catch(e){
  const message=e instanceof z.ZodError?'Certains renseignements sont incomplets ou invalides.':
   e instanceof Error&&!/SQLITE|LibsqlError/i.test(e.message)?e.message:'Enregistrement indisponible ou chantier déjà associé. Actualisez et réessayez.';
  return json({error:message},400);
 }
}
