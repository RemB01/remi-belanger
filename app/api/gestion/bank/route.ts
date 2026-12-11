import {readText} from '../../../../lib/http';
import {isTicOwner,sameOrigin} from '../../../tic-auth';
import {parseBankFile,importTransactions} from '../../../../lib/bank';
export async function POST(r:Request){
 if(!await isTicOwner()||!sameOrigin(r))return Response.json({error:'Accès refusé.'},{status:403});
 try{const d=JSON.parse(await readText(r,2300000));if(d.action!=='import'||typeof d.content!=='string')throw new Error('Choisir un relevé CSV ou OFX. Aucun connecteur bancaire payant.');
 const account=typeof d.account==='string'?d.account.trim():'';if(!/^[a-zA-Z0-9_-]{1,40}$/.test(account))throw new Error('Donnez un nom stable au compte (lettres, chiffres, tirets).');
 // Same namespace across formats: stable IDs dedupe across CSV/OFX when supplied.
 return Response.json(await importTransactions(parseBankFile(d.content),'bank:'+account),{headers:{'Cache-Control':'private, no-store'}});
 }catch(e){return Response.json({error:e instanceof Error?e.message:'Import impossible.'},{status:400});}
}
