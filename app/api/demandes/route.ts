import {database} from '../../../db';
import {readText} from '../../../lib/http';
import {validateRequest,prepareDraft,prepareIntakeMail,acknowledgment,acknowledgmentEnglish} from '../../tic-service';
import {sameOrigin} from '../../tic-auth';

const englishErrors:Record<string,string>={
 'Origine non autorisée.':'This request origin is not allowed.',
 'Format non pris en charge.':'Unsupported request format.',
 'Demande trop longue.':'Your enquiry is too long.',
 'Demande refusée.':'The enquiry could not be accepted.',
 'Indique ton nom, un courriel valide et ton projet.':'Please enter your name, a valid email address and a description of the work.',
 'Choisis un univers proposé.':'Please choose one of the listed types of work.',
 'Demande invalide.':'Invalid enquiry.',
 'Plusieurs demandes ont déjà été reçues. Réessaie plus tard.':'Several enquiries have already been received. Please try again later.',
 'La demande n’a pas pu être enregistrée. Réessaie.':'Your enquiry could not be saved. Please try again.'
};
const headers={'Cache-Control':'no-store'};

export async function POST(request:Request){
 const isEnglish=request.headers.get('X-Site-Language')==='en';
 const fail=(message:string,status:number)=>Response.json({
  error:isEnglish?(englishErrors[message]||'Your enquiry could not be saved. Please try again.'):message,
 },{status,headers});
 if(!sameOrigin(request))return fail('Origine non autorisée.',403);
 if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')return fail('Format non pris en charge.',415);

 let raw:string;
 try{raw=await readText(request,28000);}catch{return fail('Demande trop longue.',413);}
 let data:ReturnType<typeof validateRequest>;
 try{data=validateRequest(JSON.parse(raw));}
 catch(error){return fail(error instanceof Error&&!(error instanceof SyntaxError)?error.message:'Demande invalide.',400);}
 const acknowledgmentText=data.locale==='en'?acknowledgmentEnglish:acknowledgment;
 const success=(reference:string,status=200)=>Response.json({reference,acknowledgment:acknowledgmentText},{status,headers});

 try{
  const existing=database.prepare('SELECT id FROM requests WHERE submission_key=?').bind(data.key);
  const previous=await existing.first<{id:string}>();
  if(previous)return success(previous.id);
  const recent=await database.prepare('SELECT COUNT(*) AS total FROM requests WHERE email=? AND created_at>?')
   .bind(data.email,new Date(Date.now()-3600000).toISOString()).first<{total:number}>();
  if((recent?.total||0)>=5)return fail('Plusieurs demandes ont déjà été reçues. Réessaie plus tard.',429);

  const id='RB-'+crypto.randomUUID(),now=new Date().toISOString();
  const mail=prepareIntakeMail(data,id);
  const result=await database.batch([
   database.prepare(`INSERT INTO requests (id,submission_key,created_at,updated_at,name,email,phone,universe,description,sector,status,draft,notes,locale,revision)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,0) ON CONFLICT(submission_key) DO NOTHING`)
    .bind(id,data.key,now,now,data.name,data.email,data.phone,data.universe,data.description,data.sector,'Nouvelle',prepareDraft(data),'',data.locale),
   database.prepare(`INSERT INTO request_events (id,request_id,created_at,action)
    SELECT ?,?,?,'Demande reçue · avis pour la boîte info préparé' WHERE EXISTS(SELECT 1 FROM requests WHERE id=?)`)
    .bind(crypto.randomUUID(),id,now,id),
   database.prepare(`INSERT INTO communications (id,created_at,updated_at,kind,status,locale,recipient,subject,body,project_type,notes,revision)
    SELECT ?,?,?,'Avis de demande du site','À valider',?,?,?,?, 'À préciser','',0 WHERE EXISTS(SELECT 1 FROM requests WHERE id=?)`)
    .bind('intake:'+id,now,now,data.locale,mail.recipient,mail.subject,mail.body,id),
  ]);
  if(result[0].rowsAffected===1)return success(id,201);
  const concurrent=await existing.first<{id:string}>();
  if(concurrent)return success(concurrent.id);
  return fail('La demande n’a pas pu être enregistrée. Réessaie.',503);
 }catch{return fail('La demande n’a pas pu être enregistrée. Réessaie.',503);}
}
