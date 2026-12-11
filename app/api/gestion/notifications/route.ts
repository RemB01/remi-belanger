import {database} from '../../../../db';
import {isTicOwner} from '../../../tic-auth';
export async function GET(){if(!await isTicOwner())return Response.json({error:'Accès refusé.'},{status:403});const rows=await database.prepare(`SELECT id,message,created_at,'legacy' AS origin FROM notifications WHERE read_at IS NULL
 UNION ALL SELECT p.id,'« '||p.title||' » : '||p.photo_note,p.photo_at,'growth' FROM growth_posts p
 WHERE p.photo_at IS NOT NULL AND p.photo_seen_at IS NULL AND p.asset_id IS NULL AND p.status='draft'
 ORDER BY created_at DESC LIMIT 20`).all();return Response.json({notifications:rows.results},{headers:{'Cache-Control':'private, no-store'}});}
