import { parse } from 'csv-parse/sync';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { getClient } from '../db';
const transaction=z.object({id:z.string().min(1).max(200).optional(),date:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v=>!isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v),description:z.string().min(1).max(500),amount_cents:z.number().int().min(-1000000000).max(1000000000)});
function decimalCents(raw:string){
 const v=raw.replace(/[ $\u00a0]/g,'').replace(',','.');if(!/^-?\d+(\.\d{1,2})?$/.test(v))throw new Error('Montant invalide : '+raw.slice(0,30));return Math.round(Number(v)*100);
}
function cleanKey(v:string){return v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');}
export function parseStatement(csv:string){
 if(csv.length>2000000)throw new Error('Relevé trop long (2 Mo maximum).');
 const delimiter=csv.split('\n')[0].includes(';')?';':',';
 const rows=parse(csv,{columns:true,bom:true,skip_empty_lines:true,trim:true,delimiter,max_record_size:8000}) as Record<string,string>[];
 if(rows.length>2000)throw new Error('Maximum 2000 lignes par import.');
 return rows.map((raw)=>{
  const r=Object.fromEntries(Object.entries(raw).map(([k,v])=>[cleanKey(k),v]));
  const date=r.date||r.transactiondate||r.datedetransaction||r.datedelatransaction;
  const description=r.description||r.libelle||r.details||r.memo;
  const amount=r.amount||r.montant;const debit=r.debit||r.retrait,credit=r.credit||r.depot;
  if(!date||!description||(!amount&&!r.amountcents&&!debit&&!credit))throw new Error('Colonnes : date AAAA-MM-JJ, description/libellé, amount/montant signé ou débit/crédit ; id facultatif. Utilisez le modèle si nécessaire.');
  return transaction.parse({id:r.id||r.fitid||r.reference||undefined,date,description,amount_cents:r.amountcents?Number(r.amountcents):amount?decimalCents(amount):(credit?Math.abs(decimalCents(credit)):0)-(debit?Math.abs(decimalCents(debit)):0)});
 });
}
export function parseOFX(content:string){
 if(content.length>2000000||/<!DOCTYPE|<!ENTITY/i.test(content))throw new Error('OFX trop volumineux ou déclaration XML interdite.');
 if(!/<OFX[>\s]/i.test(content))throw new Error('Fichier OFX invalide.');
 const accounts=[...content.matchAll(/<ACCTID[^>]*>\s*([^<\r\n]*)/gi)].map(v=>v[1].trim());if(new Set(accounts).size>1)throw new Error('Importer un seul compte OFX par fichier.');
 const decode=(v:string)=>v.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'");
 const tag=(s:string,n:string)=>decode(s.match(new RegExp('<'+n+'[^>]*>\\s*([^<\\r\\n]*)','i'))?.[1].trim()||'');
 const blocks=[...content.matchAll(/<STMTTRN>([\s\S]*?)<\/STMTTRN>/gi)];
 if(!blocks.length||blocks.length>2000)throw new Error('OFX : entre 1 et 2000 opérations requises.');
 return blocks.map(m=>{const s=m[1],d=tag(s,'DTPOSTED').slice(0,8),id=tag(s,'FITID');if(!/^\d{8}$/.test(d)||!id)throw new Error('Chaque opération OFX doit avoir DTPOSTED et FITID.');
 return transaction.parse({id,date:d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6,8),description:[tag(s,'NAME'),tag(s,'MEMO')].filter(Boolean).join(' · ').slice(0,500)||tag(s,'TRNTYPE')||'Opération',amount_cents:decimalCents(tag(s,'TRNAMT'))});});
}
export function parseBankFile(content:string){return /<OFX[>\s]/i.test(content)?parseOFX(content):parseStatement(content);}
export async function importTransactions(raw:unknown[],source:string){
 const rows=z.array(transaction).max(2000).parse(raw),now=new Date().toISOString();
 const occurrences=new Map<string,number>();
 const statements=rows.map(row=>{
  const fingerprint=createHash('sha256').update(JSON.stringify([row.date,row.description,row.amount_cents])).digest('hex');
  const n=(occurrences.get(fingerprint)||0)+1;occurrences.set(fingerprint,n);
  const ext=source+':'+(row.id||fingerprint+':'+n);
  return {sql:'INSERT OR IGNORE INTO bank_transactions (id,created_at,updated_at,external_id,date,description,amount_cents,source) VALUES (?,?,?,?,?,?,?,?)',args:[crypto.randomUUID(),now,now,ext,row.date,row.description,row.amount_cents,source]};
 });
 if(!statements.length)return {added:0,skipped:0};
 const results=await getClient().batch(statements,'write'),added=results.reduce((s,r)=>s+r.rowsAffected,0);
 return {added,skipped:rows.length-added};
}
