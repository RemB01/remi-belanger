/* eslint-disable @next/next/no-img-element -- Private images use the dashboard session cookie. */
'use client';
import {useEffect,useState} from 'react';
import type {Locale} from '../drafts';
import type {GrowthPost} from '../../lib/growth-store';
import {campaignDraft,englishPosts,localClock,neighbourhoodDraft,nextRelance,pipeline,pools,prospectDraft,referralSMS,reviewSMS,roadmap,services,type Pool} from '../../lib/growth-content';
import {serviceProfiles} from '../../public/rb-services.mjs';
import {openNativeSMS} from '../../lib/sms';
import {compressPhoto} from '../../lib/photo-client';
import ERPPanel from './erp-panel';

type Prospect={id:string;revision:number;pool:Pool;name:string;sector:string;email:string;phone:string;source:string;eligible:number;closed:number;first_day:string|null;third_day:string|null;seventh_day:string|null};
type Lead={id:string;name:string;sector:string;stage:number;revision:number|null;job_id:string|null};
type Job={id:string;title:string;sector:string;address:string;status:string};
type Closure={job_id:string;title:string;name:string;locale:Locale;phone:string;referral_code:string;review_sent_at:string|null;referral_sent_at:string|null};
type Photo={id:string;job_id:string;kind:string;created_at:string};
type Snapshot={
 posts:GrowthPost[];prospects:Prospect[];pipeline:Lead[];jobs:Job[];photos:Photo[];closures:Closure[];
 checks:{id:string;checked_at:string}[];day:string;reviewLink:string|null;publishers:Record<GrowthPost['channel'],boolean>;
};
type Panel='Réseaux Sociaux'|'Prospection & Partenaires'|'Campagnes 0 $'|'Pilotage';
type Action=Record<string,unknown>&{action:string};
type Common={data:Snapshot;tr:(fr:string,en:string)=>string;locale:Locale;busy:boolean;run:(data:Action)=>Promise<boolean>;notify:(message:string)=>void};
const statusNames:Record<string,[string,string]>={draft:['Brouillon','Draft'],approved:['Programmé','Scheduled'],sending:['En cours d’envoi','Publishing'],published:['Publié','Published'],unknown:['À vérifier','Check channel']};
const channels={facebook:'Facebook',instagram:'Instagram',google:'Google Business'};
const dateLabel=(value:string,locale:Locale)=>new Intl.DateTimeFormat(locale==='fr'?'fr-CA':'en-CA',{timeZone:'America/Toronto',dateStyle:'medium',timeStyle:'short'}).format(new Date(value));

