import {database,getClient} from '../db';
import {englishPosts} from './growth-content';
import {storeImage} from './uploads';
import {sendPhotoEmail} from './mail';
import {brandedPNG,growthImage} from './growth-visual';
import {startGrowth,queueCompletedJobs,queueGrowthPhotos,photoFallbackCopy,publishableJob,type GrowthPost} from './growth-store';

const configuredHook=()=>{
 const value=process.env.GROWTH_WEBHOOK_URL;
 if(!value||!URL.canParse(value)||!process.env.GROWTH_WEBHOOK_SECRET)return null;
 const url=new URL(value);
 return url.protocol==='https:'&&!url.username&&!url.password?url:null;
};
const metaReady=()=>/^v\d+\.\d+$/.test(process.env.META_GRAPH_VERSION||'')&&/^\d+$/.test(process.env.META_PAGE_ID||'')&&Boolean(process.env.META_PAGE_ACCESS_TOKEN);
const googleReady=()=>/^\d+$/.test(process.env.GOOGLE_BUSINESS_ACCOUNT_ID||'')&&/^\d+$/.test(process.env.GOOGLE_BUSINESS_LOCATION_ID||'')&&Boolean(process.env.GOOGLE_BUSINESS_ACCESS_TOKEN||
 (process.env.GOOGLE_BUSINESS_REFRESH_TOKEN&&process.env.GOOGLE_CLIENT_ID&&process.env.GOOGLE_CLIENT_SECRET));
export const publisherAvailability=()=>{
 const webhook=Boolean(configuredHook());
 return {facebook:webhook||metaReady(),instagram:webhook,google:webhook||googleReady()};
};
const timeout=()=>AbortSignal.timeout(10000);

async function googleToken(){
 if(process.env.GOOGLE_BUSINESS_ACCESS_TOKEN)return process.env.GOOGLE_BUSINESS_ACCESS_TOKEN;
 const data=new URLSearchParams({grant_type:'refresh_token',refresh_token:process.env.GOOGLE_BUSINESS_REFRESH_TOKEN||'',
  client_id:process.env.GOOGLE_CLIENT_ID||'',client_secret:process.env.GOOGLE_CLIENT_SECRET||''});
 const response=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:data,signal:timeout(),redirect:'error'});
 const token=response.ok?(await response.json()).access_token:null;
 if(typeof token!=='string'||!token)throw new Error('Autorisation Google Business à renouveler.');
 return token;
}

export async function publishPost(post:GrowthPost){
 const webhook=configuredHook();
 const image=post.asset_id?await growthImage(post.asset_id):null;
 if(webhook){
  const response=await fetch(webhook,{method:'POST',redirect:'error',signal:timeout(),
   headers:{'Content-Type':'application/json',Authorization:'Bearer '+process.env.GROWTH_WEBHOOK_SECRET,'Idempotency-Key':post.id+':'+post.revision},
   body:JSON.stringify({postId:post.id,channel:post.channel,title:post.title,caption:post.caption,scheduledAt:post.scheduled_at,
    image:image?{mime:image.mime,base64:image.bytes.toString('base64')}:null})});
  const data=response.ok?await response.json():null;
  if(data?.published===true&&typeof data.id==='string'&&data.id)return data.id.slice(0,400);
  throw new Error('Publication non confirmée par l’automatisation.');
 }
 if(post.channel==='facebook'&&metaReady()){
  const service=`https://graph.facebook.com/${process.env.META_GRAPH_VERSION}/${process.env.META_PAGE_ID}`;
  const data=new FormData();
  let endpoint='feed';
  if(image){
   endpoint='photos';
   data.set('source',new Blob([new Uint8Array(image.bytes)],{type:image.mime}),'RB.'+(image.mime==='image/png'?'png':'jpg'));
   data.set('caption',post.caption);
  }else data.set('message',post.caption);
  const response=await fetch(service+'/'+endpoint,{method:'POST',headers:{Authorization:'Bearer '+process.env.META_PAGE_ACCESS_TOKEN},
   body:data,signal:timeout(),redirect:'error'});
  const result=response.ok?await response.json():null;
  if(typeof (result?.post_id||result?.id)==='string')return (result.post_id||result.id).slice(0,400);
  throw new Error('Publication non confirmée par la Page Facebook (HTTP '+response.status+').');
 }
 if(post.channel==='google'&&googleReady()){
  const token=await googleToken();
  const endpoint=`https://mybusiness.googleapis.com/v4/accounts/${process.env.GOOGLE_BUSINESS_ACCOUNT_ID}/locations/${process.env.GOOGLE_BUSINESS_LOCATION_ID}/localPosts`;
  const response=await fetch(endpoint,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
   body:JSON.stringify({languageCode:englishPosts[post.template]?.title===post.title?'en':'fr',summary:post.caption,topicType:'STANDARD'}),redirect:'error',signal:timeout()});
  const result=response.ok?await response.json():null;
  if(typeof result?.name==='string'&&result.name)return result.name.slice(0,400);
  throw new Error('Publication non confirmée par Google Business (HTTP '+response.status+').');
 }
 throw new Error('Aucun canal de publication configuré.');
}

export async function removeGeneratedVisual(id:string|null){
 if(!id)return;
 const orphan="kind IN ('growth-template','growth-comparison') AND NOT EXISTS (SELECT 1 FROM growth_posts WHERE asset_id=?)";
 await database.batch([
  database.prepare(`DELETE FROM media_contents WHERE media_id IN (SELECT id FROM media_files WHERE id=? AND ${orphan})`).bind(id,id),
  database.prepare(`DELETE FROM media_files WHERE id=? AND ${orphan}`).bind(id,id),
 ]);
}

