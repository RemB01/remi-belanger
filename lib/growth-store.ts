import {database,getClient} from '../db';
import {sixWeekCalendar,localClock,shiftDay,posts,englishPosts,reviewURL} from './growth-content';

export type GrowthPost={
 id:string; revision:number; template:string; job_id:string|null; title:string; caption:string;
 channel:'facebook'|'instagram'|'google'; scheduled_at:string; status:string; photo_at:string|null;
 photo_note:string; photo_seen_at:string|null; photo_email:string; asset_id:string|null; visual:string;
 remote_id:string; delivery_note:string;
};
type Writer=Pick<ReturnType<typeof getClient>,'execute'>;
export const manualReviewLink=()=>{const url=reviewURL.safeParse(process.env.GOOGLE_REVIEW_URL);return url.success?url.data:null;};
export const publishableJob=`(template<>'completed' OR EXISTS(SELECT 1 FROM jobs j WHERE j.id=growth_posts.job_id AND
 (j.status='Terminé' OR EXISTS(SELECT 1 FROM invoices i WHERE i.job_id=j.id AND i.status IN ('Émise','Payée')))))`;
export const editablePost=(id:string,revision:number)=>database.prepare("SELECT * FROM growth_posts WHERE id=? AND revision=? AND status IN ('draft','approved')").bind(id,revision).first<GrowthPost>();

export async function startGrowth(now=new Date()){
 const timestamp=now.toISOString();
 const statements=sixWeekCalendar(now).map(post=>database.prepare(`INSERT OR IGNORE INTO growth_posts
  (id,created_at,updated_at,template,title,caption,scheduled_at,photo_note) VALUES (?,?,?,?,?,?,?,?)`)
  .bind('six:'+post.id,timestamp,timestamp,post.id,post.title,post.caption,post.scheduledAt,'photo' in post?post.photo:''));
 // Refresh the former stock copy and withdraw its approval if it was already scheduled.
 statements.push(database.prepare(`UPDATE growth_posts SET caption=?,status='draft',updated_at=?,revision=revision+1
  WHERE id='six:presentation' AND caption=? AND status IN ('draft','approved')`)
  .bind(posts[0].caption,timestamp,'Je suis Rémi Bélanger. Je prends en charge des travaux de construction, de rénovation, d’aménagement et d’entretien à Montréal et dans les environs. Parle-moi de ton projet pour qu’on voie ensemble la suite.'));
 statements.push(database.prepare("INSERT OR IGNORE INTO growth_checks(id,checked_at) VALUES ('roadmap-start',?)").bind(timestamp));
 await database.batch(statements);
}

export async function queueCompletedJobs(db:Writer,now:string){
 await db.execute({sql:`INSERT OR IGNORE INTO growth_closures(job_id,created_at,referral_code)
  SELECT j.id,?,'RB-'||upper(hex(randomblob(5))) FROM jobs j
  WHERE j.id NOT LIKE 'demo-%' AND (j.status='Terminé' OR EXISTS(
   SELECT 1 FROM invoices i WHERE i.job_id=j.id AND i.status IN ('Émise','Payée')
  ))`,args:[now]});
 await db.execute({sql:`INSERT OR IGNORE INTO growth_posts
  (id,created_at,updated_at,template,job_id,title,caption,channel,scheduled_at)
  SELECT 'job:'||job_id,?,?,'completed',job_id,'Travaux terminés',
  'J’ai terminé une intervention dans le Grand Montréal. Pour de la peinture, des joints, de l’entretien de toiture ou un petit travail, écris-moi pour qu’on voie ce qui est possible.','google',?
  FROM growth_closures`,args:[now,now,now]});
}

// Assign requests only to an active, real site. A photo request expires after 24 hours.
export async function queueGrowthPhotos(now:Date){
 const timestamp=now.toISOString();
 const horizon=shiftDay(localClock(now).date,8);
 await getClient().execute({sql:`UPDATE growth_posts
  SET job_id=COALESCE(job_id,(SELECT j.id FROM jobs j WHERE j.status='En cours'
    AND j.id NOT LIKE 'demo-%' AND trim(j.address)<>'' ORDER BY j.updated_at DESC LIMIT 1)),
    photo_at=?,updated_at=?,revision=revision+1
  WHERE status='draft' AND photo_at IS NULL AND asset_id IS NULL AND photo_note<>''
    AND scheduled_at<? AND (
      (job_id IS NULL AND EXISTS (SELECT 1 FROM jobs j WHERE j.status='En cours' AND j.id NOT LIKE 'demo-%' AND trim(j.address)<>''))
      OR EXISTS (SELECT 1 FROM jobs j WHERE j.id=growth_posts.job_id AND j.status='En cours' AND j.id NOT LIKE 'demo-%')
    )`,args:[timestamp,timestamp,horizon+'T00:00:00.000Z']});
}

