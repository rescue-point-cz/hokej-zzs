import {plan10} from './draw10.mjs'
export async function readSchedule10(db){
 if(!await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='velin_schedule10'").first())return null
 const row=await db.prepare('SELECT rev,body FROM velin_schedule10 WHERE year=2027').first()
 return row?{rev:row.rev,plan:JSON.parse(row.body)}:null
}
export async function saveSchedule10(db,b,hash){
 const {plan:p,rev,account}=b
 if(!Number.isSafeInteger(rev)||rev<0||!p)return 400
 try{plan10(p)}catch{return 400}
 const {seeds,groups,game,ice,rest}=p
 const days=p.days.map(({start,count,after,pause})=>({start,count,after,pause}))
 const r=p.draw?.rating
 const rating=r&&{weights:r.weights,bonus:r.bonus,keys:r.keys,manual:r.manual}
 const body=JSON.stringify({seeds,groups,game,ice,rest,days,draw:p.draw&&{mode:p.draw.mode,order:p.draw.order,rating}})
 await db.prepare('CREATE TABLE IF NOT EXISTS velin_schedule10(year INTEGER PRIMARY KEY, rev INTEGER NOT NULL,body TEXT NOT NULL,author TEXT,stamp INTEGER)').run()
 const [saved]=await db.batch([
  db.prepare(`INSERT INTO velin_schedule10(year,rev,body,author,stamp)
   SELECT 2027,?,?,?,unixepoch()
   WHERE COALESCE((SELECT rev FROM velin_schedule10 WHERE year=2027),0)=?
   AND EXISTS(SELECT 1 FROM tournaments WHERE year=2027 AND phase IN ('open','draft'))
   AND EXISTS(SELECT 1 FROM velin_sessions s JOIN users u ON u.id=s.account JOIN velin_roles a ON u.id=a.account
    WHERE s.digest=? AND s.expires_at>unixepoch() AND u.active=1 AND u.id=? AND a.year=2027 AND a.role IN ('organizer','admin'))
   AND (SELECT COUNT(*) FROM registrations WHERE year=2027 AND status='confirmed')=?
   AND (SELECT COUNT(*) FROM registrations WHERE year=2027 AND status='confirmed' AND team IN (${seeds.map(()=>'?').join(',')}))=?
   ON CONFLICT(year) DO UPDATE SET rev=excluded.rev,body=excluded.body,author=excluded.author,stamp=excluded.stamp`)
   .bind(rev+1,body,account,rev,hash,account,seeds.length,...seeds,seeds.length),
  db.prepare("INSERT INTO audit_log(year,actor,action,object_id) SELECT 2027,?,'saveSchedule','2027' WHERE changes()=1").bind(account)
 ])
 return saved.meta.changes===1?200:409
}