export async function persistVisual(post:GrowthPost,bytes:Buffer,kind:string,newCaption=post.caption){
 const id=await storeImage(bytes,{kind,job_id:kind==='growth-template'?undefined:post.job_id||undefined});
 let linked=false;
 try{
  const update=await database.prepare(`UPDATE growth_posts SET asset_id=?,visual=?,caption=?,status='draft',delivery_note='',updated_at=?,revision=revision+1
   WHERE id=? AND revision=? AND status IN ('draft','approved')`).bind(id,kind,newCaption,new Date().toISOString(),post.id,post.revision).run();
  linked=update.meta.changes===1;
  if(linked)await removeGeneratedVisual(post.asset_id);
  return linked;
 }finally{
  if(!linked)await database.batch([database.prepare('DELETE FROM media_contents WHERE media_id=?').bind(id),database.prepare('DELETE FROM media_files WHERE id=?').bind(id)]);
 }
}

export async function fallbackVisual(post:GrowthPost){
 const english=englishPosts[post.template]?.caption===post.caption;
 const bytes=await brandedPNG(post.title,english?'Montréal and surrounding areas':'Montréal et environs',english?'en':'fr');
 return persistVisual(post,bytes,'growth-template',photoFallbackCopy(post));
}
async function remindOwner(){
 if(process.env.ENABLE_PHOTO_EMAIL!=='true')return;
 const post=await database.prepare("SELECT * FROM growth_posts WHERE status='draft' AND photo_at IS NOT NULL AND photo_seen_at IS NULL AND asset_id IS NULL AND photo_email='off' ORDER BY photo_at LIMIT 1").first<GrowthPost>();
 if(!post)return;
 const claim=await database.prepare("UPDATE growth_posts SET photo_email='pending' WHERE id=? AND revision=? AND photo_email='off'").bind(post.id,post.revision).run();
 if(!claim.meta.changes)return;
 let status='sent';
 try{await sendPhotoEmail('RB · Photo de chantier à prendre',post.photo_note+'\n'+(process.env.NEXTAUTH_URL||'')+'/gestion?view=social');}
 catch{status='unknown';}
 await database.prepare('UPDATE growth_posts SET photo_email=? WHERE id=?').bind(status,post.id).run();
}

export async function syncGrowth({now=new Date(),publish=false}:{now?:Date;publish?:boolean}={}){
 const timestamp=now.toISOString();
 await startGrowth(now);
 await queueCompletedJobs(getClient(),timestamp);
 await queueGrowthPhotos(now);
 const expiry=new Date(now.getTime()-86400000).toISOString();
 const expired=(await database.prepare(`SELECT * FROM growth_posts WHERE photo_at<=? AND asset_id IS NULL
  AND status='draft' ORDER BY photo_at LIMIT 3`).bind(expiry).all()).results as unknown as GrowthPost[];
 let generated=0;
 for(const post of expired){
  try{if(await fallbackVisual(post))generated++;}
  catch{
   await database.prepare("UPDATE growth_posts SET delivery_note='Visuel indisponible. Vérifiez l’espace de stockage, puis réessayez.' WHERE id=? AND revision=? AND status='draft'")
    .bind(post.id,post.revision).run();
  }
 }
 if(publish)await remindOwner();
 if(!publish)return {generated,published:0};
 await database.prepare("UPDATE growth_posts SET status='unknown',delivery_note='Vérifiez le canal avant une nouvelle tentative.',revision=revision+1 WHERE status='sending' AND updated_at<?")
  .bind(new Date(now.getTime()-600000).toISOString()).run();
 const available=publisherAvailability();
 const due=(await database.prepare(`SELECT * FROM growth_posts WHERE status='approved' AND scheduled_at<=? AND ${publishableJob} AND (
  (channel='facebook' AND ?=1) OR (channel='google' AND ?=1) OR (channel='instagram' AND ?=1)
 ) ORDER BY scheduled_at LIMIT 2`).bind(timestamp,+available.facebook,+available.google,+available.instagram).all()).results as unknown as GrowthPost[];
 let published=0;
 for(const post of due){
  const claim=await database.prepare(`UPDATE growth_posts SET updated_at=?,status='sending',revision=revision+1
   WHERE id=? AND revision=? AND status='approved' AND ${publishableJob}`)
   .bind(timestamp,post.id,post.revision).run();
  if(!claim.meta.changes)continue;
  try{
   const id=await publishPost({...post,revision:post.revision+1});
   await database.prepare("UPDATE growth_posts SET status='published',remote_id=?,delivery_note='',updated_at=?,revision=revision+1 WHERE id=? AND status='sending' AND revision=?")
    .bind(id,new Date().toISOString(),post.id,post.revision+1).run();
   published++;
  }catch{
   // A network failure can follow a successful post. Require an explicit reconciliation before retrying.
   await database.prepare("UPDATE growth_posts SET status='unknown',delivery_note='Vérifiez la publication sur le canal avant de relancer.',updated_at=?,revision=revision+1 WHERE id=? AND status='sending' AND revision=?")
    .bind(new Date().toISOString(),post.id,post.revision+1).run();
  }
 }
 return {generated,published};
}
