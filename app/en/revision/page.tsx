import {isTicOwner} from '../../tic-auth';
import ReviewHub from '../../review-hub';
export const dynamic='force-dynamic';
export const metadata={title:'Rémi Bélanger — Complete project review'};
export default async function RevisionEnglish(){if(!await isTicOwner())return <main className="tic-access" lang="en-CA"><h1>Private project review</h1><a href="/connexion?callbackUrl=%2Fen%2Frevision">Sign in with the owner account</a></main>;return <><script dangerouslySetInnerHTML={{__html:'document.documentElement.lang="en-CA"'}}/><main className="tic-main" lang="en-CA"><ReviewHub locale="en"/></main></>;}
