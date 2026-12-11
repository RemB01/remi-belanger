import {ownerEmail} from './identity';
import {createGmailDraft,readRemiMailbox,GmailError} from '../app/gmail-reception';
export {GmailError};
function standardConfigured(){return Boolean(process.env.IMAP_HOST&&process.env.MAIL_USER&&process.env.MAIL_PASSWORD);}
function verifyStandard(){if(!standardConfigured())throw new GmailError(503,'Secours IMAP non configuré.');if(process.env.MAIL_USER?.trim().toLowerCase()!==ownerEmail())throw new GmailError(403,'Le compte IMAP/SMTP doit être la boîte info autorisée.');}
async function connectIMAP(){
 verifyStandard();const {ImapFlow}=await import('imapflow');
 const client=new ImapFlow({host:process.env.IMAP_HOST!,port:Number(process.env.IMAP_PORT||993),secure:true,auth:{user:process.env.MAIL_USER!,pass:process.env.MAIL_PASSWORD!},logger:false,connectionTimeout:10000,socketTimeout:15000});
 await client.connect();return client;
}
async function standardRead(){
 const {simpleParser}=await import('mailparser'),client=await connectIMAP();
 try{const lock=await client.getMailboxLock('INBOX');const inbox=[];
  try{const total=client.mailbox?client.mailbox.exists:0;if(total){for await(const m of client.fetch(Math.max(1,total-9)+':'+total,{envelope:true,size:true,uid:true})){
    const full=m.size&&m.size<=250000?await client.fetchOne(m.seq,{source:true}):false;
    const parsed=full&&full.source?await simpleParser(full.source):null;
    inbox.push({id:String(m.uid),subject:m.envelope?.subject||'',from_:m.envelope?.from?.[0]?.address||'',snippet:(parsed?.text||'Ouvrir dans la messagerie pour le contenu complet.').slice(0,240),body:(parsed?.text||'').slice(0,20000)});
  }}}
  finally{lock.release();}
  const folders=await client.list(),folder=process.env.IMAP_DRAFTS_FOLDER||folders.find(f=>f.specialUse==='\\Drafts')?.path,drafts=[];
  if(folder){const draftLock=await client.getMailboxLock(folder);try{const total=client.mailbox?client.mailbox.exists:0;if(total){for await(const m of client.fetch(Math.max(1,total-19)+':'+total,{envelope:true,uid:true})){drafts.push({id:String(m.uid),draft_id:'imap-'+m.uid,subject:m.envelope?.subject||'',to:m.envelope?.to?.map(v=>v.address||'')||[],snippet:''});}}}finally{draftLock.release();}}
  return {status:'success',transport:'imap',mailbox:ownerEmail(),checkedAt:new Date().toISOString(),inbox:inbox.reverse(),drafts:drafts.reverse()};
 }finally{await client.logout().catch(()=>{});}
}
async function standardDraft(doc:{recipient:string;subject:string;body:string}){
 if(!/^[^\s@<>\r\n]+@[^\s@<>\r\n]+\.[^\s@<>\r\n]+$/.test(doc.recipient)||/[\r\n]/.test(doc.subject))throw new GmailError(400,'Adresse ou objet invalide.');
 const {default:nodemailer}=await import('nodemailer');
 const message=await nodemailer.createTransport({streamTransport:true,buffer:true,newline:'windows'}).sendMail({from:ownerEmail(),to:doc.recipient,subject:doc.subject,text:doc.body});
 const client=await connectIMAP();try{const folders=await client.list(),drafts=process.env.IMAP_DRAFTS_FOLDER||folders.find(f=>f.specialUse==='\\Drafts')?.path;if(!drafts)throw new GmailError(503,'Configurer IMAP_DRAFTS_FOLDER pour enregistrer les brouillons.');
 const result=await client.append(drafts,message.message as Buffer,['\\Draft']);return {id:'imap-'+(result?String(result.uid||Date.now()):Date.now())};
 }finally{await client.logout().catch(()=>{});}
}
export async function readMailbox(){
 if(process.env.MAIL_MODE==='imap')return standardRead();
 try{return await readRemiMailbox();}catch(e){if(standardConfigured())return standardRead();throw e;}
}
export async function createDraft(doc:{recipient:string;subject:string;body:string}){
 if(process.env.MAIL_MODE==='imap')return standardDraft(doc);
 // Never create a second draft after an uncertain provider failure.
 try{return await createGmailDraft(doc);}catch(e){if(e instanceof GmailError&&[401,403].includes(e.status)&&standardConfigured())return standardDraft(doc);throw e;}
}
export async function sendPhotoEmail(subject:string,text:string){
 verifyStandard();if(!process.env.SMTP_HOST)throw new GmailError(503,'SMTP_HOST requis pour les alertes courriel.');
 const {default:nodemailer}=await import('nodemailer'),port=Number(process.env.SMTP_PORT||465);
 if(![465,587].includes(port))throw new GmailError(400,'SMTP : port TLS 465 ou STARTTLS 587 requis.');
 const transport=nodemailer.createTransport({host:process.env.SMTP_HOST,port,secure:port===465,requireTLS:true,auth:{user:process.env.MAIL_USER,pass:process.env.MAIL_PASSWORD},connectionTimeout:10000,socketTimeout:15000,logger:false});
 return transport.sendMail({from:ownerEmail(),to:ownerEmail(),subject,text});
}
