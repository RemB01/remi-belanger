import {readLimited} from '../../../../lib/http';
import {isTicOwner,sameOrigin} from '../../../tic-auth';
import {database} from '../../../../db';
import {storeImage} from '../../../../lib/uploads';
export async function POST(r:Request){
 if(!await isTicOwner()||!sameOrigin(r))return Response.json({error:'Accès refusé.'},{status:403});
 try{if(Number(r.headers.get('content-length')||0)>1500000)throw new Error('Photo trop volumineuse.');const bytes=await readLimited(r,1500000);const f=await new Response(bytes,{headers:{'Content-Type':r.headers.get('content-type')||''}}).formData(),file=f.get('file');if(!(file instanceof File)||file.size>1000000)throw new Error('Photo requise, maximum 1 Mo.');
 const kind=String(f.get('kind')||'');if(!['avant','après','reçu','social'].includes(kind))throw new Error('Catégorie invalide.');
 const meta:{kind:string;job_id?:string;expense_id?:string;social_id?:string}={kind};
 const field=kind==='reçu'?'expense_id':kind==='social'?'social_id':'job_id',table=kind==='reçu'?'expenses':kind==='social'?'social_posts':'jobs',id=String(f.get('parent_id')||'');
 if(!await database.prepare('SELECT id FROM '+table+' WHERE id=?').bind(id).first())throw new Error('Enregistrez le dossier avant la photo.');meta[field]=id;
 const mediaId=await storeImage(Buffer.from(await file.arrayBuffer()),meta);
 if(kind==='social')await database.prepare("UPDATE social_posts SET image_id=?,status='À valider',updated_at=?,revision=revision+1 WHERE id=?").bind(mediaId,new Date().toISOString(),id).run();
 if(kind==='avant'||kind==='après')await database.prepare('INSERT INTO job_events (id,job_id,created_at,action) VALUES (?,?,?,?)').bind(crypto.randomUUID(),id,new Date().toISOString(),'Photo '+kind+' ajoutée').run();
 return Response.json({ok:true,id:mediaId});
 }catch(e){return Response.json({error:e instanceof Error?e.message:'Upload impossible.'},{status:400});}
}