async function post(action:Action){
 const response=await fetch('/api/gestion/growth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(action)});
 if(!response.ok)throw new Error((await response.json()).error||'Action indisponible.');
 return response;
}
async function readSnapshot():Promise<Snapshot>{
 const response=await fetch('/api/gestion/growth',{cache:'no-store'}),payload=await response.json();
 if(!response.ok)throw new Error(payload.error);
 return payload;
}
function copy(value:string,notify:Common['notify'],tr:Common['tr']){
 void navigator.clipboard.writeText(value).then(()=>notify(tr('Copié.','Copied.'))).catch(()=>notify(tr('Sélectionne et copie le texte affiché.','Select and copy the text shown.')));
}
function sms(phone:string,message:string,notify:Common['notify']){
 try{openNativeSMS(phone,message);}catch(error){notify(error instanceof Error?error.message:'SMS indisponible.');}
}
function download(blob:Blob,name:string){
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export default function GrowthPanel({section,locale='fr'}:{section:Panel;locale?:Locale}){
 const tr=(fr:string,en:string)=>locale==='fr'?fr:en;
 const [data,setData]=useState<Snapshot>();
 const [busy,setBusy]=useState(false);
 const [notice,notify]=useState('');
 useEffect(()=>{
  let current=true;
  void readSnapshot().then(value=>{if(current)setData(value);}).catch(error=>{if(current)notify(error.message);});
  return ()=>{current=false;};
 },[]);
 async function run(action:Action){
  setBusy(true);
  try{
   const response=await post(action),result=await response.json();
   setData(await readSnapshot());
   notify(result.message||tr('Dossier actualisé.','Updated.'));
   return true;
  }catch(error){notify(error instanceof Error?error.message:tr('Action impossible.','Action unavailable.'));return false;}
  finally{setBusy(false);}
 }
 const common=data?{data,tr,locale,busy,run,notify}:null;
 return <section className="erp growth" aria-label={section}>
  <div className="erp-heading">
   <h2>{tr(section,{'Réseaux Sociaux':'Social channels','Prospection & Partenaires':'Prospecting & partners','Campagnes 0 $':'$0 campaigns','Pilotage':'Business tracker'}[section])}</h2>
   <button type="button" disabled={busy} onClick={()=>void run({action:'refresh'})}>{tr('Actualiser','Refresh')}</button>
  </div>
  <p role="status" className="erp-status">{busy?tr('Traitement…','Working…'):notice}</p>
  {!common?<p>{notice||tr('Chargement…','Loading…')}</p>:section==='Réseaux Sociaux'?<Calendar {...common}/>
   :section==='Prospection & Partenaires'?<Prospects {...common}/>:section==='Campagnes 0 $'?<Campaigns {...common}/>:<Tracker {...common}/>}
 </section>;
}

function Calendar(props:Common){
 const {data,tr,locale}=props;
 const [selected,setSelected]=useState<string>();
 const [archive,setArchive]=useState(false);
 const posts=[...data.posts].sort((a,b)=>a.scheduled_at.localeCompare(b.scheduled_at));
 const row=posts.find(p=>p.id===selected);
 return <>
  <p>{tr('Six semaines prêtes à adapter. Le créneau initial est le mardi à 18 h 30, heure de Montréal. Ajuste-le selon les réactions de tes clients.','Six weeks ready to edit. The starting slot is Tuesday at 6:30 p.m. Montréal time. Adjust it based on audience response.')}</p>
  <p className="tic-hint">{tr('Un canal connecté publie les contenus validés. Les autres te laissent copier le texte et télécharger le visuel.','Connected channels publish approved posts. For other channels, copy the text and download the image.')}</p>
  <div className="growth-badges">{Object.entries(channels).map(([key,name])=><span key={key}>{name} · {data.publishers[key as GrowthPost['channel']]?tr('Automatique','Automatic'):tr('Manuel','Manual')}</span>)}</div>
  <div className="growth-grid growth-calendar">
   {posts.map(p=><button type="button" className="growth-card growth-choice" key={p.id} aria-pressed={p.id===selected}
    onClick={()=>{setSelected(p.id);requestAnimationFrame(()=>document.getElementById('growth-post-edit')?.scrollIntoView({block:'nearest'}));}}>
    <strong>{p.title}</strong>
    <span>{dateLabel(p.scheduled_at,locale)} · {channels[p.channel]}</span>
    <span>{statusNames[p.status]?.[locale==='fr'?0:1]??p.status}</span>
    {p.photo_at&&!p.asset_id&&<span>{tr('Photo demandée','Photo requested')}</span>}
   </button>)}
  </div>
  {row&&<PostEditor key={row.id+':'+row.revision} {...props} row={row}/>}
  <button type="button" aria-expanded={archive} onClick={()=>setArchive(!archive)}>{tr('Ouvrir l’ancien calendrier','Open the previous calendar')}</button>
  {archive&&<ERPPanel section="Réseaux Sociaux" locale={locale}/>}
 </>;
}

function PostEditor({data,tr,locale,busy,run,notify,row}:Common&{row:GrowthPost}){
 const [title,setTitle]=useState(row.title),[caption,setCaption]=useState(row.caption);
 const [channel,setChannel]=useState(row.channel),[job,setJob]=useState(row.job_id||'');
 const [date,setDate]=useState(localClock(row.scheduled_at).date),[time,setTime]=useState(localClock(row.scheduled_at).time);
 const [confirmed,setConfirmed]=useState(false),[photo,setPhoto]=useState(''),[after,setAfter]=useState('');
 const [uploading,setUploading]=useState(false);
 const edit=row.status==='draft'||row.status==='approved',pair=row.template==='before-after';
 const changed=title!==row.title||caption!==row.caption||channel!==row.channel||job!==(row.job_id||'')||date!==localClock(row.scheduled_at).date||time!==localClock(row.scheduled_at).time;
 const action=(name:string,extra:Record<string,unknown>={})=>run({action:name,id:row.id,revision:row.revision,...extra});
 const choices=data.photos.filter(p=>p.job_id===row.job_id);
 async function upload(file:File|undefined,kind:'avant'|'après'){
  if(!file||!row.job_id)return;
  setUploading(true);
  try{
   const form=new FormData();
   form.set('file',await compressPhoto(file),'photo.jpg');form.set('kind',kind);form.set('parent_id',row.job_id);
   const result=await fetch('/api/gestion/media',{method:'POST',body:form});
   const {error,id}=await result.json();
   if(!result.ok)throw new Error(error);
   if(kind==='avant'||!pair)setPhoto(id);else setAfter(id);
   if(!pair||kind==='après'&&photo||kind==='avant'&&after){
    await action('photo-attach',{photo:kind==='avant'||!pair?id:photo,after:kind==='après'?id:after});
   }else await run({action:'refresh'});
  }catch(error){notify(error instanceof Error?error.message:'Photo indisponible.');}
  finally{setUploading(false);}
 }
 return <article className="growth-card" id="growth-post-edit">
  <h3>{row.title}</h3>
  {row.delivery_note&&<p role="status">{row.delivery_note}</p>}
  {edit&&<form onSubmit={event=>{event.preventDefault();void action('save-post',{title,caption,channel,job:job||null,date,time});}}>
   <div className="growth-grid">
    <label className="erp-field">{tr('Titre','Title')}<input value={title} onChange={e=>setTitle(e.target.value)} maxLength={100} required/></label>
    <label className="erp-field">{tr('Réseau','Channel')}<select value={channel} onChange={e=>setChannel(e.target.value as GrowthPost['channel'])}>{Object.entries(channels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
    <label className="erp-field">{tr('Date de publication','Publish date')}<input value={date} onChange={e=>setDate(e.target.value)} type="date" required/></label>
    <label className="erp-field">{tr('Heure de Montréal','Montréal time')}<input value={time} onChange={e=>setTime(e.target.value)} type="time" required/></label>
   </div>
   <label className="erp-field">{tr('Chantier associé','Linked job')}<select value={job} disabled={row.template==='completed'} onChange={e=>setJob(e.target.value)}><option value="">{tr('Aucun','None')}</option>{data.jobs.map(j=><option key={j.id} value={j.id}>{j.title}</option>)}</select></label>
   <label className="erp-field">{tr('Texte de la publication','Post text')}<textarea rows={5} value={caption} maxLength={1500} onChange={e=>setCaption(e.target.value)} required/></label>
   <div className="erp-actions">
    <button className="btn" disabled={busy||!changed}>{tr('Enregistrer le brouillon','Save draft')}</button>
    {englishPosts[row.template]&&<button type="button" disabled={busy} onClick={()=>{
     const model=englishPosts[row.template];
     setTitle(model.title);setCaption(model.caption);
    }}>{tr('Utiliser le modèle anglais','Use the English template')}</button>}
   </div>
  </form>}
  {!edit&&<p>{row.caption}</p>}
  {row.asset_id&&<figure className="growth-figure"><img alt={tr('Visuel associé','Attached visual')} src={'/api/gestion/media/'+encodeURIComponent(row.asset_id)} loading="lazy"/>
   <figcaption>{row.visual==='growth-template'?tr('Illustration graphique RB','RB graphic illustration'):tr('Photo du chantier','Job-site photograph')}</figcaption>
   <a className="growth-link" href={'/api/gestion/media/'+encodeURIComponent(row.asset_id)} download={row.visual==='job-photo'?'RB-photo':'RB-visuel.png'}>{tr('Télécharger le visuel','Download the visual')}</a>
  </figure>}
  {edit&&<>
   {row.photo_note&&<p>{row.photo_note}{row.photo_at?' · '+tr('Demandée le ','Requested on ')+dateLabel(row.photo_at,locale):''}</p>}
   {row.job_id&&row.photo_note&&<div className="growth-grid">
    <label className="erp-upload">{pair?tr('Prendre la photo avant','Take before photo'):tr('Prendre une photo du chantier','Take a job photo')}
     <input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" disabled={busy||uploading||changed} onChange={e=>{void upload(e.currentTarget.files?.[0],'avant');e.currentTarget.value='';}}/>
    </label>
    {pair&&<label className="erp-upload">{tr('Prendre la photo après','Take after photo')}
     <input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" disabled={busy||uploading||changed} onChange={e=>{void upload(e.currentTarget.files?.[0],'après');e.currentTarget.value='';}}/>
    </label>}
   </div>}
   {choices.length>0&&<div className="growth-grid">
    <label className="erp-field">{pair?tr('Photo avant','Before photo'):tr('Choisir une photo','Choose a photo')}
     <select value={photo} onChange={e=>setPhoto(e.target.value)}><option value="">{tr('Choisir…','Choose…')}</option>{choices.filter(p=>!pair||p.kind==='avant').map(p=><option key={p.id} value={p.id}>{p.kind} · {dateLabel(p.created_at,locale)}</option>)}</select>
    </label>
    {pair&&<label className="erp-field">{tr('Photo après','After photo')}
     <select value={after} onChange={e=>setAfter(e.target.value)}><option value="">{tr('Choisir…','Choose…')}</option>{choices.filter(p=>p.kind==='après').map(p=><option key={p.id} value={p.id}>{dateLabel(p.created_at,locale)}</option>)}</select>
    </label>}
   </div>}
   <div className="erp-actions">
    {row.photo_note&&<button type="button" disabled={busy||changed||!row.job_id||Boolean(row.photo_at||row.asset_id)} onClick={()=>void action('photo')}>{tr('Demander une photo','Request a photo')}</button>}
    {choices.length>0&&<button type="button" disabled={busy||uploading||changed||!photo||pair&&!after} onClick={()=>void action('photo-attach',{photo,after:after||undefined})}>{tr('Joindre','Attach')}</button>}
    <button type="button" disabled={busy||changed} onClick={()=>void action('graphic')}>{tr('Générer une carte PNG','Generate PNG card')}</button>
   </div>
  </>}
  {row.status==='draft'&&<>
   <label className="growth-check"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>{tr('J’ai relu le texte et vérifié l’autorisation de publier les photos jointes.','I reviewed the text and have permission to publish any attached photos.')}</label>
   <button className="btn" type="button" disabled={busy||changed||!confirmed||Boolean(row.photo_note&&!row.asset_id)} onClick={()=>void action('approve',{confirmed})}>{tr('Valider le créneau','Approve time slot')}</button>
  </>}
  <div className="erp-actions">
   <button type="button" onClick={()=>copy(row.caption,notify,tr)}>{tr('Copier le texte enregistré','Copy saved text')}</button>
   {(row.status==='approved'||row.status==='unknown')&&<>
    <button type="button" disabled={busy} onClick={()=>void action('reopen')}>{tr('Revenir au brouillon','Return to draft')}</button>
    <button type="button" disabled={busy} onClick={()=>void action('published')}>{tr('Confirmer la publication sur le canal','Confirm it was posted')}</button>
   </>}
  </div>
 </article>;
}

function Prospects(props:Common){
 const {data,tr,locale}=props;
 const [pool,setPool]=useState<Pool>('courtiers');
 const [selected,setSelected]=useState<string>();
 const current=pools.find(item=>item.id===pool)!;
 return <>
  <nav className="growth-grid" aria-label={tr('Viviers de prospection','Prospect groups')}>{pools.map(group=><button key={group.id} type="button" aria-pressed={group.id===pool} onClick={()=>{setPool(group.id);setSelected(undefined);}}>{tr(group.label,group.en)}</button>)}</nav>
  <div className="growth-card">
   <h3>{tr(current.label,current.en)}</h3>
   {current.source&&<a className="growth-link" href={current.source} target="_blank" rel="noreferrer">{tr('Consulter le répertoire public','Browse the public directory')}</a>}
   <p>{tr('Ajoute un contact local vérifié. Les relances apparaissent 3 et 7 jours après l’envoi que tu as consigné.','Add a verified local contact. Follow-ups come due 3 and 7 days after the first recorded contact.')}</p>
   <button className="btn" type="button" onClick={()=>setSelected('new')}>{tr('Ajouter un contact','Add contact')}</button>
  </div>
  {pool==='voisinage'&&data.jobs.filter(j=>j.status==='En cours'&&j.address.trim()).map(j=><article key={j.id} className="growth-card">
   <h3>{j.title}</h3><p>{neighbourhoodDraft(j.sector||'Montréal',locale)}</p>
   <div className="erp-actions">
   <button type="button" onClick={()=>copy(neighbourhoodDraft(j.sector||'Montréal',locale),props.notify,tr)}>{tr('Copier le message de proximité','Copy neighbourhood message')}</button>
   <button type="button" onClick={async()=>{
    try{download(await (await post({action:'neighbourhood-image',id:j.id,locale})).blob(),'RB-voisinage.png');}
    catch(error){props.notify(error instanceof Error?error.message:'Visuel indisponible.');}
   }}>{tr('Télécharger le flyer PNG','Download the PNG flyer')}</button>
   </div>
  </article>)}
  <div className="growth-grid">{data.prospects.filter(p=>p.pool===pool).map(p=>{
   const next=nextRelance(p);
   return <button type="button" className="growth-card growth-choice" key={p.id} aria-pressed={p.id===selected} onClick={()=>setSelected(p.id)}>
    <strong>{p.name}</strong><span>{p.sector}</span>
    <span>{p.closed?tr('Fermé','Closed'):next?.date?`J+${next.step} · ${next.date}`:next?tr('Premier contact','First contact'):tr('Relances terminées','Follow-ups complete')}</span>
   </button>;
  })}</div>
  {selected==='new'&&<ProspectEditor key={pool+':new'} {...props} pool={pool} done={()=>setSelected(undefined)}/>}
  {data.prospects.filter(p=>p.id===selected).map(p=><ProspectEditor key={p.id+':'+p.revision} {...props} pool={pool} record={p}/>)}
 </>;
}

function ProspectEditor({data,tr,busy,run,notify,pool,record,done}:Common&{pool:Pool;record?:Prospect;done?:()=>void}){
 const [contact,setContact]=useState({name:record?.name??'',sector:record?.sector??'Montréal',email:record?.email??'',phone:record?.phone??'',source:record?.source??'',eligible:Boolean(record?.eligible),closed:Boolean(record?.closed)});
 const next=record?nextRelance(record):null;
 const active=Boolean(record?.eligible&&next&&(!next.date||next.date<=data.day));
 const draft=next&&record?prospectDraft(record.pool,record.name,next.step):null;
 return <article className="growth-card">
  <form onSubmit={async event=>{event.preventDefault();if(await run({action:'save-prospect',pool,id:record?.id,revision:record?.revision,...contact}))done?.();}}>
   <div className="growth-grid">
    {([['name','Nom ou entreprise','Name or business','text',120],['sector','Quartier / ville','Area / city','text',100],['email','Courriel','Email','email',254],['phone','Téléphone','Phone','tel',30],['source','Source ou accord de contact','Contact source or consent','text',350]] as const).map(([key,fr,en,type,max])=>
     <label key={key} className="erp-field">{tr(fr,en)}<input type={type} value={contact[key]} maxLength={max} required={key==='name'||key==='sector'} onChange={e=>setContact({...contact,[key]:e.target.value})}/></label>)}
   </div>
   <label className="growth-check"><input type="checkbox" checked={contact.eligible} onChange={e=>setContact({...contact,eligible:e.target.checked})}/>{tr('J’ai vérifié que la prise de contact est permise.','I verified that outreach is permitted.')}</label>
   <label className="growth-check"><input type="checkbox" checked={contact.closed} onChange={e=>setContact({...contact,closed:e.target.checked})}/>{tr('Fermer le suivi / ne plus contacter','Close follow-ups / do not contact')}</label>
   <button className="btn" disabled={busy}>{tr('Enregistrer le contact','Save contact')}</button>
  </form>
  {record&&draft&&<>
   <details><summary>{tr('Lire le brouillon','Preview draft')}{next?.date?' · '+next.date:''}</summary><p className="growth-copy">{draft.body}</p></details>
   <div className="erp-actions">
    <button type="button" disabled={!active||busy||!record.email} onClick={()=>void run({action:'draft',id:record.id,revision:record.revision})}>{tr('Brouillon dans la boîte info','Draft in the info mailbox')}</button>
    <button type="button" disabled={!active||!record.phone} onClick={()=>sms(record.phone,draft.sms,notify)}>{tr('Ouvrir dans Messages','Open in Messages')}</button>
    <button type="button" disabled={!active} onClick={()=>copy(draft.subject+'\n\n'+draft.body,notify,tr)}>{tr('Copier','Copy')}</button>
    <button type="button" disabled={!active||busy} onClick={()=>void run({action:'sent',id:record.id,revision:record.revision})}>{tr('Consigner l’envoi effectué','Record the completed send')}</button>
   </div>
  </>}
 </article>;
}

function Campaigns({data,tr,locale,busy,run,notify}:Common){
 const [service,setService]=useState<typeof services[number]>(services[0]);
 const [area,setArea]=useState('Montréal');
 const [channel,setChannel]=useState<'facebook'|'kijiji'|'google'>('kijiji');
 const targetArea=area.trim();
 const ad=campaignDraft(service,targetArea||'Montréal',data.day,locale);
 const log=data.checks.find(c=>c.id===`ad:${channel}:${ad.week}:${service}:${targetArea.toLowerCase()}`);
 return <>
  <article className="growth-card">
   <h3>{tr('Préparer une annonce locale','Prepare a local listing')}</h3>
   <div className="growth-grid">
    <label className="erp-field">{tr('Service','Service')}<select value={service} onChange={e=>setService(e.target.value as typeof service)}>{serviceProfiles.map(profile=><option key={profile.value} value={profile.value}>{tr(profile.value,profile.label)}</option>)}</select></label>
    <label className="erp-field">{tr('Ville ou quartier','City or neighbourhood')}<input value={area} maxLength={60} onChange={e=>setArea(e.target.value)}/></label>
    <label className="erp-field">{tr('Canal','Channel')}<select value={channel} onChange={e=>setChannel(e.target.value as typeof channel)}>
     <option value="kijiji">Kijiji</option><option value="facebook">Facebook</option><option value="google">Google Business</option>
    </select></label>
   </div>
   <p className="tic-hint">{tr('Semaine du','Week of')} {ad.week}{log?' · '+tr('Publication consignée','Publication recorded'):''}.</p>
   {channel==='facebook'&&<p>{tr('Utilise une Page ou un groupe qui permet les annonces de services. Vérifie les règles en vigueur avant de publier sur Marketplace.','Use a Page or group that allows service listings. Check current rules before posting on Marketplace.')}</p>}
   <h4>{ad.title}</h4><p className="growth-copy">{ad.body}</p>
   <div className="erp-actions">
    <button type="button" onClick={()=>copy(ad.title+'\n\n'+ad.body,notify,tr)}>{tr('Copier l’annonce','Copy listing')}</button>
    <button type="button" disabled={!targetArea} onClick={async()=>{
     try{download(await (await post({action:'ad-image',service,area:targetArea,channel,locale})).blob(),'RB-annonce.png');}
     catch(error){notify(error instanceof Error?error.message:'PNG indisponible.');}
    }}>{tr('Télécharger le PNG','Download PNG')}</button>
    <button type="button" disabled={busy||!targetArea||Boolean(log)} onClick={()=>void run({action:'ad-posted',service,area:targetArea,channel})}>{tr('Consigner la publication','Record publication')}</button>
   </div>
  </article>
  <h3>{tr('Avis et parrainage après chantier','Reviews and referrals after a job')}</h3>
  {!data.reviewLink&&<p className="tic-hint">{tr('Le lien d’avis Google doit être configuré pour préparer ce SMS.','Configure the Google review link to prepare this text.')}</p>}
  {!data.closures.length&&<p>{tr('Les chantiers terminés ou facturés apparaîtront ici.','Completed or invoiced jobs will appear here.')}</p>}
  {data.closures.map(row=><article className="growth-card" key={row.job_id}>
   <h4>{row.title} · {row.name}</h4><p>{tr('Code de parrainage','Referral code')} <strong>{row.referral_code}</strong></p>
   <div className="erp-actions">
    <button type="button" disabled={!row.phone||!data.reviewLink||Boolean(row.review_sent_at)} onClick={()=>sms(row.phone,reviewSMS(row.name,data.reviewLink!,row.locale),notify)}>{tr('Demander un avis par SMS','Request a review by text')}</button>
    <button type="button" disabled={busy||!row.phone||!data.reviewLink||Boolean(row.review_sent_at)} onClick={()=>void run({action:'closure-sent',kind:'review',id:row.job_id})}>{row.review_sent_at?tr('Avis demandé','Review requested'):tr('Consigner l’envoi de l’avis','Record review request')}</button>
    <button type="button" disabled={!row.phone||Boolean(row.referral_sent_at)} onClick={()=>sms(row.phone,referralSMS(row.name,row.referral_code,row.locale),notify)}>{tr('Préparer le SMS de parrainage','Prepare referral text')}</button>
    <button type="button" disabled={busy||!row.phone||Boolean(row.referral_sent_at)} onClick={()=>void run({action:'closure-sent',kind:'referral',id:row.job_id})}>{row.referral_sent_at?tr('Parrainage envoyé','Referral sent'):tr('Consigner l’envoi du parrainage','Record referral send')}</button>
   </div>
  </article>)}
 </>;
}

function Tracker(props:Common){
 const {data,tr,locale,busy,run}=props;
 const [selected,setSelected]=useState<number|null>(null);
 const [detail,setDetail]=useState<string>();
 const [pendingTask,setPendingTask]=useState<{id:string;done:boolean}>();
 const checkIds=new Set(data.checks.map(c=>c.id));
 if(pendingTask){const key='plan:'+pendingTask.id;if(pendingTask.done)checkIds.add(key);else checkIds.delete(key);}
 const start=data.checks.find(c=>c.id==='roadmap-start');
 const elapsed=start?Math.floor((Date.parse(data.day)-Date.parse(localClock(start.checked_at).date))/86400000)+1:1;
 const phaseIndex=elapsed<=7?0:elapsed<=30?1:elapsed<=60?2:3;
 const tasks=roadmap.flatMap<readonly [string,string,string]>(phase=>phase.tasks);
 return <>
  <h3>{tr('Suivre les demandes','Track enquiries')}</h3>
  <div className="growth-grid" aria-label={tr('Filtrer par étape','Filter by stage')}>{pipeline.map(([fr,en],stage)=>
   <button className="growth-card growth-choice" type="button" aria-pressed={selected===stage} onClick={()=>setSelected(selected===stage?null:stage)} key={fr}>
    <strong>{tr(fr,en)}</strong><span>{data.pipeline.filter(item=>item.stage===stage).length}</span>
   </button>
  )}</div>
  <div className="growth-list">{data.pipeline.filter(item=>selected===null||item.stage===selected).map(item=><article className="growth-card" key={item.id}>
   <button type="button" aria-expanded={detail===item.id} onClick={()=>setDetail(detail===item.id?undefined:item.id)}>
    {item.name} · {pipeline[item.stage][locale==='fr'?0:1]}
   </button>
   {detail===item.id&&<LeadEditor key={item.revision+':'+item.stage} {...props} item={item}/>}
  </article>)}</div>
  <h3>{tr('Feuille de route sur 90 jours','90-day roadmap')}</h3>
  <p>{tr('Jour','Day')} {Math.min(90,Math.max(1,elapsed))} / 90 · {tasks.filter(([id])=>checkIds.has('plan:'+id)).length}/{tasks.length} {tr('actions cochées','actions checked')}</p>
  <div className="growth-grid">{roadmap.map((phase,index)=><article key={phase.period} className="growth-card">
   <h4>{phase.period} · {tr(phase.title,phase.en)}</h4>
   {index===phaseIndex&&elapsed<=90&&<p className="growth-badge">{tr('Période en cours','Current period')}</p>}
   {phase.tasks.map(([id,fr,en])=><label key={id} className="growth-check"><input type="checkbox" checked={checkIds.has('plan:'+id)} disabled={busy} onChange={async e=>{const done=e.currentTarget.checked;setPendingTask({id,done});await run({action:'check',id,done});setPendingTask(undefined);}}/>{tr(fr,en)}</label>)}
  </article>)}</div>
 </>;
}

function LeadEditor({data,tr,busy,run,item}:Common&{item:Lead}){
 const [stage,setStage]=useState(item.stage),[job,setJob]=useState(item.job_id||'');
 return <form onSubmit={e=>{e.preventDefault();void run({action:'pipeline',id:item.id,revision:item.revision,stage,job:job||null});}}>
  <label className="erp-field">{tr('Étape','Stage')}<select value={stage} onChange={e=>setStage(Number(e.target.value))}>{pipeline.map(([fr,en],i)=><option key={fr} value={i}>{tr(fr,en)}</option>)}</select></label>
  <label className="erp-field">{tr('Relier à un chantier','Link a job')}<select value={job} onChange={e=>setJob(e.target.value)}><option value="">{tr('Aucun','None')}</option>{data.jobs.map(j=><option value={j.id} key={j.id}>{j.title}</option>)}</select></label>
  <button className="btn" disabled={busy}>{tr('Enregistrer l’étape','Save stage')}</button>
 </form>;
}
