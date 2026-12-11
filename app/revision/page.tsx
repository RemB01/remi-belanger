import {isTicOwner} from '../tic-auth';
import ReviewHub from '../review-hub';
export const dynamic='force-dynamic';
export const metadata={title:'Rémi Bélanger — Revue complète du projet'};
export default async function Revision(){if(!await isTicOwner())return <main className="tic-access"><h1>Revue privée du projet</h1><a href="/connexion?callbackUrl=%2Frevision">Se connecter au compte propriétaire</a></main>;return <main className="tic-main"><ReviewHub/></main>;}
