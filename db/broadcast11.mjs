export async function visible11(db,rev){
 if(!rev||!await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='velin_live11'").first())return false
 return !!await db.prepare("SELECT 1 FROM velin_live11 WHERE year=2027 AND rev=? AND enabled=1").bind(rev).first()
}
export async function publish11(db,b,hash){
 if(!Number.isSafeInteger(b.rev)||b.rev<1||typeof b.enabled!=='boolean')return 400
 await db.prepare('CREATE TABLE IF NOT EXISTS velin_live11(year INTEGER PRIMARY KEY,rev INTEGER,enabled INTEGER)').run()
 const [saved]=await db.batch([
  db.prepare(`INSERT INTO velin_live11 SELECT 2027,?,?
    WHERE EXISTS(SELECT 1 FROM velin_schedule10 WHERE year=2027 AND rev=? AND json_type(body,'$.lock')='object')
    AND EXISTS(SELECT 1 FROM velin_sessions s JOIN users u ON u.id=s.account JOIN velin_roles a ON u.id=a.account
     WHERE s.digest=? AND s.expires_at>unixepoch() AND u.active=1 AND u.id=? AND a.year=2027 AND a.role='admin')
    AND (?=0 OR EXISTS(SELECT 1 FROM tournaments WHERE year=2027 AND phase IN ('open','draft')))
    ON CONFLICT(year) DO UPDATE SET rev=excluded.rev,enabled=excluded.enabled`)
   .bind(b.rev,+b.enabled,b.rev,hash,b.account,+b.enabled),
  db.prepare('INSERT INTO audit_log(year,actor,action,object_id) SELECT 2027,?,?,? WHERE changes()=1').bind(b.account,b.enabled?'liveOn':'liveOff',String(b.rev)),
  db.prepare(`UPDATE velin_schedule10 SET body=json_set(body,'$.lock.web22.phase','hidden','$.lock.web22.release',json('[]'),
    '$.lock.web22.version',json_extract(body,'$.lock.web22.version')+1)
    WHERE changes()=1 AND year=2027 AND rev=? AND ?=0 AND json_type(body,'$.lock.web22')='object'`).bind(b.rev,+b.enabled)
 ])
 return saved.meta.changes===1?200:409
}
