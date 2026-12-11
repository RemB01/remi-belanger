'use client';

import {useRef, type ReactNode} from 'react';
import {
  ArrowUpRight, Bell, CalendarDays, ChartNoAxesCombined, ClipboardList, FileCheck2, FileText,
  HardHat, Inbox, LayoutGrid, LogOut, Mail, Megaphone, Menu, PanelsTopLeft, ReceiptText,
  Users, Wallet, Workflow, X,
} from 'lucide-react';
import type {Locale} from '../drafts';
import {pages,type Destination,type View} from './console-views';
import {Monogram} from '../vitrine/monogram';

const destinations = {
  'Vue d’ensemble': {fr:'Vue d’ensemble', en:'Overview', icon:LayoutGrid},
  'Réception': {fr:'Demandes', en:'Enquiries', icon:Inbox},
  'Agenda': {fr:'Agenda', en:'Schedule', icon:CalendarDays},
  'Courriels': {fr:'Courriels', en:'Email', icon:Mail},
  'Soumissions': {fr:'Soumissions', en:'Quotes', icon:FileText},
  'À valider': {fr:'À valider', en:'To review', icon:FileCheck2},
  'Chantiers': {fr:'Chantiers et clients', en:'Jobs and clients', icon:HardHat},
  'Équipe': {fr:'Équipe et stocks', en:'Team and inventory', icon:Users},
  'Finances': {fr:'Finances et factures', en:'Finance and invoices', icon:Wallet},
  'Assistants': {fr:'Assistants', en:'Assistants', icon:Workflow},
  'Réseaux Sociaux': {fr:'Réseaux sociaux', en:'Social media', icon:Megaphone},
  'Prospection & Partenaires': {fr:'Prospection', en:'Outreach', icon:Users},
  'Campagnes 0 $': {fr:'Campagnes', en:'Campaigns', icon:PanelsTopLeft},
  'Pilotage': {fr:'Suivi commercial', en:'Sales tracker', icon:ChartNoAxesCombined},
  'Présentation': {fr:'Présentation', en:'Presentation', icon:ClipboardList},
} as const;

export const titleFor=(view:View,locale:Locale)=>destinations[view][locale];
type MenuGroup = {fr:string;en:string; items:readonly Destination[]};
const groups:readonly MenuGroup[] = [
  {fr:'Clients',en:'Clients',items:['enquiries','schedule','email','quotes','review']},
  {fr:'Gestion',en:'Operations',items:['jobs','team','finance']},
  {fr:'Développement',en:'Growth',items:['social','outreach','campaigns','tracker']},
  {fr:'Outils',en:'Tools',items:['assistants','presentation']},
];
const mainTabs = [
  {id:'overview',fr:'Accueil',en:'Home',icon:LayoutGrid},
  {id:'enquiries',fr:'Demandes',en:'Enquiries',icon:Inbox},
  {id:'schedule',fr:'Agenda',en:'Schedule',icon:CalendarDays},
  {id:'factures',fr:'Factures',en:'Invoices',icon:ReceiptText},
] as const;

type Paths = {site:string; language:string; help:string; revision:string};
export type ConsolePaths = Paths;
type Props = {
  children:ReactNode;
  locale:Locale;
  view:View;
  navigate:(destination:Destination)=>void;
  newCount:number;
  paths:Paths;
  signOut:()=>void;
  preview:boolean;
};

