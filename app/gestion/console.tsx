'use client';
import {ui} from '../dashboard-i18n';
import {useCallback,useEffect,useState} from 'react';
import {ArrowLeft, Inbox} from 'lucide-react';
import {ConsoleNavigation,titleFor,type ConsolePaths} from './console-navigation';
import Overview from './overview';
import {pages,type Destination} from './console-views';
import PhotoAlerts from './photo-alerts';
import GrowthPanel from './growth-panel';
const growthViews=['Réseaux Sociaux','Prospection & Partenaires','Campagnes 0 $','Pilotage'] as const;
const growthView=(value:string):value is typeof growthViews[number]=>growthViews.some(view=>view===value);
import SMSActions from './sms-actions';
import ERPPanel, {GPS} from './erp-panel';
import {signOut} from 'next-auth/react';
import CommunicationsPanel from './communications-panel';
import PlanningPanel from './planning-panel';
import {type Planning,appointmentLabel,sectorKey} from '../planning';
import {downloadText,requestsCSV} from '../exports.mjs';
import PresentationKit from './presentation-kit';
import {prepareDocument,type Locale} from '../drafts';
import AssistantsPanel from './assistants-panel';
import {statuses} from '../tic-service';
type Dossier=Planning & {locale:string;id:string;created_at:string;name:string;email:string;phone:string;universe:string;description:string;sector:string;status:string;draft:string;notes:string;revision:number;hidden:number};
type Props={locale?:Locale;reviewLink?:string|null;initialView?:Destination;paths?:ConsolePaths;preview?:boolean};
export default function Console({locale='fr',reviewLink=null,initialView='overview',paths,preview=false}:Props){
 const en=locale==='en';
 const t=useCallback((value:string)=>ui(value,locale),[locale]);
 const [items,setItems]=useState<Dossier[]>([]);
 const [selected,setSelected]=useState<Dossier|null>(null);
 const [filter,setFilter]=useState('Toutes');
 const [query,setQuery]=useState('');
 const [message,setMessage]=useState(t('Chargement…'));
 const [loaded,setLoaded]=useState(false);
 const [busy,setBusy]=useState(false);
 const [destination,setDestination]=useState(initialView);
 const [archives,setArchives]=useState(false);
 const view=pages[destination];
 const home=en?'/en':'/';
 const urls=paths??{site:home,language:en?'/gestion':'/en/gestion',revision:en?'/en/revision':'/revision',help:en?'/en/gestion/aide':'/gestion/aide'};

 useEffect(()=>{document.documentElement.lang=en?'en-CA':'fr-CA';},[en]);
 const refresh=useCallback(async(signal?:AbortSignal)=>{
  try{
   const response=await fetch('/api/gestion/demandes'+(archives?'?archives=1':''),{cache:'no-store',signal});
   const data=await response.json() as {error?:string;requests:Dossier[]};
   if(!response.ok)throw new Error(data.error);
   setItems(data.requests);
   setLoaded(true);
   setMessage('');
  }catch(error){
   if(signal?.aborted)return;
   setMessage(error instanceof Error?t(error.message):t('Chargement impossible.'));
  }
 },[archives,t]);
 useEffect(()=>{
  const controller=new AbortController();
  void refresh(controller.signal);
  return ()=>controller.abort();
 },[refresh]);

 function navigate(next:Destination, nextFilter?:string){
  if(next!=='enquiries'&&archives){
   setArchives(false);
   setItems([]);
   setSelected(null);
   setLoaded(false);
  }
  if(nextFilter!==undefined){setFilter(nextFilter);setQuery('');}
  setDestination(next);
  const url=new URL(window.location.href);
  if(next==='overview')url.searchParams.delete('view');
  else url.searchParams.set('view',next);
  window.history.replaceState(null,'',url);
  window.scrollTo({top:0,behavior:'instant'});
 }

 function openRequest(id:string){
  const item=items.find(row=>row.id===id);
  if(!item)return;
  setSelected({...item});
  setMessage('');
  navigate('enquiries');
 }

 async function save(hide?:number){if(!selected)return;setBusy(true);try{const r=await fetch('/api/gestion/demandes'+(archives?'?archives=1':''),{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({...selected,hidden:hide??selected.hidden})}),data=await r.json() as {error?:string;revision:number;hidden:number};if(!r.ok)throw new Error(data.error);setSelected(hide!==undefined?null:{...selected,revision:data.revision});await refresh();setMessage(t("Suivi et planning enregistrés. Aucun courriel ni SMS envoyé."));}catch(e){setMessage(e instanceof Error?t(e.message):t("Enregistrement impossible."));}finally{setBusy(false);}}
 const agenda=items.filter(x=>x.appointment_date&&x.appointment_status!=='Annulé');
 const adjacent=(x:Dossier)=>{const key=sectorKey(x.site_address,x.sector);return key&&agenda.some(y=>x.id!==y.id&&y.appointment_date===x.appointment_date&&sectorKey(y.site_address,y.sector)===key);};
 const list=items.filter(x=>(filter==='Toutes'||x.status===filter)&&[x.name,x.email,x.description,x.sector].join(' ').toLowerCase().includes(query.toLowerCase()));
 return <ConsoleNavigation locale={locale} view={view} navigate={navigate} newCount={archives?0:items.filter(item=>item.status==='Nouvelle').length}
  paths={urls} signOut={()=>{void signOut({callbackUrl:home});}} preview={preview}>
  <PhotoAlerts locale={locale}/>
  {view==='Vue d’ensemble'&&<Overview locale={locale} items={items} agenda={agenda} ready={loaded} navigate={navigate} open={openRequest} translate={t}/>}
  {view!=='Vue d’ensemble'&&<div className="rb-section-title"><h1>{titleFor(view,locale)}</h1></div>}
  {(view==='Réception'||view==='Agenda'||view==='Vue d’ensemble')&&message&&<p className="tic-status" role="status">{message}</p>}
  {['Chantiers','Équipe','Finances'].includes(view)&&<ERPPanel key={destination} section={view} locale={locale} reviewLink={reviewLink} initialEntity={destination==='factures'?'invoices':undefined} concise/>}
  {growthView(view)&&<GrowthPanel key={view} section={view} locale={locale}/>}
 {view==='Présentation'&&<PresentationKit locale={locale}/>}{['Courriels','Soumissions','À valider'].includes(view)&&<CommunicationsPanel mode={view} locale={locale}/>} {view==='Assistants'&&<AssistantsPanel locale={locale}/>} {view==='Agenda'&&<section className="tic-agenda"><div className="tic-tools"><div><h2>{t("Agenda des interventions")}</h2><p>{t("Heure du Québec · Rendez-vous enregistrés, classés par date.")}</p></div><button onClick={()=>void refresh()}>{t("Actualiser l’agenda")}</button></div><div className="tic-agenda-list">{agenda.sort((a,b)=>(a.appointment_date+a.appointment_time).localeCompare(b.appointment_date+b.appointment_time)).map(x=><article key={x.id}><button onClick={()=>openRequest(x.id)}><strong>{appointmentLabel(x.appointment_date,x.appointment_time,locale)}</strong><span>{x.name} · {x.appointment_duration} {t("min ·")}{t(x.appointment_status)}</span><span>{x.site_address||t("Adresse à préciser")}</span>{adjacent(x)&&<span className="growth-badge">{locale==='fr'?'Même secteur — Zéro détour':'Same area — No detour'}</span>}</button><GPS address={x.site_address} locale={locale}/><SMSActions reviewLink={reviewLink} phone={x.sms_phone||x.phone} name={x.name} planning={x} locale={x.locale==='en'?'en':'fr'} onNotice={setMessage}/></article>)}{!items.some(x=>x.appointment_date&&x.appointment_status!=='Annulé')&&<p>{t("Aucun rendez-vous planifié. Ouvrez une demande pour ajouter une date, une heure et une adresse.")}</p>}</div><p className="tic-hint">{t("Les rendez-vous annulés restent dans leur dossier. Ouvrez un dossier pour préparer une confirmation ou un rappel SMS.")}</p></section>}<div className="tic-workspace rb-reception" hidden={view!=='Réception'} data-has-selection={Boolean(selected)}><section className="tic-inbox"><div className="tic-tools"><h2>{archives?t("Archives"):t("Réception des demandes")}</h2><div className="tic-detail-actions"><button onClick={()=>void refresh()}>{t("Actualiser")}</button><button onClick={()=>{downloadText(requestsCSV(list,locale),archives?'RB-demandes-archivees.csv':'RB-demandes.csv','text/csv;charset=utf-8');setMessage(t("Export des demandes affichées uniquement (jusqu’à 250 dossiers). Conserve ce fichier privé."));}}>{t("Exporter les demandes affichées")}</button></div></div><button className="tic-archive" onClick={()=>{setSelected(null);setLoaded(false);setArchives(!archives);}}>{archives?t("Revenir aux demandes"):t("Consulter les archives")}</button><label htmlFor="search">{t("Rechercher une demande")}</label><input id="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={t("Nom, secteur ou projet")}/><label htmlFor="filter">{t("État du dossier")}</label><select id="filter" value={filter} onChange={e=>setFilter(e.target.value)}>{['Toutes',...statuses].map(x=><option key={x} value={x}>{t(x)}</option>)}</select><div className="tic-list">{list.map(x=><button key={x.id} className={selected?.id===x.id?'active':''} onClick={()=>{setSelected({...x});setMessage('');}}><span className="tic-list-top"><strong>{x.name}</strong><small>{new Date(x.created_at).toLocaleDateString(locale==='en'?'en-CA':'fr-CA')}</small></span><span>{t(x.universe)||t("Univers à préciser")} · {x.sector||t("Secteur à préciser")}</span><small>{t(x.status)}</small></button>)}</div>{loaded&&!list.length&&<p>{t(items.length?"Aucune demande pour ce filtre.":"Aucune demande reçue pour le moment.")}</p>}</section><section className="tic-detail" aria-label={t("Dossier sélectionné")}>{selected?<><button className="rb-reception-back" type="button" onClick={()=>{setSelected(null);window.scrollTo({top:0,behavior:'instant'});}}><ArrowLeft size={17}/>{en?'Back to enquiries':'Retour aux demandes'}</button><p className="tic-reference">{selected.id}</p><h2>{selected.name}</h2><p>{selected.email}{selected.phone?' · '+selected.phone:''}</p><div className="tic-project"><h3>{t("Le projet")}</h3><p>{selected.description}</p><p>{t(selected.universe)||t("Univers à préciser")} · {selected.sector||t("Secteur à préciser")}</p></div><label htmlFor="client-language">{t("Langue du client")}</label><select id="client-language" value={selected.locale} onChange={e=>setSelected({...selected,locale:e.target.value})}><option value="">{t("À confirmer avec le client")}</option><option value="fr">{t("Français")}</option><option value="en">{t("English")}</option></select><p className="tic-hint">{t("La langue du client est indépendante de celle du tableau de bord. Pour les anciens dossiers, confirme-la avant de préparer un nouveau texte.")}</p><label htmlFor="status">{t("Prise en charge")}</label><select id="status" value={selected.status} onChange={e=>setSelected({...selected,status:e.target.value})}>{statuses.map(x=><option key={x} value={x}>{t(x)}</option>)}</select><PlanningPanel reviewLink={reviewLink} locale={locale} clientLocale={selected.locale} dossierId={selected.id} revision={selected.revision} sector={selected.sector} onSectorChange={sector=>setSelected({...selected,sector})} clientName={selected.name} value={selected} onChange={p=>setSelected({...selected,...p})} clientPhone={selected.phone} onNotice={setMessage}/><h3>{t("Préparer une réponse")}</h3><div className="tic-detail-actions">{(['reply','clarify','followup'] as const).map(kind=><button key={kind} disabled={!selected.locale} onClick={()=>{setSelected({...selected,draft:prepareDocument(kind,selected.locale as Locale,selected.name)});setMessage(t("Modèle préparé dans la langue du client. Relis-le puis enregistre le suivi."));}}>{kind==='reply'?t("Réponse"):kind==='clarify'?t("Précisions"):t("Relance")}</button>)}</div><label htmlFor="draft">{t("Réponse à valider")}</label><textarea id="draft" rows={12} value={selected.draft} onChange={e=>setSelected({...selected,draft:e.target.value})}/><p className="tic-hint">{t("Relisez et adaptez la réponse avant de la transmettre. Elle reste un brouillon.")}</p><label htmlFor="notes">{t("Notes internes")}</label><textarea id="notes" rows={4} value={selected.notes} onChange={e=>setSelected({...selected,notes:e.target.value})}/><div className="tic-detail-actions"><button className="btn" onClick={()=>save()} disabled={busy}>{busy?t("Enregistrement…"):t("Enregistrer le suivi")}</button><button onClick={async()=>{try{await navigator.clipboard.writeText(selected.draft);setMessage(t("Brouillon copié. Aucun message envoyé."));}catch{setMessage(t("Sélectionnez le texte du brouillon pour le copier."));}}}>{t("Copier la réponse")}</button><button onClick={()=>save(archives?0:1)} disabled={busy}>{archives?t("Restaurer le dossier"):t("Archiver et masquer")}</button></div></>:<div className="tic-empty"><Inbox size={25} strokeWidth={1.6}/><h2>{en?'Choose an enquiry':'Choisis une demande'}</h2><p>{en?'Open an enquiry to see the project and plan the next step.':'Ouvre un dossier pour voir le projet et préparer la suite.'}</p></div>}</section></div>
 </ConsoleNavigation>;
}
