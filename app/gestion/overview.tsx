'use client';

import {ArrowRight, CalendarDays, ChevronRight, FileText, HardHat, Inbox} from 'lucide-react';
import type {Locale} from '../drafts';
import {appointmentLabel} from '../planning';
import {overviewIcons} from './console-navigation';
import type {Destination} from './console-views';

export type OverviewRequest = {
  id:string;name:string;universe:string;sector:string;status:string;
  appointment_date:string;appointment_time:string;
};
type Props = {
  locale:Locale; items:OverviewRequest[]; agenda:OverviewRequest[]; ready:boolean;
  navigate:(destination:Destination, status?:string)=>void;
  open:(id:string)=>void; translate:(value:string)=>string;
};
export default function Overview({locale,items,agenda,ready,navigate,open,translate}:Props){
  const en=locale==='en';
  const now=new Date();
  const currentDay=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Toronto',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
  const dayLabel=new Intl.DateTimeFormat(en?'en-CA':'fr-CA',{timeZone:'America/Toronto',dateStyle:'full'}).format(now);
  const future=agenda.filter(item=>item.appointment_date>=currentDay).sort((a,b)=>`${a.appointment_date}${a.appointment_time}`.localeCompare(`${b.appointment_date}${b.appointment_time}`));
  const counts=[
    {id:'enquiries',status:'Nouvelle',label:en?'New enquiries':'Nouvelles demandes',number:items.filter(item=>item.status==='Nouvelle').length},
    {id:'schedule',status:undefined,label:en?'Upcoming visits':'Visites à venir',number:future.length},
    {id:'followup',status:'À rappeler',label:en?'To call back':'Clients à rappeler',number:items.filter(item=>item.status==='À rappeler').length},
  ] as const;
  const recent=items.slice(0,4);
  return <>
    <section className="rb-overview-hero" aria-labelledby="rb-overview-title">
      <div className="rb-overview-intro">
        <h1 id="rb-overview-title">{en?'Your workspace':'Vue d’ensemble'}</h1>
        <p><time dateTime={currentDay}>{dayLabel}</time></p>
        <button type="button" className="rb-console-primary" onClick={()=>navigate('enquiries')}>{en?'Open enquiries':'Ouvrir les demandes'}<ArrowRight size={18}/></button>
      </div>
      <div className="rb-overview-next">
        <div><CalendarDays size={19}/><h2>{en?'Next visit':'Prochaine visite'}</h2></div>
        {ready&&future[0]?<>
          <strong>{future[0].name}</strong>
          <p>{appointmentLabel(future[0].appointment_date,future[0].appointment_time,locale)}{future[0].sector?' · '+future[0].sector:''}</p>
        </>:<p>{!ready?(en?'Loading…':'Chargement…'):(en?'No upcoming visit.':'Aucune visite à venir.')}</p>}
        <button type="button" onClick={()=>navigate('schedule')}>{en?'Open schedule':'Voir l’agenda'}<ArrowRight size={16}/></button>
      </div>
    </section>
    <section className="rb-overview-counts" aria-label={en?'Work summary':'Suivi des demandes'}>
      {counts.map(({id,label,number,status})=>{
        const Icon=overviewIcons[id];
        return <button key={id} type="button" onClick={()=>navigate(id==='schedule'?'schedule':'enquiries',status)}>
          <Icon size={22} strokeWidth={1.7}/><span>{label}</span><strong>{ready?number:'—'}</strong><ChevronRight size={19} className="rb-count-arrow"/>
        </button>;
      })}
    </section>
    <div className="rb-overview-grid">
      <section className="rb-overview-panel">
        <header><h2>{en?'Recent enquiries':'Demandes récentes'}</h2><button type="button" className="rb-overview-text-action" onClick={()=>navigate('enquiries')}>{en?'See all':'Tout voir'}<ArrowRight size={16}/></button></header>
        {recent.length>0?<ul className="rb-overview-list">{recent.map(item=><li key={item.id}>
          <button type="button" onClick={()=>open(item.id)}>
            <Inbox size={19} strokeWidth={1.65}/>
            <span><strong>{item.name}</strong><small>{[translate(item.universe),item.sector].filter(Boolean).join(' · ')}</small></span>
            <span className="rb-overview-state" data-status={item.status}>{translate(item.status)}</span>
            <ChevronRight size={18}/>
          </button>
        </li>)}</ul>:<p className="rb-overview-empty">{ready?(en?'New enquiries from the site will appear here.':'Les nouvelles demandes du site apparaîtront ici.'):(en?'Loading enquiries…':'Chargement des demandes…')}</p>}
      </section>
      <section className="rb-overview-panel">
        <header><h2>{en?'Quick access':'Accès rapide'}</h2></header>
        <ul className="rb-overview-list rb-overview-actions">
          {([{id:'factures',label:en?'Client invoices':'Factures clients',icon:overviewIcons.invoice},{id:'quotes',label:en?'Quotes':'Soumissions',icon:FileText},{id:'jobs',label:en?'Jobs and clients':'Chantiers et clients',icon:HardHat}] as const)
            .map(({id,label,icon:Icon})=><li key={id}><button type="button" onClick={()=>navigate(id)}><Icon size={19} strokeWidth={1.65}/><strong>{label}</strong><ChevronRight size={18}/></button></li>)}
        </ul>
      </section>
    </div>
  </>;
}