export function photoFallbackCopy(post:GrowthPost){
 const translated=englishPosts[post.template];
 if(translated?.alternative&&post.caption===translated.caption)return translated.alternative;
 const source=posts.find(item=>item.id===post.template);
 return source&&'alternative' in source&&post.caption===source.caption?source.alternative:post.caption;
}

export async function growthSnapshot(){
 await startGrowth();
 const results=await Promise.all([
  database.prepare('SELECT * FROM growth_posts ORDER BY scheduled_at DESC LIMIT 250').all(),
  database.prepare('SELECT * FROM growth_prospects ORDER BY closed,updated_at DESC LIMIT 400').all(),
  database.prepare(`SELECT r.id,r.name,r.sector,r.status,r.appointment_status,r.appointment_date,p.job_id,p.revision,
   MAX(COALESCE(p.stage,0),CASE
    WHEN EXISTS (SELECT 1 FROM invoices i WHERE i.job_id=p.job_id AND i.status IN ('Émise','Payée')) THEN 6
    WHEN EXISTS (SELECT 1 FROM jobs j WHERE j.id=p.job_id AND j.status='Terminé') THEN 5
    WHEN p.job_id IS NOT NULL THEN 4
    WHEN r.appointment_date<>'' AND r.appointment_status<>'Annulé' THEN 2
    WHEN r.status<>'Nouvelle' THEN 1 ELSE 0 END) AS stage
   FROM requests r LEFT JOIN growth_pipeline p ON r.id=p.request_id WHERE r.hidden=0
   ORDER BY r.created_at DESC LIMIT 250`).all(),
  database.prepare("SELECT id,title,sector,address,status FROM jobs WHERE id NOT LIKE 'demo-%' ORDER BY updated_at DESC LIMIT 250").all(),
  database.prepare(`SELECT m.id,m.kind,m.job_id,m.created_at FROM media_files m
   JOIN media_contents c ON c.media_id=m.id WHERE m.kind IN ('avant','après') ORDER BY m.created_at DESC LIMIT 250`).all(),
  database.prepare(`SELECT g.*,j.title,c.name,c.locale,c.phone FROM growth_closures g JOIN jobs j ON j.id=g.job_id
   JOIN clients c ON c.id=j.client_id WHERE j.status='Terminé' OR EXISTS(
    SELECT 1 FROM invoices i WHERE i.job_id=j.id AND i.status IN ('Émise','Payée')
   ) ORDER BY g.created_at DESC LIMIT 250`).all(),
  database.prepare('SELECT * FROM growth_checks').all(),
 ]);
 const [posts,prospects,pipeline,jobs,photos,closures,checks]=results.map(r=>r.results);
 return {posts,prospects,pipeline,jobs,photos,closures,checks,day:localClock().date,reviewLink:manualReviewLink()};
}

export async function jobMargins(){
 const result=await database.prepare(`SELECT j.id,
  COALESCE(i.revenue,0) AS revenue,COALESCE(e.cost,0) AS expenses,COALESCE(t.cost,0) AS labour,
  COALESCE(e.estimated,0)+COALESCE(t.estimated,0) AS estimated,
  COALESCE(i.revenue,0)-COALESCE(e.cost,0)-COALESCE(t.cost,0) AS margin
  FROM jobs j
  LEFT JOIN (SELECT job_id,SUM(subtotal_cents) AS revenue FROM invoices WHERE status IN ('Émise','Payée') GROUP BY job_id) i ON i.job_id=j.id
  LEFT JOIN (SELECT job_id,SUM(COALESCE(net_cost_cents,total_cents)) AS cost,
    SUM(CASE WHEN net_cost_cents IS NULL THEN 1 ELSE 0 END) AS estimated
    FROM expenses GROUP BY job_id) e ON e.job_id=j.id
  LEFT JOIN (SELECT t.job_id,SUM(ROUND(t.minutes*COALESCE(t.rate_cents,n.hourly_cents)/60.0)) AS cost,
    SUM(CASE WHEN t.rate_cents IS NULL OR t.rate_cents=0 THEN 1 ELSE 0 END) AS estimated
    FROM timesheets t JOIN employees n ON n.id=t.employee_id WHERE t.status='Validé' GROUP BY t.job_id) t ON t.job_id=j.id`).all();
 return Object.fromEntries(result.results.map(row=>[String(row.id),row]));
}
