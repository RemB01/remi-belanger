'use client';

import {LockKeyhole} from 'lucide-react';
import type {Locale} from '../drafts';
import {Monogram} from '../vitrine/monogram';

export function ConsoleStyles(){
  return ['/typographie.css','/dashboard-console.css'].map(href=><link key={href} rel="stylesheet" href={href}/>);
}

export function ConsoleAccess({locale}:{locale:Locale}){
  const en=locale==='en', path=en?'/en/gestion':'/gestion';
  return <main className="rb-console-access" lang={en?'en-CA':'fr-CA'}>
    <div>
      <Monogram/>
      <h1>{en?'Rémi Bélanger · Management':'Rémi Bélanger · Espace de gestion'}</h1>
      <p>{en?'Sign in with Rémi’s authorized Google account.':'Connecte-toi avec le compte Google autorisé de Rémi.'}</p>
      <a className="rb-console-primary" href={'/connexion?callbackUrl='+encodeURIComponent(path)}><LockKeyhole size={18}/>{en?'Sign in with Google':'Se connecter avec Google'}</a>
      <a className="rb-access-return" href={en?'/en':'/'}>{en?'Back to the website':'Retour au site'}</a>
    </div>
  </main>;
}
