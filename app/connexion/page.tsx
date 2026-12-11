'use client';
import Link from 'next/link';
import { signIn } from 'next-auth/react';
import { useState } from 'react';
export default function Connexion() {
  const [busy,setBusy] = useState(false);
  return <main className="tic-access"><p>Rémi Bélanger · Gestion</p><h1>Connexion Google / Google sign-in</h1><p>Accès réservé au compte autorisé de Rémi. Le site public reste accessible sans connexion.</p><p>Private access for Rémi’s authorized Google account.</p><button className="btn" disabled={busy} onClick={() => { setBusy(true); const p = new URLSearchParams(window.location.search); const c = p.get('callbackUrl') || '/gestion'; signIn('google',{ callbackUrl: /^\/(en\/)?(gestion|revision)(\/|$)/.test(c) ? c : '/gestion' }); }}>Se connecter avec Google / Sign in</button><p>Si Google refuse la connexion, vérifiez le compte sélectionné et les autorisations Gmail.</p><Link href="/">Accueil</Link> · <a href="/en">Home</a></main>;
}
