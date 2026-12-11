import {sqliteTable,text,integer} from "drizzle-orm/sqlite-core";
export const requests=sqliteTable("requests",{id:text("id").primaryKey(),submissionKey:text("submission_key").notNull().unique(),createdAt:text("created_at").notNull(),updatedAt:text("updated_at").notNull(),name:text("name").notNull(),locale:text("locale").notNull().default(""),email:text("email").notNull(),phone:text("phone").notNull(),universe:text("universe").notNull(),description:text("description").notNull(),sector:text("sector").notNull(),status:text("status").notNull().default("Nouvelle"),draft:text("draft").notNull(),notes:text("notes").notNull().default(""),appointmentDate:text("appointment_date").notNull().default(""),appointmentTime:text("appointment_time").notNull().default(""),appointmentDuration:integer("appointment_duration").notNull().default(60),appointmentStatus:text("appointment_status").notNull().default("À préparer"),siteAddress:text("site_address").notNull().default(""),smsPhone:text("sms_phone").notNull().default(""),smsDraft:text("sms_draft").notNull().default(""),hidden:integer("hidden").notNull().default(0),revision:integer("revision").notNull().default(0)});
export const events=sqliteTable("request_events",{id:text("id").primaryKey(),requestId:text("request_id").notNull(),createdAt:text("created_at").notNull(),action:text("action").notNull()});

export const communications=sqliteTable("communications",{quoteData:text("quote_data"),id:text("id").primaryKey(),createdAt:text("created_at").notNull(),updatedAt:text("updated_at").notNull(),kind:text("kind").notNull(),locale:text("locale").notNull().default(""),status:text("status").notNull().default("Brouillon"),recipient:text("recipient").notNull(),subject:text("subject").notNull(),body:text("body").notNull(),projectType:text("project_type").notNull().default("À préciser"),amountCents:integer("amount_cents"),notes:text("notes").notNull().default(""),approvedBy:text("approved_by"),approvedAt:text("approved_at"),revision:integer("revision").notNull().default(0)});

export const oauthAccounts=sqliteTable('oauth_accounts',{
 email:text('email').primaryKey(),accessToken:text('access_token').notNull(),refreshToken:text('refresh_token'),expiresAt:integer('expires_at').notNull(),updatedAt:text('updated_at').notNull(),
});
const base=()=>({id:text('id').primaryKey(),created_at:text('created_at').notNull(),updated_at:text('updated_at').notNull(),revision:integer('revision').notNull().default(0)});
export const clients=sqliteTable('clients',{...base(),name:text('name').notNull(),email:text('email').notNull().default(''),phone:text('phone').notNull().default(''),address:text('address').notNull().default(''),locale:text('locale').notNull().default('fr'),notes:text('notes').notNull().default('')});
export const jobs=sqliteTable('jobs',{...base(),client_id:text('client_id').notNull().references(()=>clients.id),title:text('title').notNull(),address:text('address').notNull().default(''),sector:text('sector').notNull().default(''),appointment_time:text('appointment_time').notNull().default('09:00'),appointment_duration:integer('appointment_duration').notNull().default(60),status:text('status').notNull().default('Planifié'),progress:integer('progress').notNull().default(0),start_date:text('start_date').notNull().default(''),end_date:text('end_date').notNull().default(''),budget_cents:integer('budget_cents').notNull().default(0),notes:text('notes').notNull().default('')});
export const tasks=sqliteTable('tasks',{...base(),job_id:text('job_id').notNull().references(()=>jobs.id),title:text('title').notNull(),done:integer('done').notNull().default(0),due_date:text('due_date').notNull().default('')});
export const jobEvents=sqliteTable('job_events',{id:text('id').primaryKey(),job_id:text('job_id').notNull().references(()=>jobs.id),created_at:text('created_at').notNull(),action:text('action').notNull()});
export const employees=sqliteTable('employees',{...base(),name:text('name').notNull(),phone:text('phone').notNull().default(''),role:text('role').notNull().default(''),hourly_cents:integer('hourly_cents').notNull().default(0),active:integer('active').notNull().default(1)});
export const timesheets=sqliteTable('timesheets',{...base(),employee_id:text('employee_id').notNull().references(()=>employees.id),job_id:text('job_id').notNull().references(()=>jobs.id),date:text('date').notNull(),minutes:integer('minutes').notNull(),rate_cents:integer('rate_cents'),status:text('status').notNull().default('Planifié'),notes:text('notes').notNull().default('')});
export const suppliers=sqliteTable('suppliers',{...base(),name:text('name').notNull(),email:text('email').notNull().default(''),phone:text('phone').notNull().default(''),address:text('address').notNull().default(''),notes:text('notes').notNull().default('')});
export const materials=sqliteTable('materials',{...base(),name:text('name').notNull(),unit:text('unit').notNull().default('unité'),stock:integer('stock').notNull().default(0),minimum:integer('minimum').notNull().default(0),unit_cents:integer('unit_cents').notNull().default(0),supplier_id:text('supplier_id').references(()=>suppliers.id)});
export const purchaseOrders=sqliteTable('purchase_orders',{...base(),supplier_id:text('supplier_id').notNull().references(()=>suppliers.id),material_id:text('material_id').notNull().references(()=>materials.id),quantity:integer('quantity').notNull(),total_cents:integer('total_cents').notNull(),status:text('status').notNull().default('Brouillon'),notes:text('notes').notNull().default('')});
export const expenses=sqliteTable('expenses',{...base(),job_id:text('job_id').references(()=>jobs.id),date:text('date').notNull(),vendor:text('vendor').notNull(),category:text('category').notNull().default('Matériaux'),total_cents:integer('total_cents').notNull(),net_cost_cents:integer('net_cost_cents'),status:text('status').notNull().default('À payer'),notes:text('notes').notNull().default('')});
export const invoices=sqliteTable('invoices',{...base(),client_id:text('client_id').notNull().references(()=>clients.id),job_id:text('job_id').references(()=>jobs.id),number:text('number').notNull().unique(),description:text('description').notNull(),issued_date:text('issued_date').notNull(),due_date:text('due_date').notNull(),subtotal_cents:integer('subtotal_cents').notNull(),tax_milli:integer('tax_milli').notNull().default(14975),status:text('status').notNull().default('Brouillon'),notes:text('notes').notNull().default('')});
export const bankTransactions=sqliteTable('bank_transactions',{...base(),external_id:text('external_id').notNull().unique(),date:text('date').notNull(),description:text('description').notNull(),amount_cents:integer('amount_cents').notNull(),source:text('source').notNull(),reconciled:integer('reconciled').notNull().default(0)});
export const socialPosts=sqliteTable('social_posts',{...base(),job_id:text('job_id').notNull().references(()=>jobs.id),scheduled_date:text('scheduled_date').notNull(),platform:text('platform').notNull().default('Facebook'),strategy:text('strategy').notNull(),caption:text('caption').notNull(),status:text('status').notNull().default('À préparer'),photo_requested_at:text('photo_requested_at'),image_id:text('image_id'),image_prompt:text('image_prompt').notNull().default(''),published_url:text('published_url').notNull().default('')});
export const mediaFiles=sqliteTable('media_files',{id:text('id').primaryKey(),created_at:text('created_at').notNull(),filename:text('filename').notNull(),mime:text('mime').notNull(),size:integer('size').notNull(),kind:text('kind').notNull(),job_id:text('job_id').references(()=>jobs.id),expense_id:text('expense_id').references(()=>expenses.id),social_id:text('social_id').references(()=>socialPosts.id)});
export const smsDeliveries=sqliteTable('sms_deliveries',{id:text('id').primaryKey(),created_at:text('created_at').notNull(),recipient:text('recipient').notNull(),body:text('body').notNull(),status:text('status').notNull(),provider_id:text('provider_id'),error:text('error'),dedupe_key:text('dedupe_key').notNull().unique()});
export const gmailDrafts=sqliteTable('gmail_drafts',{id:text('id').primaryKey(),communication_id:text('communication_id').notNull(),revision:integer('revision').notNull(),gmail_id:text('gmail_id'),status:text('status').notNull(),created_at:text('created_at').notNull()});
export const agentRuns=sqliteTable('agent_runs',{id:text('id').primaryKey(),created_at:text('created_at').notNull(),status:text('status').notNull(),detail:text('detail').notNull().default('')});
export const mediaContents=sqliteTable('media_contents',{media_id:text('media_id').primaryKey().references(()=>mediaFiles.id),data_base64:text('data_base64').notNull()});
export const notifications=sqliteTable('notifications',{id:text('id').primaryKey(),created_at:text('created_at').notNull(),social_id:text('social_id').notNull().references(()=>socialPosts.id),message:text('message').notNull(),read_at:text('read_at'),email_status:text('email_status').notNull().default('off')});

