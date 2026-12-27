// subject must come exclusively from a verified server session. No HTTP handler here.
const permit = `EXISTS(SELECT 1 FROM users u JOIN role_assignments a ON u.id=a.account
 WHERE u.active=1 AND u.subject=?1 AND a.year=?2 AND a.team=?3 AND a.role='leader')
 AND EXISTS(SELECT 1 FROM tournaments WHERE year=?2 AND phase='open')`
export async function roster(db,subject,year,team){
 return (await db.prepare(`SELECT p.full_name,r.jersey,r.position FROM roster_entries r
 JOIN players p ON p.id=r.player WHERE r.year=?2 AND r.team=?3 AND ${permit} ORDER BY r.jersey`).bind(subject,year,team).all()).results
}
export async function submit(db,subject,year,team,version){
 const args=[subject,year,team,version]
 const [result]=await db.batch([
 db.prepare(`UPDATE registrations SET roster=1,version=version+1
 WHERE year=?2 AND team=?3 AND version=?4 AND roster=0 AND status='confirmed' AND ${permit}
 AND EXISTS(SELECT 1 FROM roster_entries WHERE year=?2 AND team=?3)`).bind(...args),
 db.prepare(`INSERT INTO audit_log(year,actor,action,object_id)
 SELECT ?2,id,'submit',?3 FROM users WHERE subject=?1 AND changes()=1`).bind(...args.slice(0,3))
 ])
 return result.meta.changes===1
}
