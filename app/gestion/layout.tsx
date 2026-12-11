import {requireGoogleOwner} from '../google-auth';
export const dynamic='force-dynamic';
export default async function Layout({children}:{children:React.ReactNode}){await requireGoogleOwner('/gestion');return children;}
