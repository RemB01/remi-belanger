import {isTicOwner} from '../../../../tic-auth';
import {database} from '../../../../../db';
export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){
 if(!await isTicOwner())return new Response('Accès refusé',{status:403});
 const {id}=await params;const m=await database.prepare('SELECT m.mime,c.data_base64 FROM media_files m JOIN media_contents c ON c.media_id=m.id WHERE m.id=?').bind(id).first<{mime:string;data_base64:string}>();
 if(!m)return new Response('Image absente. Pour les anciennes photos sur disque, exécuter npm run media:migrate.',{status:404});
 return new Response(Buffer.from(m.data_base64,'base64'),{headers:{'Content-Type':m.mime,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; sandbox",'Content-Disposition':'inline'}});
}
export async function DELETE(r:Request,{params}:{params:Promise<{id:string}>}){
 const {sameOrigin}=await import('../../../../tic-auth');
 if(!await isTicOwner()||!sameOrigin(r))return Response.json({error:'Accès refusé.'},{status:403});
 const {id}=await params;
 await database.batch([
  database.prepare('UPDATE social_posts SET image_id=NULL,updated_at=?,revision=revision+1 WHERE image_id=?').bind(new Date().toISOString(),id),
  database.prepare(`UPDATE growth_posts SET asset_id=NULL,visual='',status=CASE WHEN status='approved' THEN 'draft' ELSE status END,
   updated_at=?,revision=revision+1 WHERE asset_id=? AND status<>'sending'`).bind(new Date().toISOString(),id),
  database.prepare("DELETE FROM media_contents WHERE media_id=? AND NOT EXISTS (SELECT 1 FROM growth_posts WHERE asset_id=? AND status='sending')").bind(id,id),
  database.prepare("DELETE FROM media_files WHERE id=? AND NOT EXISTS (SELECT 1 FROM growth_posts WHERE asset_id=? AND status='sending')").bind(id,id),
 ]);
 return Response.json({ok:true});
}
