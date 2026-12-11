import {manualReviewLink} from '../../../lib/growth-store';
import {isTicOwner} from '../../tic-auth';
import Console from '../../gestion/console';
import {ConsoleAccess,ConsoleStyles} from '../../gestion/console-access';
import {readDestination} from '../../gestion/console-views';

export const dynamic='force-dynamic';
export const metadata={title:'Rémi Bélanger — Private dashboard'};

export default async function GestionEnglish({searchParams}:{searchParams:Promise<{view?:string|string[]}>}){
  const allowed=await isTicOwner();
  const {view}=await searchParams;
  const initialView=readDestination(typeof view==='string'?view:null);
  return <><ConsoleStyles/>{allowed?<Console locale="en" initialView={initialView} reviewLink={manualReviewLink()}/>:<ConsoleAccess locale="en"/>}</>;
}
