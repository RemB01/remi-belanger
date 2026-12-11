import {readText} from '../../../../lib/http';
import {isTicOwner,sameOrigin} from '../../../tic-auth';
import {readMailbox as readRemiMailbox,createDraft as createGmailDraft,GmailError} from '../../../../lib/mail';
import {database} from '../../../../db';
import {type Communication} from '../../../communications';
const headers={'Cache-Control':'private, no-store'};
export async function POST(request:Request){
 if(!await isTicOwner()||!sameOrigin(request))return Response.json({error:'Accès refusé.'},{status:403,headers});
 try{
  const raw=await readText(request,2000);if(raw.length>2000)throw new GmailError(400,'Requête trop longue.');
  const data=JSON.parse(raw);
  if(data.action==='read')return Response.json(await readRemiMailbox(),{headers});
  if(data.action!=='draft'||typeof data.id!=='string'||!Number.isInteger(data.revision))throw new GmailError(400,'Action invalide.');
  const doc=await database.prepare("SELECT * FROM communications WHERE id=? AND revision=? AND status='Approuvé' AND kind!='Courriel reçu'").bind(data.id,data.revision).first<Communication>();
  if(!doc)throw new GmailError(409,'Enregistrez et approuvez cette version avant de créer le brouillon Gmail.');
  const key=doc.id+':'+doc.revision;
  const previous=await database.prepare('SELECT * FROM gmail_drafts WHERE id=?').bind(key).first<{gmail_id:string|null}>();
  if(previous)return Response.json({status:'success',id:previous.gmail_id,message:previous.gmail_id?'Brouillon déjà créé dans Gmail.':'Création déjà tentée. Vérifiez Gmail avant toute nouvelle version.'},{headers});
  await database.prepare("INSERT INTO gmail_drafts (id,communication_id,revision,status,created_at) VALUES (?,?,?,'pending',?)").bind(key,doc.id,doc.revision,new Date().toISOString()).run();
  const draft=await createGmailDraft(doc);
  await database.prepare("UPDATE gmail_drafts SET gmail_id=?,status='created' WHERE id=?").bind(draft.id,key).run();
  return Response.json({status:'success',id:draft.id,message:'Brouillon créé dans votre boîte. Relisez-le dans votre messagerie avant de l’envoyer.'},{headers});
 }catch(e){const status=e instanceof GmailError?e.status:502;return Response.json({status:status===401?'reauthentication_required':'error',error:e instanceof GmailError?e.message:'Gmail n’a pas abouti. Vérifiez les brouillons Gmail avant de recommencer.',reconnectHref:'/connexion?callbackUrl=%2Fgestion'},{status,headers});}
}
