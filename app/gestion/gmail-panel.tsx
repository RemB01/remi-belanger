'use client';
import {useState} from 'react';
import type {Locale} from '../drafts';
type MailRow={id?:string;message_id?:string;draft_id?:string;subject?:string;snippet?:string;body?:string;from_?:string;to?:string[];display_url?:string;email_ts?:string};
const mailboxURL='https://mail.google.com/mail/u/?authuser=info.remibelanger%40gmail.com';
function safeMailURL(url:unknown){if(typeof url!=='string')return mailboxURL;try{const u=new URL(url);if(u.origin==='https://mail.google.com')return u.href;}catch{}return mailboxURL;}
export default function GmailPanel({locale='fr',onReply}:{locale?:Locale;onReply?:(email:string,subject:string)=>void}){
 const t=(fr:string,en:string)=>locale==='en'?en:fr;
 const [inbox,setInbox]=useState<MailRow[]>([]),[drafts,setDrafts]=useState<MailRow[]>([]),[busy,setBusy]=useState(false),[checked,setChecked]=useState(''),[error,setError]=useState(''),[reconnect,setReconnect]=useState(''),[stale,setStale]=useState(false),[transport,setTransport]=useState('gmail');
 async function refresh(){
  setBusy(true);setError('');setReconnect('');
  try{
   const response=await fetch('/api/gestion/gmail',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'read'})});const r=await response.json();
   if(!response.ok||r.status!=='success'){
    if(r.status==='account_mismatch'){setInbox([]);setDrafts([]);setChecked('');setStale(false);throw new Error(t('Sélectionne la connexion Gmail de Rémi : info.remibelanger@gmail.com.','Select Rémi’s Gmail connection: info.remibelanger@gmail.com.'));}
    if(r.status==='reauthentication_required'&&typeof r.reconnectHref==='string'&&r.reconnectHref.startsWith('/connexion?'))setReconnect(r.reconnectHref);
    throw new Error(t('La connexion Gmail ne permet pas la lecture pour le moment. Les dossiers du site restent disponibles.','Gmail cannot be read right now. The website records remain available.'));
   }
   setTransport(r.transport||'gmail');const a={emails:r.inbox},b={drafts:r.drafts};let partial=false;
   if(Array.isArray(a?.emails))setInbox(a.emails);else partial=true;
   if(Array.isArray(b?.drafts))setDrafts(b.drafts);else partial=true;
   setStale(partial);if(partial)setError(t('Une partie de Gmail n’a pas pu être actualisée. Les anciennes données peuvent encore être affichées.','Part of Gmail could not be refreshed. Previously loaded data may still be displayed.'));else setChecked(r.checkedAt);
  }catch(e){setStale(true);setError(e instanceof Error?e.message:t('Lecture impossible.','Could not read Gmail.'));}finally{setBusy(false);}
 }
 return <section className="rb-gmail" aria-labelledby="rb-gmail-title"><div className="tic-tools"><div><h3 id="rb-gmail-title">{t('La boîte de Rémi','Rémi’s mailbox')}</h3><p>info.remibelanger@gmail.com</p></div><button disabled={busy} onClick={refresh}>{busy?t('Lecture…','Reading…'):t('Afficher / actualiser Gmail','Show / refresh Gmail')}</button></div>
 <p>{t('Les réponses préparées par l’assistant se relisent dans les brouillons Gmail. Rémi garde le contrôle de chaque envoi.','Replies prepared by the assistant can be reviewed in Gmail drafts. Rémi controls every send.')}</p>
 <div className="tic-detail-actions"><a className="tic-gps" href={mailboxURL+'#inbox'} target="_blank" rel="noopener noreferrer">{t('Ouvrir sa boîte Gmail','Open his Gmail inbox')}</a><a className="tic-gps" href={mailboxURL+'#drafts'} target="_blank" rel="noopener noreferrer">{t('Relire les brouillons dans Gmail','Review drafts in Gmail')}</a></div>
 {transport==='imap'&&<p>{t('Lecture IMAP de secours. Les brouillons se relisent dans votre messagerie habituelle.','Backup IMAP connection. Review drafts in your usual mail app.')}</p>}{checked&&<p className="tic-hint">{stale?t('Données précédentes — lecture incomplète.','Previous data — incomplete refresh.'):t('Dernière lecture : ','Last read: ')+new Date(checked).toLocaleString(locale==='en'?'en-CA':'fr-CA',{timeZone:'America/Toronto'})}</p>}
 {error&&<p role="alert">{error}</p>}{reconnect&&<a href={reconnect} target="_top">{t('Reconnecter Gmail','Reconnect Gmail')}</a>}
 {checked&&<div className="rb-workbook-grid"><div><h4>{t('Courriels reçus — 10 derniers','Inbox — latest 10')}</h4>{inbox.map((x,i)=><article className="rb-mail-card" key={x.id||i}><strong>{x.subject||t('Sans objet','No subject')}</strong><p>{x.from_}</p><p>{x.snippet}</p>{x.body&&<details><summary>{t('Lire le courriel','Read email')}</summary><pre style={{whiteSpace:'pre-wrap',font:'inherit',overflowWrap:'anywhere'}}>{x.body}</pre></details>}{onReply&&<button onClick={()=>{const email=x.from_?.match(/<([^<>]+)>/)?.[1]||x.from_||'';onReply(email,'Re: '+(x.subject||''));}}>{t('Préparer une réponse','Prepare a reply')}</button>}<a href={safeMailURL(x.display_url)} target="_blank" rel="noopener noreferrer">{t('Lire dans Gmail','Read in Gmail')}</a></article>)}{!inbox.length&&<p>{t('Aucun courriel dans cette recherche.','No messages in this search.')}</p>}</div><div><h4>{t('Brouillons Gmail — 20 derniers','Gmail drafts — latest 20')}</h4>{drafts.map((x,i)=><article className="rb-mail-card" key={x.draft_id||i}><strong>{x.subject||t('Sans objet','No subject')}</strong><p>{x.to?.length?x.to.join(', '):t('Modèle sans destinataire','Template without a recipient')}</p><p>{x.snippet}</p></article>)}{!drafts.length&&<p>{t('Aucun brouillon Gmail.','No Gmail drafts.')}</p>}</div></div>}
 <p className="tic-hint">{t('Lecture de Gmail uniquement. Les documents enregistrés ci-dessous restent des dossiers distincts ; aucun courriel ne part depuis cette vue.','This view only reads Gmail. The saved documents below remain separate records; this view does not send emails.')}</p></section>;
}
