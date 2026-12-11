import {requireGoogleOwner} from '../../google-auth';
export const dynamic='force-dynamic';
export default async function Layout({children}:{children:React.ReactNode}){await requireGoogleOwner('/en/gestion');return children;}