export const growthPosts=sqliteTable('growth_posts',{
 ...base(),
 template:text('template').notNull(),
 job_id:text('job_id').references(()=>jobs.id),
 title:text('title').notNull(),
 caption:text('caption').notNull(),
 channel:text('channel').notNull().default('facebook'),
 scheduled_at:text('scheduled_at').notNull(),
 status:text('status').notNull().default('draft'),
 photo_at:text('photo_at'),
 photo_note:text('photo_note').notNull().default(''),
 photo_seen_at:text('photo_seen_at'),
 photo_email:text('photo_email').notNull().default('off'),
 asset_id:text('asset_id').references(()=>mediaFiles.id),
 visual:text('visual').notNull().default(''),
 remote_id:text('remote_id').notNull().default(''),
 delivery_note:text('delivery_note').notNull().default(''),
});
export const growthProspects=sqliteTable('growth_prospects',{
 ...base(),
 pool:text('pool').notNull(),
 name:text('name').notNull(),
 sector:text('sector').notNull(),
 email:text('email').notNull().default(''),
 phone:text('phone').notNull().default(''),
 source:text('source').notNull().default(''),
 eligible:integer('eligible').notNull().default(0),
 closed:integer('closed').notNull().default(0),
 first_day:text('first_day'),
 third_day:text('third_day'),
 seventh_day:text('seventh_day'),
});
export const growthPipeline=sqliteTable('growth_pipeline',{
 request_id:text('request_id').primaryKey().references(()=>requests.id),
 job_id:text('job_id').unique().references(()=>jobs.id),
 stage:integer('stage').notNull().default(0),
 revision:integer('revision').notNull().default(0),
 updated_at:text('updated_at').notNull(),
});
export const growthClosures=sqliteTable('growth_closures',{
 job_id:text('job_id').primaryKey().references(()=>jobs.id),
 created_at:text('created_at').notNull(),
 referral_code:text('referral_code').notNull().unique(),
 review_sent_at:text('review_sent_at'),
 referral_sent_at:text('referral_sent_at'),
});
export const growthChecks=sqliteTable('growth_checks',{
 id:text('id').primaryKey(),
 checked_at:text('checked_at').notNull(),
});