export function ConsoleNavigation({children,locale,view,navigate,newCount,paths,signOut,preview}:Props){
  const menu=useRef<HTMLDialogElement>(null);
  const en=locale==='en';
  const navLabel=en?'Dashboard navigation':'Navigation du tableau de bord';
  function navigateFromMenu(destination:Destination){
    menu.current?.close();
    navigate(destination);
  }

  function menuItems(fromMenu:boolean) {
    const navItem=(id:Destination)=>{
      const key=pages[id], {icon:Icon}=destinations[key];
      return <button type="button" key={id} className="rb-nav-item" aria-current={key===view?'page':undefined}
        onClick={()=>fromMenu?navigateFromMenu(id):navigate(id)}>
        <Icon size={19} strokeWidth={1.7}/><span>{titleFor(key,locale)}</span>
        {id==='enquiries'&&newCount>0&&<strong className="rb-nav-count" aria-label={en?`${newCount} new`:`${newCount} nouvelles`}>{newCount}</strong>}
      </button>;
    };
    return <>
      {navItem('overview')}
      {groups.map(group=><section className="rb-nav-group" key={group.fr} aria-label={group[locale]}>
        <h2>{group[locale]}</h2>{group.items.map(navItem)}
      </section>)}
    </>;
  }

  const siteLink=<a href={paths.site}>{en?'View website':'Voir le site'}<ArrowUpRight size={16} aria-hidden="true"/></a>;
  const accountLinks=<>
    <a href={paths.help}>{en?'Help':'Mode d’emploi'}</a>
    <a href={paths.revision}>{en?'Review all':'Tout revoir'}</a>
    <button type="button" onClick={signOut}><LogOut size={16}/>{en?'Sign out':'Déconnexion'}</button>
  </>;

  return <div className="tic rb-console" lang={en?'en-CA':'fr-CA'} data-view={view}>
    <a className="rb-console-skip" href="#rb-console-main">{en?'Skip to content':'Aller au contenu'}</a>
    <aside className="rb-console-sidebar">
      <button className="rb-console-brand" type="button" onClick={()=>navigate('overview')} aria-label={en?'Rémi Bélanger, overview':'Rémi Bélanger, vue d’ensemble'}>
        <Monogram/><span>Rémi Bélanger<small>{en?'Management':'Espace de gestion'}</small></span>
      </button>
      <nav aria-label={navLabel} className="rb-nav-groups">{menuItems(false)}</nav>
      {!preview&&<div className="rb-console-sidebar-links">{accountLinks}</div>}
    </aside>
    <div className="rb-console-body">
      <header className="rb-console-top">
        <button type="button" className="rb-console-mini" onClick={()=>navigate('overview')} aria-label={en?'Home':'Accueil'}><Monogram/></button>
        <div className="rb-console-context"><span>{titleFor(view,locale)}</span>{preview&&<small>{en?'Test data':'Données fictives'}</small>}</div>
        <div className="rb-console-top-links">
          {siteLink}
          <a className="rb-console-lang" href={paths.language} lang={en?'fr-CA':'en-CA'} aria-label={en?'Français':'English'}>{en?'FR':'EN'}</a>
        </div>
      </header>
      <main id="rb-console-main" className="rb-console-main" tabIndex={-1}>{children}</main>
    </div>
    <nav className="rb-console-bottom" aria-label={navLabel}>
      {mainTabs.map(({id,icon:Icon,...label})=><button key={id} type="button" aria-current={view===pages[id]?'page':undefined} onClick={()=>navigate(id)}><Icon size={21} strokeWidth={1.75}/><span>{label[locale]}</span></button>)}
      <button type="button" aria-haspopup="dialog" onClick={()=>menu.current?.showModal()}><Menu size={21}/><span>Menu</span></button>
    </nav>
    <dialog className="rb-console-drawer" ref={menu} aria-labelledby="rb-menu-title" onClick={event=>{if(event.target===event.currentTarget)menu.current?.close();}}>
      <div className="rb-drawer-body">
        <header><h2 id="rb-menu-title">{en?'All sections':'Toutes les sections'}</h2><button type="button" onClick={()=>menu.current?.close()} aria-label={en?'Close menu':'Fermer le menu'}><X size={23}/></button></header>
        <nav aria-label={navLabel} className="rb-nav-groups">{menuItems(true)}</nav>
        {!preview&&<div className="rb-console-sidebar-links">{accountLinks}</div>}
      </div>
    </dialog>
  </div>;
}

export const overviewIcons = {enquiries:Inbox,schedule:CalendarDays,followup:Bell,invoice:ReceiptText} as const;
