import {manualReviewLink} from '../../lib/growth-store';
import {isTicOwner} from '../tic-auth';
import Console from './console';
import {ConsoleAccess,ConsoleStyles} from './console-access';
import {readDestination} from './console-views';

export const dynamic='force-dynamic';
export const metadata={title:'Rémi Bélanger — Espace de gestion privé'};

export default async function Gestion({searchParams}:{searchParams:Promise<{view?:string|string[]}>}){
  const allowed=await isTicOwner();
  const {view}=await searchParams;
  const initialView=readDestination(typeof view==='string'?view:null);
  return <><ConsoleStyles/>{allowed?<Console initialView={initialView} reviewLink={manualReviewLink()}/>:<ConsoleAccess locale="fr"/>}</>;
}
