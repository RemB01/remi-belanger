'use client';
import {openNativeSMS,enRouteSMS} from '../../lib/sms';
import {reviewSMS} from '../../lib/growth-content';
import {prepareSMS,type Planning} from '../planning';
import type {Locale} from '../drafts';
export default function SMSActions({phone,name,planning,locale='fr',onNotice,reviewLink}:{phone:string;name:string;planning:Planning;reviewLink?:string|null;locale?:Locale;onNotice?:(s:string)=>void}){
 function open(body:string){try{openNativeSMS(phone,body);}catch(e){onNotice?.(e instanceof Error?e.message:'Numéro invalide.');}}
 const ready=Boolean(phone&&planning.appointment_date&&planning.appointment_time&&planning.site_address&&planning.appointment_status!=='Annulé');
 return <div className="erp-actions sms-quick"><button type="button" disabled={!ready} onClick={()=>open(prepareSMS({...planning,appointment_status:'Confirmé'},locale))}>{locale==='en'?'Ready / Confirm appointment':'Prêt / Confirmer le RDV'}</button><button type="button" disabled={!phone||planning.appointment_status==='Annulé'} onClick={()=>open(enRouteSMS(name,locale))}>{locale==='en'?"I'm on my way":'Je suis en chemin'}</button><button type="button" disabled={!phone} onClick={()=>open(locale==='en'?`Hello ${name.trim().split(/\s+/)[0]}, it’s Rémi Bélanger. Have you had a chance to review the quote? I’m available to go over it. Thanks!`:`Bonjour ${name.trim().split(/\s+/)[0]}, c’est Rémi Bélanger. As-tu eu le temps de regarder la soumission? Je suis disponible pour en discuter. Merci!`)}>{locale==='en'?'Follow up on quote':'Suivi du devis'}</button><button type="button" disabled={!phone||!reviewLink} title={reviewLink?undefined:locale==='en'?'Google review link required':'Lien d’avis Google à configurer'} onClick={()=>{if(reviewLink)open(reviewSMS(name,reviewLink,locale));}}>{locale==='en'?'Request a review':'Demander un avis'}</button>{!phone&&<small>{locale==='en'?'Add the client phone number.':'Ajoutez le numéro du client.'}</small>}</div>;
}
