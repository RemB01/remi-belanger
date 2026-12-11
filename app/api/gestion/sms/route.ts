import {isTicOwner,sameOrigin} from '../../../tic-auth';
import {readText} from '../../../../lib/http';
import {nativeSMSLink} from '../../../../lib/sms';
/** Optional link generator only. Never sends, queues or bills an SMS. */
export async function POST(r:Request){
 if(!await isTicOwner()||!sameOrigin(r))return Response.json({error:'Accès refusé.'},{status:403});
 try{const d=JSON.parse(await readText(r,8000));if(typeof d.to!=='string'||typeof d.body!=='string')throw new Error('Numéro et texte requis.');
 return Response.json({status:'prepared',ios:nativeSMSLink(d.to,d.body,'ios'),android:nativeSMSLink(d.to,d.body,'android'),message:'Ouvrez Messages sur le téléphone. Aucun SMS envoyé par le serveur.'},{headers:{'Cache-Control':'private, no-store'}});
 }catch(e){return Response.json({error:e instanceof Error?e.message:'Lien invalide.'},{status:400});}
}
