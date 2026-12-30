import {sheets09} from './teams06.mjs'
import {step11} from './score11.mjs'
export async function setup11(db){
 await db.prepare(`CREATE TABLE IF NOT EXISTS velin_reports11(
 year INTEGER,rev INTEGER,game INTEGER,v INTEGER,body TEXT,op TEXT,actor TEXT,stamp INTEGER,
 PRIMARY KEY(year,rev,game,v))`).run()
}
export async function read11(db,s){
 if(!s?.lock)return null
 const {teams,schedule,starts}=s.lock
 const records={}
 if(await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='velin_reports11'").first()){
  const rows=await db.prepare(`SELECT game,body FROM velin_reports11 WHERE year=2027 AND rev=? AND
   (game,v) IN (SELECT game,max(v) FROM velin_reports11 WHERE year=2027 AND rev=? GROUP BY game)`).bind(s.rev,s.rev).all()
  for(const row of rows.results)records[row.game]=JSON.parse(row.body)
 }
 return {rev:s.rev,teams,starts,games:schedule.games,records}
}
export async function record11(db,b,s,hash,admin){
 const {rev,game,v,op,account}=b
 if(![rev,game,v].every(Number.isSafeInteger)||game<1||v<0||typeof op!=='string')return 400
 if(!s?.lock||s.rev!==rev)return 409
 const m=s.lock.schedule.games[game-1]
 if(!m||m.rank||m.no!==game)return 400
 if(op==='reopen'&&!admin)return 403
 await setup11(db)
 const last=await db.prepare('SELECT body FROM velin_reports11 WHERE year=2027 AND rev=? AND game=? ORDER BY v DESC LIMIT 1').bind(rev,game).first()
 const prev=last?JSON.parse(last.body):null
 if((prev?.v||0)!==v)return 409
 // Freeze the approved shirt numbers at faceoff so later edits cannot reassign events.
 let squads
 if(!prev?.squads){
  const sheets=await sheets09(db,{id:account},true)
  squads=m.pair.map(team=>(sheets.find(t=>t.id==='reg:'+team&&t.state==='approved')?.players||[])
   .map(({name,num,pos})=>({name,num,pos})))
 }
 const next=step11(prev,op,admin,b.event,squads)
 if(!next)return 400
 const [saved]=await db.batch([
  db.prepare(`INSERT INTO velin_reports11 SELECT 2027,?,?,?,?,?,?,unixepoch()
   WHERE COALESCE((SELECT max(v) FROM velin_reports11 WHERE year=2027 AND rev=? AND game=?),0)=?
   AND NOT EXISTS(SELECT 1 FROM velin_reports11 x WHERE x.year=2027 AND x.rev=? AND x.game<>?
    AND x.v=(SELECT max(y.v) FROM velin_reports11 y WHERE y.year=x.year AND y.rev=x.rev AND y.game=x.game)
    AND json_extract(x.body,'$.state') IN ('live','pause'))
   AND EXISTS(SELECT 1 FROM velin_schedule10 WHERE year=2027 AND rev=? AND json_type(body,'$.lock')='object')
   AND EXISTS(SELECT 1 FROM tournaments WHERE year=2027 AND phase IN ('open','draft'))
   AND EXISTS(SELECT 1 FROM velin_sessions s JOIN users u ON u.id=s.account JOIN velin_roles a ON u.id=a.account
    WHERE s.digest=? AND s.expires_at>unixepoch() AND u.active=1 AND u.id=? AND a.year=2027
    AND a.role IN ('admin','organizer','sport') AND (?<>'reopen' OR a.role='admin'))`)
   .bind(rev,game,next.v,JSON.stringify(next),op,account,rev,game,v,rev,game,rev,hash,account,op),
  db.prepare("INSERT INTO audit_log(year,actor,action,object_id) SELECT 2027,?,'record11',? WHERE changes()=1").bind(account,[rev,game,next.v].join('/'))
 ])
 return saved.meta.changes===1?next:409
}
