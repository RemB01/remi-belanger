import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn,execFileSync,type ChildProcess} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {encode} from 'next-auth/jwt';
import {erpSchemas,invoiceTotal} from '../lib/erp';
import {parseStatement,parseOFX,importTransactions} from '../lib/bank';
import {seal,unseal} from '../lib/secrets';
import {nativeSMSLink,phonePlatform,enRouteSMS,normalizePhone} from '../lib/sms';
import {imageType} from '../lib/uploads';
import {sectorKey,suggestSlots} from '../app/planning';
import {socialTemplate} from '../lib/social-template';
import {answerTurn,blankDraft,requestPayload} from '../app/vitrine/agent';
let folder:string,server:ChildProcess,cookie:string,db:typeof import('../db'),port=3219;
const origin='http://localhost:'+port;
const post=async(path:string,data:unknown,options:{cookie?:string;origin?:string}={})=>fetch(origin+path,{method:'POST',headers:{'Content-Type':'application/json',cookie:options.cookie??cookie,origin:options.origin??origin},body:JSON.stringify(data)});
before(async()=>{
 folder=await mkdtemp(join(tmpdir(),'remi-tests-'));
 process.env.DATABASE_URL='file:'+join(folder,'test.db');process.env.UPLOAD_DIR=join(folder,'uploads');process.env.NEXTAUTH_SECRET=randomBytes(40).toString('hex');process.env.NEXTAUTH_URL=origin;process.env.REMI_EMAIL='info.remibelanger@gmail.com';process.env.GOOGLE_CLIENT_ID='test';process.env.GOOGLE_CLIENT_SECRET='test';
 for(const file of ['db/migrate.ts','db/seed.ts','db/seed.ts'])execFileSync(process.execPath,['--import','tsx',file],{env:process.env,stdio:'pipe'});
 db=await import('../db');
 const jwt=await encode({secret:process.env.NEXTAUTH_SECRET,token:{email:process.env.REMI_EMAIL,name:'Test owner'},maxAge:3600});cookie='next-auth.session-token='+jwt;
 server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--port',String(port)],{env:process.env,stdio:'pipe'});
 let output='';server.stdout?.on('data',d=>{output+=d;});server.stderr?.on('data',d=>{output+=d;});
 for(let n=0;n<120;n++){try{if((await fetch(origin+'/')).ok)return;}catch{}if(server.exitCode!==null)throw new Error('Server failed: '+output);await new Promise(r=>setTimeout(r,250));}throw new Error('Server timeout: '+output);
});
after(async()=>{server?.kill('SIGTERM');db?.getClient().close();await rm(folder,{recursive:true,force:true});});
test('public FR/EN pages, signed owner session and spoofed platform headers',async()=>{
 for(const path of ['/','/en'])assert.equal((await fetch(origin+path)).status,200);
 const forbidden=await fetch(origin+'/api/gestion/erp',{headers:{'oai-authenticated-user-email':process.env.REMI_EMAIL!,'oai-authenticated-user-id':'forged'}});assert.equal(forbidden.status,403);
 const wrong=await encode({secret:process.env.NEXTAUTH_SECRET!,token:{email:'intruder@example.invalid'}});assert.equal((await fetch(origin+'/api/gestion/erp',{headers:{cookie:'next-auth.session-token='+wrong}})).status,403);
 assert.equal((await fetch(origin+'/api/gestion/erp',{headers:{cookie}})).status,200);
 assert.equal((await post('/api/gestion/erp',{}, {origin:'https://foreign.invalid'})).status,403);
 assert.match(await(await fetch(origin+'/gestion')).text(),/connexion/);
 const management=await fetch(origin+'/gestion',{headers:{cookie}});
 assert.equal(management.status,200);
 const overview=await management.text();
 assert.match(overview,/Vue d’ensemble/);
 assert.match(overview,/dashboard-console\.css/);
 assert.match(overview,/\/v70\/logo-rb\.jpg/);
 const invoices=await fetch(origin+'/en/gestion?view=factures',{headers:{cookie}});
 assert.equal(invoices.status,200);
 assert.match(await invoices.text(),/Finance and invoices/);
});
test('public bilingual enquiries and approval workflow preserve content and revisions',async()=>{
 for(const locale of ['fr','en']){
 const key=crypto.randomUUID();const payload={locale,key,name:'Client Test',email:locale+'@example.invalid',universe:'Aménagement',description:'Un projet de test',sector:'Montréal'};
 const r=await post('/api/demandes',payload);assert.equal(r.status,201);const id=(await r.json()).reference;
 assert.equal((await post('/api/demandes',payload)).status,200);
 const row=await db.database.prepare('SELECT locale,draft FROM requests WHERE id=?').bind(id).first<{locale:string;draft:string}>();assert.equal(row?.locale,locale);assert.match(row!.draft,locale==='en'?/^Hi /:/^Bonjour /);
 }
 const document={id:'',locale:'en',kind:'Réponse courriel',recipient:'client@example.invalid',subject:'Reviewed response',body:'Hello, thank you for your project enquiry.',project_type:'Résidentiel',amount_cents:null,notes:'Private',revision:0};
 let r=await post('/api/gestion/communications',{action:'save',document});assert.equal(r.status,201);const id=(await r.json()).id;
 assert.equal((await post('/api/gestion/communications',{action:'submit',id,revision:0})).status,200);
 assert.equal((await post('/api/gestion/communications',{action:'approve',id,revision:1})).status,200);
 let row=await db.database.prepare('SELECT * FROM communications WHERE id=?').bind(id).first();assert.equal(row?.status,'Approuvé');assert.equal(row?.approved_by,process.env.REMI_EMAIL);
 assert.equal((await post('/api/gestion/communications',{action:'save',document:{...document,id,revision:2,body:'Updated content'}})).status,200);
 row=await db.database.prepare('SELECT * FROM communications WHERE id=?').bind(id).first();assert.equal(row?.status,'Brouillon');assert.equal(row?.approved_by,null);
 assert.equal((await post('/api/gestion/gmail',{action:'draft',id,revision:3})).status,409);
});
test('additive migrations and idempotent seed preserve original request schema',async()=>{
 const row=await db.database.prepare('SELECT COUNT(*) AS n FROM materials').first<{n:number}>();assert.equal(row?.n,14);
 const cols=(await db.database.prepare('PRAGMA table_info(requests)').all()).results.map(r=>r.name);assert.ok(cols.includes('appointment_date'));assert.ok(cols.includes('locale'));
});
test('ERP validates relations and revisions; stock reception is atomic and cannot repeat',async()=>{
 const c=await post('/api/gestion/erp',{entity:'clients',action:'save',record:{name:'Client Test',email:'client@example.invalid',phone:'',address:'',locale:'en',notes:''}});assert.equal(c.status,200);const id=(await c.json()).id;
 const base={client_id:id,title:'Test job',address:'',status:'En cours',progress:50,start_date:'',end_date:'',budget_cents:10000,notes:''};
 let r=await post('/api/gestion/erp',{entity:'jobs',action:'save',record:{...base,client_id:'missing'}});assert.equal(r.status,400);
 r=await post('/api/gestion/erp',{entity:'jobs',action:'save',record:base});assert.equal(r.status,200);const jid=(await r.json()).id;
 r=await post('/api/gestion/erp',{entity:'jobs',action:'save',id:jid,revision:0,record:{...base,progress:60}});assert.equal(r.status,200);
 assert.equal((await post('/api/gestion/erp',{entity:'jobs',action:'save',id:jid,revision:0,record:base})).status,400);
 const order=await post('/api/gestion/erp',{entity:'purchase_orders',action:'save',record:{supplier_id:'supplier-rona',material_id:'material-0',quantity:7,total_cents:12000,status:'Commandé',notes:''}});const oid=(await order.json()).id;
 assert.equal((await post('/api/gestion/erp',{entity:'purchase_orders',action:'receive',id:oid,revision:0})).status,200);
 assert.equal((await post('/api/gestion/erp',{entity:'purchase_orders',action:'receive',id:oid,revision:0})).status,400);
 assert.equal((await db.database.prepare('SELECT stock FROM materials WHERE id=?').bind('material-0').first())?.stock,7);
 assert.equal((await db.database.prepare('SELECT COUNT(*) AS n FROM job_events WHERE job_id=?').bind(jid).first())?.n,2);
});
test('bank parser preserves signed cents, duplicates and invalid dates',async()=>{
 const csv='id,date,description,amount\nx,2026-11-23,Material,-125.50\ny,2026-11-23,Payment,250.00';const rows=parseStatement(csv);assert.equal(rows[0].amount_cents,-12550);
 assert.deepEqual(await importTransactions(rows,'test'),{added:2,skipped:0});assert.deepEqual(await importTransactions(rows,'test'),{added:0,skipped:2});
 assert.throws(()=>parseStatement('date,description,amount\n2026-02-30,Error,1.00'));
 assert.equal(invoiceTotal(10000,14975),11498);assert.equal(invoiceTotal(10001,14975),11499);
});
test('invoices reject cross-client jobs and printable HTML escapes content',async()=>{
 const record={client_id:'demo-client-residentiel',job_id:'demo-salle-bain',number:'TEST-1',description:'<script>alert(1)</script>',issued_date:'2026-11-23',due_date:'2026-12-23',subtotal_cents:10000,tax_milli:14975,status:'Brouillon',notes:'PRIVATE NOTE'};
 assert.equal((await post('/api/gestion/erp',{entity:'invoices',action:'save',record:{...record,client_id:'demo-client-commercial'}})).status,400);
 const r=await post('/api/gestion/erp',{entity:'invoices',action:'save',record});assert.equal(r.status,200);const id=(await r.json()).id;
 assert.equal((await fetch(origin+'/api/gestion/invoices/'+id)).status,403);
 const html=await(await fetch(origin+'/api/gestion/invoices/'+id,{headers:{cookie}})).text();assert.ok(html.includes('&lt;script&gt;'));assert.ok(!html.includes('PRIVATE NOTE'));
});
test('uploads are private and reject active file types',async()=>{
 assert.throws(()=>imageType(Buffer.from('<svg onload="alert(1)">')));
 const form=new FormData();form.set('parent_id','demo-salle-bain');form.set('kind','avant');form.set('file',new File([Buffer.from('89504e470d0a1a0a0000000000000000','hex')],'test.png',{type:'image/png'}));
 const r=await fetch(origin+'/api/gestion/media',{method:'POST',headers:{cookie,origin},body:form});assert.equal(r.status,200);const id=(await r.json()).id;
 assert.equal((await fetch(origin+'/api/gestion/media/'+id)).status,403);const image=await fetch(origin+'/api/gestion/media/'+id,{headers:{cookie}});assert.equal(image.headers.get('content-type'),'image/png');assert.equal(image.headers.get('cache-control'),'private, no-store');
});
test('social calendar is idempotent; missing mailbox config does not report success',async()=>{
 let r=await post('/api/gestion/social',{action:'calendar'});assert.equal(r.status,200);assert.ok((await r.json()).created>=3);
 r=await post('/api/gestion/social',{action:'calendar'});assert.equal((await r.json()).created,0);
 r=await post('/api/gestion/gmail',{action:'read'});assert.equal(r.status,401);
 assert.equal((await post('/api/gestion/gmail',{action:'send'})).status,400);
 assert.equal((await post('/api/cron/photo-requests',{})).status,401);
});
test('encrypted tokens reject tampering and native SMS links preserve both platforms safely',async()=>{
 const encrypted=seal('test-access-token');assert.ok(!encrypted.includes('test-access-token'));assert.equal(unseal(encrypted),'test-access-token');assert.throws(()=>unseal(encrypted.slice(0,-4)+'AAAA'));
 assert.equal(normalizePhone('(514) 555-0123'),'+15145550123');assert.throws(()=>normalizePhone('abc'));assert.throws(()=>nativeSMSLink('+15145550123?body=inject','Text'));
 const body='Bonjour Rémi & Alex ? # Chantier';for(const platform of ['ios','android'] as const){const link=nativeSMSLink('5145550123',body,platform);assert.ok(link.startsWith('sms:+15145550123'+(platform==='ios'?'&':'?')+'body='));assert.equal(decodeURIComponent(link.split('body=')[1]),body);}
 assert.equal(phonePlatform('iPhone'),'ios');assert.equal(phonePlatform('Mozilla','MacIntel',5),'ios');assert.equal(phonePlatform('Android'),'android');assert.match(enRouteSMS('Alex Tremblay'),/^Bonjour Alex,/);assert.ok(enRouteSMS('Alex').includes('~20 min'));
 const r=await post('/api/gestion/sms',{to:'5145550123',body});assert.equal(r.status,200);assert.equal((await r.json()).status,'prepared');
});
test('sector planner prioritizes matching postal areas and never overlaps appointments',async()=>{
 const entries=[{id:'one',date:'2026-12-01',time:'09:00',duration:60,address:'123 rue Test H4G 1A1',sector:'Verdun',name:'Alex'},{id:'other',date:'2026-12-01',time:'10:30',duration:60,address:'321 rue Autre H2X 1A1',sector:'Plateau'}];
 const slots=suggestSlots('987 rue Test H4G 2B2','',entries,60,'2026-11-23');assert.ok(slots.length);assert.equal(slots[0].sameSector,true);assert.equal(slots[0].date,'2026-12-01');assert.ok(slots.filter(s=>s.date==='2026-12-01').every(s=>!['09:00','09:30','10:00','10:30','11:00'].includes(s.time)));
 assert.equal(sectorKey('','Saint-Henri'),sectorKey('','saint henri'));const noSector=suggestSlots('','',entries,60,'2026-11-23');assert.ok(noSector.every(s=>!s.sameSector));
 const full=[{id:'full',date:'2026-12-01',time:'08:00',duration:540,address:'H4G 1A1',sector:''}];assert.ok(suggestSlots('H4G 2B2','',full,60,'2026-11-23').every(s=>s.date!=='2026-12-01'));
 const future=new Date(Date.now()+7*86400000).toISOString().slice(0,10);
 await db.database.prepare("UPDATE jobs SET start_date=?,address='123 Test H4G 1A1',appointment_time='09:00' WHERE title='Test job'").bind(future).run();
 const r=await post('/api/gestion/planning',{address:'987 Test H4G 2B2',sector:'',duration:60});assert.equal(r.status,200);const suggestions=(await r.json()).slots;assert.equal(suggestions[0].sameSector,true);assert.equal(suggestions[0].date,future);
 const request=await db.database.prepare('SELECT * FROM requests LIMIT 1').first();assert.ok(request);
 const saved=await fetch(origin+'/api/gestion/demandes',{method:'PATCH',headers:{cookie,origin,'Content-Type':'application/json'},body:JSON.stringify({...request,sector:'Verdun',appointment_date:future,appointment_time:'13:00',appointment_status:'À confirmer'})});assert.equal(saved.status,200);assert.equal((await db.database.prepare('SELECT sector FROM requests WHERE id=?').bind(String(request.id)).first())?.sector,'Verdun');

});
test('OFX SGML and XML signed amounts import without network or XML entities',async()=>{
 const block='<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261123120000[-5:EST]<TRNAMT>-125.50<FITID>bank-unique-1<NAME>Matériaux &amp; bois</STMTTRN>';
 const rows=parseOFX('OFXHEADER:100\n<OFX>'+block+'</OFX>');assert.equal(rows[0].amount_cents,-12550);assert.equal(rows[0].description,'Matériaux & bois');assert.equal(rows[0].date,'2026-11-23');
 assert.equal(parseOFX('<OFX><STMTTRN><DTPOSTED>20261123</DTPOSTED><TRNAMT>10.25</TRNAMT><FITID>x</FITID><NAME>Test</NAME></STMTTRN></OFX>')[0].amount_cents,1025);
 assert.throws(()=>parseOFX('<!DOCTYPE ofx SYSTEM "file:///etc/passwd"><OFX>'+block+'</OFX>'));assert.throws(()=>parseOFX('<OFX>'+block.replace('20261123','20260230')+'</OFX>'));
 const r=await post('/api/gestion/bank',{action:'import',account:'principal',content:'<OFX>'+block+'</OFX>'});assert.equal(r.status,200);assert.equal((await r.json()).added,1);
 assert.equal((await post('/api/gestion/bank',{action:'sync'})).status,400);
});
test('free RB templates are escaped, persisted privately, and photo alerts are idempotent',async()=>{
 const svg=socialTemplate('<script>bad()</script>','Projet & rénovation');assert.ok(!svg.includes('<script>'));assert.ok(svg.includes('&lt;script&gt;'));assert.ok(!svg.includes('https://'));assert.match(svg,/#082B57/);
 const job=await db.database.prepare("SELECT id FROM jobs WHERE title='Test job'").first<{id:string}>();assert.ok(job);
 const now=new Date().toISOString(),id='free-social-test';await db.database.prepare('INSERT INTO social_posts (id,created_at,updated_at,job_id,scheduled_date,strategy,caption) VALUES (?,?,?,?,?,?,?)').bind(id,now,now,job.id,'2026-01-01','Test','Texte').run();
 let r=await post('/api/gestion/social',{action:'sync'});assert.equal(r.status,200);await post('/api/gestion/social',{action:'sync'});assert.equal((await db.database.prepare('SELECT COUNT(*) AS n FROM notifications WHERE social_id=?').bind(id).first())?.n,1);
 assert.equal((await fetch(origin+'/api/gestion/notifications')).status,403);
 const postRow=await db.database.prepare('SELECT revision FROM social_posts WHERE id=?').bind(id).first<{revision:number}>();r=await post('/api/gestion/social',{action:'image',id,revision:postRow!.revision});assert.equal(r.status,200);const imageId=(await r.json()).imageId;
 const image=await fetch(origin+'/api/gestion/media/'+imageId,{headers:{cookie}});assert.equal(image.headers.get('content-type'),'image/svg+xml');assert.match(await image.text(),/Illustration graphique RB/);
 assert.ok((await db.database.prepare('SELECT data_base64 FROM media_contents WHERE media_id=?').bind(imageId).first())?.data_base64);
 const deleted=await fetch(origin+'/api/gestion/media/'+imageId,{method:'DELETE',headers:{cookie,origin}});assert.equal(deleted.status,200);assert.equal((await fetch(origin+'/api/gestion/media/'+imageId,{headers:{cookie}})).status,404);
});
test('Gmail verifies the mailbox, refreshes encrypted credentials and creates drafts without send',async()=>{
 const gmail=await import('../app/gmail-reception');const actual=globalThis.fetch;const seen:string[]=[];let wrong=true;
 await db.database.prepare('INSERT INTO oauth_accounts (email,access_token,refresh_token,expires_at,updated_at) VALUES (?,?,?,?,?)').bind(process.env.REMI_EMAIL!,seal('expired'),seal('refresh'),0,new Date().toISOString()).run();
 try{globalThis.fetch=async(input,init)=>{const url=String(input);seen.push(url);
 if(url.includes('oauth2.googleapis.com'))return Response.json({access_token:'new-access',expires_in:3600});
 if(url.endsWith('/profile'))return Response.json({emailAddress:wrong?'wrong@example.invalid':process.env.REMI_EMAIL});
 if(url.includes('messages?'))return Response.json({messages:[{id:'m1'}]});
 if(url.includes('messages/m1'))return Response.json({id:'m1',snippet:'Real mail snippet',payload:{headers:[{name:'From',value:'client@example.invalid'},{name:'Subject',value:'Project'}]}});
 if(url.endsWith('/drafts')&&init?.method==='POST'){
 const body=JSON.parse(String(init.body));const mime=Buffer.from(body.message.raw,'base64url').toString();assert.match(mime,/To: client@example.invalid/);assert.match(mime,/Content-Type: text\/plain; charset=UTF-8/);return Response.json({id:'draft-1'});
 }
 if(url.includes('drafts?'))return Response.json({drafts:[]});throw new Error('Unexpected provider path: '+url);
 };
 await assert.rejects(gmail.readRemiMailbox(),/ne correspond pas/);assert.equal(seen.filter(x=>x.includes('messages')).length,0);
 wrong=false;const result=await gmail.readRemiMailbox();assert.equal(result.inbox[0].subject,'Project');
 assert.equal((await gmail.createGmailDraft({recipient:'client@example.invalid',subject:'Réponse',body:'Bonjour'})).id,'draft-1');
 await assert.rejects(gmail.createGmailDraft({recipient:'client@example.invalid',subject:'Bad\r\nBcc: other@example.invalid',body:'Text'}));
 assert.ok(!seen.some(x=>x.includes('/send')));const row=await db.database.prepare('SELECT access_token FROM oauth_accounts WHERE email=?').bind(process.env.REMI_EMAIL!).first<{access_token:string}>();assert.equal(unseal(row!.access_token),'new-access');
 }finally{globalThis.fetch=actual;}
});
test('ERP ranges and dates are validated',()=>{
 assert.equal(erpSchemas.tasks.safeParse({job_id:'x',title:'T',done:0,due_date:'2026-02-30'}).success,false);
 assert.equal(erpSchemas.timesheets.safeParse({employee_id:'x',job_id:'y',date:'2026-11-23',minutes:1441,status:'Validé',notes:''}).success,false);
});

test('growth remains private and seeds six distinct Montréal slots and four prospect pools',async()=>{
 assert.equal((await fetch(origin+'/api/gestion/growth')).status,403);
 assert.equal((await post('/api/gestion/growth',{action:'refresh'},{origin:'https://foreign.invalid'})).status,403);
 assert.equal((await fetch(origin+'/api/cron/growth')).status,401);
 const r=await fetch(origin+'/api/gestion/growth',{headers:{cookie}});
 assert.equal(r.status,200);
 const snap=await r.json();
 assert.equal(new Set(snap.posts.filter((p:{id:string})=>p.id.startsWith('six:')).map((p:{scheduled_at:string})=>p.scheduled_at)).size,6);
 assert.equal(new Set(snap.prospects.map((p:{pool:string})=>p.pool)).size,4);
 assert.equal(snap.publishers.facebook,false);
 const {scheduledInstant,localClock,nextRelance}=await import('../lib/growth-content');
 assert.equal(scheduledInstant('2026-01-13','18:30'),'2026-01-13T23:30:00.000Z');
 assert.equal(scheduledInstant('2026-07-14','18:30'),'2026-07-14T22:30:00.000Z');
 assert.deepEqual(localClock('2026-07-14T22:30:00.000Z'),{date:'2026-07-14',time:'18:30'});
 assert.throws(()=>scheduledInstant('2026-03-08','02:30'));
 assert.deepEqual(nextRelance({closed:0,first_day:'2026-12-30',third_day:'2027-01-02',seventh_day:null}),{step:7,date:'2027-01-06'});
});

test('job completion queues referrals, Google draft and job-level net margin exactly once',async()=>{
 const client=await post('/api/gestion/erp',{action:'save',entity:'clients',record:{name:'Croissance Test',email:'',phone:'5145550123',locale:'fr',address:'',notes:''}});
 assert.equal(client.status,200);
 const client_id=(await client.json()).id;
 const record={client_id,title:'Test fermeture',address:'123 Test H2X 1A1',sector:'Montréal',status:'Terminé',progress:100,start_date:'',end_date:'',budget_cents:0,notes:''};
 const job=await post('/api/gestion/erp',{action:'save',entity:'jobs',record});
 assert.equal(job.status,200);
 const job_id=(await job.json()).id;
 await db.database.prepare("UPDATE employees SET hourly_cents=3000 WHERE id='employee-remi'").run();
 const hours=await post('/api/gestion/erp',{action:'save',entity:'timesheets',record:{job_id,employee_id:'employee-remi',date:'2026-12-10',minutes:180,status:'Validé',notes:''}});
 assert.equal(hours.status,200);
 await db.database.prepare("UPDATE employees SET hourly_cents=5000 WHERE id='employee-remi'").run();
 const cost=await post('/api/gestion/erp',{action:'save',entity:'expenses',record:{job_id,date:'2026-12-10',vendor:'Matériaux',category:'Matériaux',total_cents:28744,net_cost_cents:25000,status:'Payée',notes:''}});
 assert.equal(cost.status,200);
 const bill=await post('/api/gestion/erp',{action:'save',entity:'invoices',record:{job_id,client_id,issued_date:'2026-12-10',due_date:'2027-01-10',number:'TEST-GROWTH',subtotal_cents:100000,tax_milli:14975,description:'Travaux',status:'Émise',notes:''}});
 assert.equal(bill.status,200);
 const snap=await(await fetch(origin+'/api/gestion/erp',{headers:{cookie}})).json();
 assert.deepEqual(snap.margins[job_id],{id:job_id,revenue:100000,expenses:25000,labour:9000,estimated:0,margin:66000});
 const closure=await db.database.prepare('SELECT referral_code FROM growth_closures WHERE job_id=?').bind(job_id).first<{referral_code:string}>();
 assert.match(closure!.referral_code,/^RB-[A-F0-9]{10}$/);
 const snapshot=await(await fetch(origin+'/api/gestion/growth',{headers:{cookie}})).json();
 assert.equal(snapshot.posts.filter((p:{job_id:string;channel:string;status:string})=>p.job_id===job_id&&p.channel==='google'&&p.status==='draft').length,1);
 assert.equal(snapshot.closures.filter((p:{job_id:string})=>p.job_id===job_id).length,1);
});

test('missing photo gets a real PNG at 24 h and publication requires approval plus a configured channel',async()=>{
 const id='six:before-after';
 const time=Date.now();
 await db.database.prepare("UPDATE growth_posts SET photo_at=?,scheduled_at=? WHERE id=?")
  .bind(new Date(time-86300000).toISOString(),new Date(time-3600000).toISOString(),id).run();
 const {syncGrowth}=await import('../lib/growth-publishing');
 assert.equal((await syncGrowth({now:new Date(time)})).generated,0);
 assert.equal((await syncGrowth({now:new Date(time+300000)})).generated,1);
 let row=await db.database.prepare('SELECT * FROM growth_posts WHERE id=?').bind(id).first<{revision:number;asset_id:string;caption:string;status:string}>();
 assert.match(row!.caption,/Comment préparer un avant\/après/);
 const png=await fetch(origin+'/api/gestion/media/'+row!.asset_id,{headers:{cookie}});
 assert.equal(png.headers.get('content-type'),'image/png');
 assert.equal(imageType(Buffer.from(await png.arrayBuffer())).ext,'png');
 assert.equal(row!.status,'draft');
 assert.equal((await post('/api/gestion/growth',{action:'approve',id,revision:row!.revision,confirmed:false})).status,400);
 assert.equal((await post('/api/gestion/growth',{action:'approve',id,revision:row!.revision,confirmed:true})).status,200);
 assert.equal((await syncGrowth({now:new Date(time+300000),publish:true})).published,0);
 const restore=globalThis.fetch;
 process.env.GROWTH_WEBHOOK_URL='https://growth.example.invalid/approved';
 process.env.GROWTH_WEBHOOK_SECRET='test-secret';
 let callbacks=0;
 globalThis.fetch=async(input,init)=>{
  assert.equal(String(input),process.env.GROWTH_WEBHOOK_URL);
  const body=JSON.parse(String(init?.body));
  assert.equal(body.postId,id);
  assert.equal(body.image.mime,'image/png');
  callbacks++;
  return Response.json({published:true,id:'remote-test'});
 };
 try{
  assert.equal((await syncGrowth({now:new Date(time+300000),publish:true})).published,1);
  assert.equal((await syncGrowth({now:new Date(time+300000),publish:true})).published,0);
  assert.equal(callbacks,1);
 }finally{
  globalThis.fetch=restore;
  delete process.env.GROWTH_WEBHOOK_URL;delete process.env.GROWTH_WEBHOOK_SECRET;
 }
 row=await db.database.prepare('SELECT * FROM growth_posts WHERE id=?').bind(id).first();
 assert.equal(row?.status,'published');
});

test('prospect qualification blocks drafts until verified and follows the recorded J+3 deadline',async()=>{
 const base={action:'save-prospect',pool:'courtiers',name:'Contact Test',sector:'Verdun',email:'contact@example.invalid',phone:'5145550123',eligible:false,closed:false,source:''};
 assert.equal((await post('/api/gestion/growth',base)).status,200);
 const record=await db.database.prepare('SELECT id,revision FROM growth_prospects WHERE email=?').bind(base.email).first<{id:string;revision:number}>();
 assert.ok(record);
 assert.equal((await post('/api/gestion/growth',{...record,action:'sent'})).status,400);
 assert.equal((await post('/api/gestion/growth',{...base,...record,eligible:true,source:'Accord de test consigné'})).status,200);
 assert.equal((await post('/api/gestion/growth',{...record,revision:1,action:'sent'})).status,200);
 assert.equal((await post('/api/gestion/growth',{...record,revision:2,action:'sent'})).status,400);
 const graphic=await post('/api/gestion/growth',{action:'ad-image',service:'Petits travaux & Homme à tout faire',area:'Verdun',channel:'kijiji'});
 assert.equal(graphic.headers.get('content-type'),'image/png');
});

test('public bilingual pages render the approved V79 and use the current guide audio',async()=>{
 const {slogan}=await import('../public/rb-services.mjs');
 for(const locale of ['fr','en'] as const){
  const response=await fetch(origin+(locale==='fr'?'/':'/en'));
  assert.equal(response.status,200);
  const html=(await response.text()).replace(/&#x27;/g,"'");
  assert.match(html,/class="v62-opening"/);
  assert.match(html,/\/v70\/logo-rb\.jpg/);
  assert.match(html,/\/v65\/layout\.css/);
  const [trade, quote]=slogan[locale].split(' — ', 2);
  assert.match(html,/<span class="rb-header-name">Rémi Bélanger<\/span>/);
  assert.ok(html.includes('<h1 id="v62-home-title" class="rb-opening-trade">'+trade+'</h1>'),locale);
  assert.ok(html.includes('<p class="rb-opening-quote"><q>'+quote+'</q></p>'),locale);
  assert.ok(html.includes('<p class="rb-opening-proof">'+(locale==='fr'
   ? 'Je prépare le travail avec rigueur, je choisis la bonne technique et je soigne les finitions.'
   : 'I plan the work carefully, choose the right technique and pay attention to the finishing touches.')+'</p>'),locale);
  assert.doesNotMatch(html,/Saint[-‑– ]Bruno|25\s+ans|300\s+(projets|projects)|25[,\s]?000|100\s*%\s*(à temps|on time)|satisfaction\s*5\s*\/\s*5/i);
  for(const clip of ['agent','expertise']){
   const audio=await fetch(origin+'/v79/voix/'+locale+'-'+clip+'.mp3');
   assert.equal(audio.status,200,clip);
   assert.match(audio.headers.get('content-type')||'',/audio\/mpeg/);
  }
 }
});

test('V79 guide converts each localized request into the same four dashboard service values',async()=>{
 const {serviceProfiles}=await import('../public/rb-services.mjs');
 const messages={
  fr:['Réparer une membrane de toiture','Repeindre la chambre','Refaire les joints du gypse','Monter une étagère et réparer une porte'],
  en:['Fix a roofing membrane','Paint the living room','Taping drywall joints','Assembly of a shelf and small repairs'],
 };
 for(const locale of ['fr','en'] as const){
  for(const [index,work] of messages[locale].entries()){
   const turn=answerTurn(blankDraft,0,work,locale);
   assert.equal(turn.step,1);
   assert.equal(requestPayload(turn.draft,locale,'','').universe,serviceProfiles[index].value);
  }
  let turn=answerTurn(blankDraft,0,'Xxxx',locale);
  assert.equal(turn.step,0);
  turn=answerTurn({...blankDraft,name:'Camille'},5,'adresse invalide',locale);
  assert.equal(turn.step,5);
  assert.equal(turn.draft.email,'');
 }
});

test('new website enquiries atomically prepare a private mail addressed to info in the client language',async()=>{
 const {serviceProfiles}=await import('../public/rb-services.mjs');
 for(const locale of ['fr','en'] as const){
  const payload={locale,key:crypto.randomUUID(),name:'Visite test',email:locale+'-intake@example.invalid',universe:serviceProfiles[1].value,description:'[Précision] Murs à peindre.',sector:'Verdun'};
  const responses=await Promise.all([post('/api/demandes',payload),post('/api/demandes',payload)]);
  assert.deepEqual(responses.map(r=>r.status).sort(),[200,201]);
  const [a,b]=await Promise.all(responses.map(r=>r.json()));
  assert.equal(a.reference,b.reference);
  const record=await db.database.prepare('SELECT locale,universe FROM requests WHERE id=?').bind(a.reference).first();
  assert.equal(record?.locale,locale);
  assert.equal(record?.universe,'Peinture');
  const draft=await db.database.prepare('SELECT recipient,status,kind,subject,body FROM communications WHERE id=?').bind('intake:'+a.reference).first();
  assert.equal(draft?.recipient,'info.remibelanger@gmail.com');
  assert.equal(draft?.status,'À valider');
  assert.equal(draft?.kind,'Avis de demande du site');
  assert.match(String(draft?.subject),locale==='en'?/^New website enquiry/:/^Nouvelle demande du site/);
  assert.match(String(draft?.body),locale==='en'?/Work : Painting/:/Type de travaux : Peinture/);
  assert.ok(String(draft?.body).includes(payload.description));
  assert.equal((await fetch(origin+'/api/gestion/communications')).status,403);
  assert.equal((await post('/api/gestion/communications',{action:'approve',id:'intake:'+a.reference,revision:0})).status,200);
 }
});
