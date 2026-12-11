import { database } from '../db';
import { ownerEmail } from '../lib/identity';
import { seal, unseal } from '../lib/secrets';
export const remiMailbox = () => (process.env.GMAIL_MAILBOX || ownerEmail()).toLowerCase();
export class GmailError extends Error { constructor(public status: number, message: string) { super(message); } }
let refreshing: Promise<string> | undefined;
async function token() {
 const a = await database.prepare('SELECT * FROM oauth_accounts WHERE email=?').bind(ownerEmail()).first<{access_token:string;refresh_token:string|null;expires_at:number}>();
 if (!a) throw new GmailError(401,'Reconnectez Google pour autoriser Gmail.');
 if(a.expires_at > Date.now()/1000+60) return unseal(a.access_token);
 if(!a.refresh_token) throw new GmailError(401,'Reconnectez Google pour renouveler Gmail.');
 if(!refreshing) refreshing=(async()=>{
  const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({client_id:process.env.GOOGLE_CLIENT_ID||'',client_secret:process.env.GOOGLE_CLIENT_SECRET||'',refresh_token:unseal(a.refresh_token!),grant_type:'refresh_token'}),signal:AbortSignal.timeout(15000)});
  if(!r.ok) throw new GmailError(401,'Autorisation Google expirée. Reconnectez-vous.');
  const d=await r.json();
  await database.prepare('UPDATE oauth_accounts SET access_token=?,expires_at=?,updated_at=? WHERE email=?').bind(seal(d.access_token),Math.floor(Date.now()/1000)+d.expires_in,new Date().toISOString(),ownerEmail()).run();
  return d.access_token as string;
 })().finally(()=>{refreshing=undefined;});
 return refreshing;
}
async function gmail(path:string,init:RequestInit={}) {
 const access=await token();
 const r=await fetch('https://gmail.googleapis.com/gmail/v1/users/me/'+path,{...init,headers:{Authorization:'Bearer '+access,'Content-Type':'application/json'},cache:'no-store',signal:AbortSignal.timeout(20000)});
 if(!r.ok) throw new GmailError(r.status===401||r.status===403?401:502,'Gmail indisponible ou autorisation insuffisante. Reconnectez Google si nécessaire.');
 return r.json();
}
async function verifyMailbox(){const profile=await gmail('profile');if(profile.emailAddress?.toLowerCase()!==remiMailbox()) throw new GmailError(403,'Le compte Google connecté ne correspond pas à la boîte info configurée.');}
type Part={mimeType?:string;body?:{data?:string};parts?:Part[]};
type Message={id:string;snippet:string;payload?:Part & {headers?:{name:string;value:string}[]}};
function plainText(p?:Part):string{if(!p)return '';if(p.mimeType==='text/plain'&&p.body?.data)return Buffer.from(p.body.data,'base64url').toString('utf8');return (p.parts||[]).map(plainText).filter(Boolean).join('\n');}
function mailRow(m:Message){const h=(n:string)=>m.payload?.headers?.find(x=>x.name.toLowerCase()===n)?.value||'';return {id:m.id,subject:h('subject'),snippet:m.snippet,body:plainText(m.payload).slice(0,20000),from_:h('from'),to:[h('to')],display_url:'https://mail.google.com/mail/u/?authuser='+encodeURIComponent(remiMailbox())+'#inbox/'+m.id};}
export async function readRemiMailbox(){
 await verifyMailbox();
 const [inbox,drafts]=await Promise.all([gmail('messages?maxResults=10&q='+encodeURIComponent('in:inbox -in:spam -in:trash')),gmail('drafts?maxResults=20')]);
 const emails=await Promise.all((inbox.messages||[]).map(async(m:{id:string})=>mailRow(await gmail('messages/'+encodeURIComponent(m.id)+'?format=full'))));
 const rows=await Promise.all((drafts.drafts||[]).map(async(d:{id:string})=>{const m=await gmail('drafts/'+encodeURIComponent(d.id)+'?format=full');return {...mailRow(m.message),draft_id:d.id};}));
 return {status:'success',mailbox:remiMailbox(),checkedAt:new Date().toISOString(),inbox:emails,drafts:rows};
}
export async function createGmailDraft(doc:{recipient:string;subject:string;body:string}){
 await verifyMailbox();
 if(!/^[^\s@<>\r\n]+@[^\s@<>\r\n]+\.[^\s@<>\r\n]+$/.test(doc.recipient)||/[\r\n]/.test(doc.subject))throw new GmailError(400,'Destinataire ou objet invalide.');
 const mime=['From: '+remiMailbox(),'To: '+doc.recipient,'Subject: =?UTF-8?B?'+Buffer.from(doc.subject).toString('base64')+'?=','MIME-Version: 1.0','Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64','',Buffer.from(doc.body).toString('base64').match(/.{1,76}/g)?.join('\r\n')||''].join('\r\n');
 return gmail('drafts',{method:'POST',body:JSON.stringify({message:{raw:Buffer.from(mime).toString('base64url')}})});
}
