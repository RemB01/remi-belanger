import {timingSafeEqual} from 'node:crypto';
import {syncGrowth} from '../../../../lib/growth-publishing';
import {syncPhotoRequests} from '../../../../lib/social';
export const maxDuration=60;
async function run(r:Request){
 const secret=process.env.CRON_SECRET;
 const actual=Buffer.from(r.headers.get('authorization')||'');
 const expected=Buffer.from('Bearer '+secret);
 if(!secret||actual.length!==expected.length||!timingSafeEqual(actual,expected))return new Response('Unauthorized',{status:401});
 const headers={'Cache-Control':'no-store'};
 try{
  const growth=await syncGrowth({publish:true});
  const existing=await syncPhotoRequests();
  return Response.json({...growth,legacyAlerts:existing.created},{headers});
 }catch{return Response.json({error:'Le suivi automatique n’a pas pu terminer.'},{status:503,headers});}
}
export {run as GET,run as POST};
