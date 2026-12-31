import {check12} from './score11.mjs'
import {setup11} from './reports11.mjs'
import {plan10} from './draw10.mjs'
export async function readSchedule10(db){
 if(!await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='velin_schedule10'").first())return null
 const row=await db.prepare('SELECT rev,body FROM velin_schedule10 WHERE year=2027').first()
 if(!row)return null
 const {lock,...plan}=JSON.parse(row.body)
 const value={rev:row.rev,plan}
 if(lock)value.lock=lock
 if(await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='velin_schedule_events10'").first()){
  const events=(await db.prepare("SELECT rev,actor,stamp,operation,reason FROM velin_schedule_events10 WHERE year=2027 AND rev<=? ORDER BY rev DESC LIMIT 20").bind(row.rev).all()).results
  if(events.length)value.events=events
 }
 return value
}
export async function saveSchedule10(db,b,hash){
 const {plan:p,rev,account}=b
 if(!Number.isSafeInteger(rev)||rev<0||!p)return 400
 try{plan10(p);check12(p.rules,p.game)}catch{return 400}
 const {seeds,groups,game,ice,rest}=p
 const days=p.days.map(({start,count,after,pause})=>({start,count,after,pause}))
 const r=p.draw?.rating
 const rating=r&&{weights:r.weights,bonus:r.bonus,keys:r.keys,manual:r.manual}
 const body=JSON.stringify({seeds,groups,game,ice,rest,days,rules:p.rules,draw:p.draw&&{mode:p.draw.mode,order:p.draw.order,rating}})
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
   ON CONFLICT(year) DO UPDATE SET rev=excluded.rev,body=excluded.body,author=excluded.author,stamp=excluded.stamp
   WHERE json_type(velin_schedule10.body,'$.lock') IS NULL`)
   .bind(rev+1,body,account,rev,hash,account,seeds.length,...seeds,seeds.length),
  db.prepare("INSERT INTO audit_log(year,actor,action,object_id) SELECT 2027,?,'saveSchedule','2027' WHERE changes()=1").bind(account)
 ])
 return saved.meta.changes===1?200:409
}

// Revision-checked state transitions. The only editable row is the current proposal.
// Confirmed versions stay in the event table even after a correction.
export async function transition10(db,b,hash){
 const {rev,account}=b,locking=b.action==='lockSchedule'
 if(!Number.isSafeInteger(rev)||rev<1)return 400
 const saved=await readSchedule10(db)
 if(!saved||saved.rev!==rev||!!saved.lock===locking)return 409
 const plan=saved.plan
 let body=plan,reason=''
 const now=Math.floor(Date.now()/1000)
 if(locking){
  if(!plan.draw)return 409
  const {teams,starts}=b
  if(typeof starts!=='string'||!Array.isArray(teams)||teams.length!==plan.seeds.length||
    teams.some((t,i)=>t?.id!==plan.seeds[i]||typeof t.label!=='string'||!t.label.trim()))return 400
  const {groups,games,preliminary}=plan10(plan)
  const lock={at:now,by:account,starts,teams:teams.map(({id,label})=>({id,label})),
    schedule:{groups,preliminary,games:games.map(({possible,...game})=>game)}}
  body={...plan,lock}
 }else{
  if(typeof b.reason!=='string'||b.reason.trim().length<5||b.reason.length>240)return 400
  reason=b.reason.trim()
 }
 await db.prepare(`CREATE TABLE IF NOT EXISTS velin_schedule_events10(
 year INTEGER,rev INTEGER,actor TEXT,stamp INTEGER,operation TEXT,reason TEXT,snapshot TEXT,
 PRIMARY KEY(year,rev))`).run()
 const roster=locking?`AND (SELECT COUNT(*) FROM registrations WHERE year=2027 AND status='confirmed')=?
 AND (SELECT COUNT(*) FROM json_each(?) j JOIN registrations r ON r.team=json_extract(j.value,'$.id')
    WHERE r.year=2027 AND r.status='confirmed' AND r.label=json_extract(j.value,'$.label'))=?
 AND EXISTS(SELECT 1 FROM tournaments WHERE year=2027 AND starts=?)`:''
 if(!locking)await setup11(db)
 const [result]=await db.batch([
  db.prepare(`UPDATE velin_schedule10 SET rev=rev+1,author=?,stamp=?,body=?
   WHERE year=2027 AND rev=? AND json_type(body,'$.lock') IS ${locking?'':'NOT '}NULL
   AND EXISTS(SELECT 1 FROM tournaments WHERE year=2027 AND phase IN ('open','draft'))
   AND EXISTS(SELECT 1 FROM velin_sessions s JOIN users u ON u.id=s.account JOIN velin_roles a ON u.id=a.account
    WHERE s.digest=? AND s.expires_at>unixepoch() AND u.active=1 AND u.id=? AND a.year=2027 AND a.role='admin')
   ${locking?'':'AND NOT EXISTS(SELECT 1 FROM velin_reports11 WHERE year=2027 AND rev=velin_schedule10.rev)'}
   ${roster}`).bind(account,now,JSON.stringify(body),rev,hash,account,...(locking?[b.teams.length,JSON.stringify(body.lock.teams),b.teams.length,b.starts]:[])),
  db.prepare(`INSERT INTO velin_schedule_events10 SELECT year,rev,author,stamp,?,?,body FROM velin_schedule10
   WHERE year=2027 AND changes()=1`).bind(b.action,reason),
  db.prepare("INSERT INTO audit_log(year,actor,action,object_id) SELECT 2027,?,?,? WHERE changes()=1").bind(account,b.action,'2027/'+(rev+1))
 ])
 return result.meta.changes===1?200:409
}
