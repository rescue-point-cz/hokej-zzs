// Server-only. subject must be supplied by a verified session, never by request data.
const admin = `EXISTS(SELECT 1 FROM users u JOIN velin_roles a ON a.account=u.id
 WHERE u.subject=?1 AND u.active=1 AND a.year=?2 AND a.role IN ('organizer','admin'))`
const editable = "EXISTS(SELECT 1 FROM tournaments WHERE year=?2 AND phase IN ('open','draft'))"
const confirmed = `EXISTS(SELECT 1 FROM registrations r JOIN tournaments t USING(year)
 WHERE r.year=?2 AND r.team=d.team AND r.status='confirmed' AND t.phase='open')`
const mine = `EXISTS(SELECT 1 FROM users u JOIN velin_roles a ON a.account=u.id
 WHERE u.subject=?1 AND u.active=1 AND a.year=?2 AND
 ((d.team IS NULL AND d.responsible=u.id AND a.role IN ('sport','finance','crew'))
 OR (d.team IS NOT NULL AND a.role='leader' AND a.team=d.team
 AND (d.responsible IS NULL OR d.responsible=u.id) AND ${confirmed})))`
async function write(db,stmt,subject,year,action,key){
 const [result]=await db.batch([stmt,db.prepare(`INSERT INTO audit_log(year,actor,action,object_id)
 SELECT ?,id,?,? FROM users WHERE subject=? AND changes()>0`).bind(year,action,key,subject)])
 return result.meta.changes
}
// Exactly one instance per template and scope. No writes to tasks, fees or rosters.
export function initialize(db,subject,year){
 const stmt=db.prepare(`WITH scopes AS (
 SELECT id AS template,NULL AS team FROM duty_templates WHERE audience<>'leader'
 UNION ALL SELECT t.id,r.team FROM duty_templates t CROSS JOIN registrations r
 WHERE t.audience='leader' AND r.year=?2 AND r.status='confirmed')
 INSERT INTO duties(year,id,template,team)
 SELECT ?2,lower(hex(randomblob(16))),s.template,s.team FROM scopes s
 WHERE ${admin} AND ${editable} AND NOT EXISTS
 (SELECT 1 FROM duties d WHERE d.year=?2 AND d.template=s.template AND d.team IS s.team)`).bind(subject,year)
 return write(db,stmt,subject,year,'duties.initialize',String(year))
}
export async function list(db,subject,year){
 const {results}=await db.prepare(`SELECT d.id,d.team,d.template,t.label,t.audience,t.area,d.state,d.version,d.return_reason,
 COALESCE(d.due,date(v.starts,'-'||p.days||' days')) AS due,
 r.label AS teamLabel,r.status AS teamStatus,
 CASE WHEN d.team IS NULL THEN d.workgroup END AS workgroup,
 CASE WHEN ${admin} THEN d.responsible END AS responsible
 FROM duties d JOIN duty_templates t ON d.template=t.id
 JOIN tournaments v ON v.year=d.year
 LEFT JOIN task_templates p ON p.id=t.parent AND d.team IS NULL
 LEFT JOIN registrations r ON r.year=d.year AND r.team=d.team WHERE d.year=?2 AND (${admin} OR ${mine})
 ORDER BY d.team,t.area,t.label`).bind(subject,year).all()
 return results
}
export function assign(db,subject,year,id,version,account,group=null){
 if(group!==null && (typeof group!=='string'||!group.trim()||group.length>80))throw Error('invalid group')
 const stmt=db.prepare(`UPDATE duties SET responsible=?5,workgroup=?6,
 state=CASE WHEN responsible IS ?5 THEN state ELSE 'open' END,
 return_reason=CASE WHEN responsible IS ?5 THEN return_reason END,version=version+1
 WHERE year=?2 AND id=?3 AND version=?4 AND team IS NULL AND state IN ('open','accepted','returned')
 AND ${admin} AND ${editable}
 AND (?5 IS NULL OR EXISTS(SELECT 1 FROM users u JOIN velin_roles a ON a.account=u.id
 WHERE a.year=?2 AND u.active=1 AND u.id=?5 AND a.role IN ('admin','organizer','sport','finance','crew')
 AND (a.role IN ('admin','organizer') OR template IN (SELECT id FROM duty_templates WHERE audience='crew'))))`)
 .bind(subject,year,id,version,account,group?.trim()??null)
 return write(db,stmt,subject,year,'duties.assign',id)
}
export function advance(db,subject,year,id,version,next,reason=null){
 const stmt=db.prepare(`UPDATE duties AS d SET state=?5,
 return_reason=CASE WHEN ?5='returned' THEN ?6 WHEN ?5='accepted' THEN return_reason END,version=version+1,
 checked_by=CASE WHEN ?5='verified' THEN (SELECT id FROM users WHERE subject=?1) END
 WHERE d.year=?2 AND d.id=?3 AND d.version=?4 AND ${editable}
 AND (d.team IS NULL OR ${confirmed})
 AND ((d.state='submitted' AND ?5 IN ('verified','returned') AND ${admin})
 OR (((d.state IN ('open','returned') AND ?5='accepted') OR (d.state='accepted' AND ?5='submitted'))
 AND (${mine} OR (d.team IS NULL AND ${admin}))))`).bind(subject,year,id,version,next,reason)
 return write(db,stmt,subject,year,'duties.'+next,id)
}
