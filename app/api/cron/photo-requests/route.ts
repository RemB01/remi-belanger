import {timingSafeEqual} from 'node:crypto';
import {syncPhotoRequests} from '../../../../lib/social';
export const maxDuration=30;
async function handler(r:Request){
 const expected='Bearer '+(process.env.CRON_SECRET||''),actual=r.headers.get('authorization')||'';
 if(!process.env.CRON_SECRET||Buffer.byteLength(actual)!==Buffer.byteLength(expected)||!timingSafeEqual(Buffer.from(actual),Buffer.from(expected)))return new Response('Unauthorized',{status:401});
 try{return Response.json(await syncPhotoRequests(),{headers:{'Cache-Control':'no-store'}});}catch{return Response.json({error:'Alertes non actualisées.'},{status:503});}
}
export {handler as GET,handler as POST};
