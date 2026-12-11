import {getClient} from '../db';
export const MAX_IMAGE_BYTES=1000000;
export function imageType(b:Buffer){
 if(b.subarray(0,3).equals(Buffer.from([255,216,255])))return {mime:'image/jpeg',ext:'jpg'};
 if(b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return {mime:'image/png',ext:'png'};
 if(b.subarray(0,4).toString()==='RIFF'&&b.subarray(8,12).toString()==='WEBP')return {mime:'image/webp',ext:'webp'};
 throw new Error('Photo JPEG, PNG ou WebP requise. Convertissez HEIC avant envoi.');
}
type Meta={kind:string;job_id?:string;expense_id?:string;social_id?:string};
async function store(bytes:Buffer,meta:Meta,type:{mime:string;ext:string}){
 if(bytes.length>MAX_IMAGE_BYTES||bytes.length<12)throw new Error('Image invalide ou supérieure à 1 Mo.');
 const id=crypto.randomUUID();
 const tx=await getClient().transaction('write');
 try{
  const budget=Number(process.env.FREE_MEDIA_BUDGET_BYTES||100000000);if(!Number.isSafeInteger(budget)||budget<1000000)throw new Error('Plafond photo invalide.');
  const used=(await tx.execute('SELECT COALESCE(SUM(size),0) AS bytes FROM media_files')).rows[0];
  if(Number(used.bytes)+bytes.length>budget)throw new Error('Plafond de stockage photo gratuit atteint. Exportez/archivez vos photos avant de poursuivre.');
  await tx.execute({sql:'INSERT INTO media_files (id,created_at,filename,mime,size,kind,job_id,expense_id,social_id) VALUES (?,?,?,?,?,?,?,?,?)',args:[id,new Date().toISOString(),id+'.'+type.ext,type.mime,bytes.length,meta.kind,meta.job_id||null,meta.expense_id||null,meta.social_id||null]});
  await tx.execute({sql:'INSERT INTO media_contents (media_id,data_base64) VALUES (?,?)',args:[id,bytes.toString('base64')]});
  await tx.commit();
 }catch(e){await tx.rollback();throw e;}finally{tx.close();}
 return id;
}
export async function storeImage(bytes:Buffer,meta:Meta){return store(bytes,meta,imageType(bytes));}
// Only server-generated internal templates may use SVG. SVG uploads remain forbidden.
export async function storeTemplate(svg:string,socialId:string){return store(Buffer.from(svg),{kind:'social-template',social_id:socialId},{mime:'image/svg+xml',ext:'svg'});}
