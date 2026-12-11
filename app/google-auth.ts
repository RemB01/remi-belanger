import {getOwner} from '../auth';
import {redirect} from 'next/navigation';
export async function requireGoogleOwner(returnTo='/gestion'){
 const user=await getOwner();if(user)return user;
 redirect('/connexion?callbackUrl='+encodeURIComponent(returnTo.startsWith('/')&&!returnTo.startsWith('//')?returnTo:'/gestion'));
}
