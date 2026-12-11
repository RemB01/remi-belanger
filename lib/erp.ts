import { z } from 'zod';
const str = z.string().trim().max(4000), title = str.min(1).max(200), id = z.string().min(1).max(100);
const cents = z.number().int().min(0).max(1000000000), count=z.number().int().min(0).max(1000000);
const date=z.string().refine(v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v,'Date invalide');
const optDate=z.union([date,z.literal('')]);
const email=z.union([z.string().email().max(254),z.literal('')]);
export const erpSchemas = {
 clients:z.object({name:title,email,phone:str.max(40),address:str.max(500),locale:z.enum(['fr','en']),notes:str}),
 jobs:z.object({client_id:id,title,address:str.max(500),sector:str.max(150).default(''),appointment_time:z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).default('09:00'),appointment_duration:z.number().int().min(15).max(480).default(60),status:z.enum(['Planifié','En cours','En pause','Terminé']),progress:z.number().int().min(0).max(100),start_date:optDate,end_date:optDate,budget_cents:cents,notes:str}).refine(v=>!v.start_date||!v.end_date||v.end_date>=v.start_date,'Fin antérieure au début'),
 tasks:z.object({job_id:id,title,done:z.union([z.literal(0),z.literal(1)]),due_date:optDate}),
 employees:z.object({name:title,phone:str.max(40),role:str.max(100),hourly_cents:cents,active:z.union([z.literal(0),z.literal(1)])}),
 timesheets:z.object({employee_id:id,job_id:id,date,minutes:z.number().int().min(1).max(1440),status:z.enum(['Planifié','Validé']),notes:str}),
 suppliers:z.object({name:title,email,phone:str.max(40),address:str.max(500),notes:str}),
 materials:z.object({name:title,unit:title,stock:count,minimum:count,unit_cents:cents,supplier_id:id.nullable()}),
 purchase_orders:z.object({supplier_id:id,material_id:id,quantity:count.min(1),total_cents:cents,status:z.enum(['Brouillon','Commandé']),notes:str}),
 expenses:z.object({job_id:id.nullable(),date,vendor:title,category:title,total_cents:cents,net_cost_cents:cents.nullable().optional(),status:z.enum(['À payer','Payée']),notes:str}).refine(v=>v.net_cost_cents==null||v.net_cost_cents<=v.total_cents,'Le coût net ne peut pas dépasser le total payé'),
 invoices:z.object({client_id:id,job_id:id.nullable(),number:title.max(60),description:str.min(1),issued_date:date,due_date:date,subtotal_cents:cents,tax_milli:z.number().int().min(0).max(100000),status:z.enum(['Brouillon','Émise','Payée','Annulée']),notes:str}).refine(v=>v.due_date>=v.issued_date,'Échéance antérieure à la facture'),
 bank_transactions:z.object({external_id:str.min(1).max(300),date,description:title,amount_cents:z.number().int().min(-1000000000).max(1000000000),source:title,reconciled:z.union([z.literal(0),z.literal(1)])}),
 social_posts:z.object({job_id:id,scheduled_date:date,platform:z.enum(['Facebook','Instagram','LinkedIn']),strategy:str.min(1),caption:str.min(1),status:z.enum(['À préparer','Photo demandée','À valider','Publié']),image_prompt:str,published_url:z.union([z.string().url().max(1000).refine(v=>/^https:\/\//.test(v)),z.literal('')])}),
};
export type Entity = keyof typeof erpSchemas;
export const entities=Object.keys(erpSchemas) as Entity[];
export const invoiceTotal=(subtotal:number,bps:number)=>subtotal+Math.round(subtotal*bps/100000);
