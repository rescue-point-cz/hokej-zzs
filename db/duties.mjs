import {workgroups07} from './workgroups07.mjs'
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
// Only routine personal logistics. Never bypass reviews for teams, payments or sport.
const routine15=`d.team IS NULL AND d.template IN ('g34','g35','g36','g37','g40','g41','g42','g43','g49','g50','g53','g54','g55','g56','g57','g58','g59','g60')
 AND d.state IN ('open','accepted') AND d.responsible=(SELECT id FROM users WHERE subject=?1 AND active=1)`
export function done15(db,subject,year,id,version){
 const stmt=db.prepare(`UPDATE duties AS d SET state='verified',checked_by=responsible,version=version+1
 WHERE d.year=?2 AND d.id=?3 AND d.version=?4 AND ${routine15} AND ${admin} AND ${editable}`).bind(subject,year,id,version)
 return write(db,stmt,subject,year,'duties.verified',id)
}
export async function list(db,subject,year){
 const {results}=await db.prepare(`SELECT d.id,d.team,d.template,t.label,t.audience,t.area,d.state,d.version,d.return_reason,
 CASE WHEN ${admin} AND ${editable} AND ${routine15} THEN 1 ELSE 0 END quick15,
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

// Null preserves the existing field. Check the entire selection in the same statement.
export async function assignMany(db,subject,year,items,account,group,profile=null){
 // Bind the current roster, task group and unassigned status in the same write.
 const guard=profile?`AND d.workgroup=p.original AND d.responsible IS NOT ?4
  AND (?8='single' OR d.responsible IS NULL)
  AND EXISTS(SELECT 1 FROM velin_groups07 g WHERE g.year=?2 AND g.code=?6 AND g.rev=?7
   AND (g.lead=?4 OR (?8='single' AND EXISTS(SELECT 1 FROM json_each(g.members) WHERE value=?4))))`:''
 const selection=JSON.stringify(items)
 const stmt=db.prepare(`WITH picked AS MATERIALIZED (
  SELECT json_extract(value,'$[0]') AS id,json_extract(value,'$[1]') AS version,json_extract(value,'$[2]') AS original FROM json_each(?3)
 ), eligible AS MATERIALIZED (
  SELECT d.id FROM duties d JOIN picked p ON d.id=p.id AND d.version=p.version
  JOIN duty_templates t ON t.id=d.template
  WHERE d.year=?2 AND d.team IS NULL AND d.state IN ('open','accepted','returned')
  ${guard}
  AND (?4 IS NULL OR EXISTS (SELECT 1 FROM users u JOIN velin_roles a ON u.id=a.account
    WHERE a.year=?2 AND u.active=1 AND u.id=?4 AND
    (a.role IN ('admin','organizer') OR (t.audience='crew' AND a.role IN ('sport','finance','crew')))))
 )
 UPDATE duties SET responsible=COALESCE(?4,responsible),workgroup=COALESCE(?5,workgroup),
 state=CASE WHEN ?4 IS NULL OR responsible IS ?4 THEN state ELSE 'open' END,
 return_reason=CASE WHEN ?4 IS NULL OR responsible IS ?4 THEN return_reason END,version=version+1
 WHERE year=?2 AND ${admin} AND ${editable} AND id IN (SELECT id FROM eligible)
 AND (SELECT count(*) FROM eligible)=json_array_length(?3)`)
 .bind(subject,year,selection,account,group?.trim()??null,...(profile?[profile.code,profile.rev,profile.mode]:[]))
 const audit=db.prepare(`INSERT INTO audit_log(year,actor,action,object_id)
 SELECT ?2,u.id,'duties.assign',json_extract(j.value,'$[0]') FROM users u,json_each(?3) j
 WHERE u.subject=?1 AND changes()=json_array_length(?3)`).bind(subject,year,selection)
 const [result]=await db.batch([stmt,audit])
 return result.meta.changes
}

// Same row visibility as list(). The role check is part of every read and write.
const visibleDuty = `d.year=?2 AND d.id=?3 AND (${admin} OR ${mine})`
const commentable = `${editable} AND (d.team IS NULL OR ${confirmed}) AND d.state NOT IN ('verified','skipped')`
export async function dutyDetail(db,subject,year,id,before){
 const meta=db.prepare(`SELECT d.version,d.team,d.template,
 CASE WHEN d.responsible IS NULL THEN NULL ELSE COALESCE(n.name,d.responsible) END AS owner,
 p.instructions,p.goal,p.tip,(${commentable}) AS canComment
 FROM duties d JOIN duty_templates t ON t.id=d.template
 LEFT JOIN task_templates p ON p.id=t.parent AND d.team IS NULL
 LEFT JOIN velin_names n ON n.year=d.year AND n.account=d.responsible
 WHERE ${visibleDuty}`).bind(subject,year,id)
 const feed=db.prepare(`SELECT j.id,j.action,COALESCE(j.author,n.name,j.actor,'Systém') AS author,
 j.created_at AS created,j.body,j.assignee,j.workgroup FROM duties d
 JOIN duty_journal j ON j.year=d.year AND j.duty=d.id
 LEFT JOIN velin_names n ON n.year=j.year AND n.account=j.actor
 WHERE ${visibleDuty} AND (?4 IS NULL OR j.id<?4) ORDER BY j.id DESC LIMIT 31`).bind(subject,year,id,before)
 const [a,b]=await db.batch([meta,feed])
 if(!a.results.length)return null
 const {team,template,...detail}=a.results[0]
 if(team!==null){
  detail.instructions=({
   contact:'Potvrď pořadateli aktuální spojení na vedoucího týmu.',
   registration:'Ověř přihlášku a potvrď účast týmu pořadateli.',
   payment:'Zkontroluj platební údaje v pokynech pořadatele a zajisti úhradu startovného.',
   roster:'Zkontroluj soupisku podle propozic a předej ji pořadateli.',
   stay:'Upřesni požadavky svého týmu na pobyt a stravování podle pokynů pořadatele.',
   arrival:'Potvrď pořadateli plánovaný příjezd týmu a zkontroluj pokyny k prezentaci.'
  })[template]||'Postupuj podle pokynů pořadatele.'
 }
 return {...detail,events:b.results.slice(0,30),more:b.results.length>30}
}
export async function commentDuty(db,subject,year,id,version,body,requestId){
 const result=await db.prepare(`INSERT INTO duty_journal(year,duty,action,actor,author,body,request_id)
 SELECT d.year,d.id,'comment',u.id,n.name,?5,?6
 FROM duties d JOIN users u ON u.subject=?1 AND u.active=1
 LEFT JOIN velin_names n ON n.year=d.year AND n.account=u.id
 WHERE ${visibleDuty} AND ${commentable} AND d.version=?4
 ON CONFLICT(year,duty,actor,request_id) DO NOTHING`).bind(subject,year,id,version,body,requestId).run()
 if(result.meta.changes===1)return true
 return !!await db.prepare(`SELECT 1 FROM duties d JOIN duty_journal j ON j.duty=d.id AND j.year=d.year
 JOIN users u ON u.id=j.actor AND u.subject=?1 WHERE ${visibleDuty} AND j.request_id=?4 AND j.body=?5`)
 .bind(subject,year,id,requestId,body).first()
}

// Classify only. Never change task state, owner or review fields.
export async function fillGroups(db,subject,year,items,move=false){
 const condition=move?`d.workgroup IS p.previous AND COALESCE(d.workgroup,'')<>c.name
   AND d.state IN ('open','accepted','returned')
   AND EXISTS(SELECT 1 FROM sqlite_master WHERE type='trigger' AND name='duty_snapshot_13i')`:"COALESCE(d.workgroup,'')=''"
 const selection=JSON.stringify(items)
 const stmt=db.prepare(`WITH picked AS MATERIALIZED (
  SELECT json_extract(value,'$[0]') id,json_extract(value,'$[1]') version,json_extract(value,'$[2]') proposed,json_extract(value,'$[3]') previous FROM json_each(?3)
 ), catalog AS (
  SELECT json_extract(value,'$[0]') area,json_extract(value,'$[1]') name FROM json_each(?4)
 ), eligible AS MATERIALIZED (
  SELECT d.id,c.name FROM duties d JOIN picked p ON d.id=p.id AND d.version=p.version
  JOIN duty_templates t ON t.id=d.template JOIN catalog c ON t.area=c.area AND c.name=p.proposed
  WHERE d.year=?2 AND d.team IS NULL AND ${condition}
 )
 UPDATE duties SET workgroup=(SELECT name FROM eligible WHERE eligible.id=duties.id),version=version+1
 WHERE year=?2 AND ${admin} AND ${editable} AND id IN (SELECT id FROM eligible)
 AND (SELECT count(*) FROM eligible)=json_array_length(?3)`).bind(subject,year,selection,JSON.stringify(workgroups07))
 const audit=db.prepare(`INSERT INTO audit_log(year,actor,action,object_id)
 SELECT ?2,u.id,'duties.assign',json_extract(j.value,'$[0]') FROM users u,json_each(?3) j
 WHERE u.subject=?1 AND changes()=json_array_length(?3)`).bind(subject,year,selection)
 // Snapshot trigger creates one assign event per audit row in this same transaction.
 const batch=[stmt,audit]
 if(move)batch.push(db.prepare(`WITH picked AS MATERIALIZED (
   SELECT json_extract(value,'$[0]') duty, json_extract(value,'$[3]') previous FROM json_each(?2)
 )
 UPDATE duty_journal SET body='Pomocník · '||COALESCE(NULLIF((SELECT previous FROM picked WHERE picked.duty=duty_journal.duty),''),'Bez skupiny')||' → '||workgroup
 WHERE changes()=json_array_length(?2) AND year=?1 AND action='assign'
 AND audit_id IN (SELECT id FROM audit_log ORDER BY id DESC LIMIT json_array_length(?2))
 AND duty IN (SELECT duty FROM picked)`).bind(year,selection))
 const [result]=await db.batch(batch)
 return result.meta.changes
}

export async function moves146(db,year){
 return (await db.prepare(`SELECT duty,created_at created,COALESCE(author,actor) author,body
 FROM duty_journal WHERE year=? AND action='assign' AND body LIKE 'Pomocník · %'
 ORDER BY id DESC LIMIT 50`).bind(year).all()).results
}

// Different groups and recipients, one selection. Never replace a current owner.
export async function distribute147(db,subject,year,items){
 const selection=JSON.stringify(items.map(([id,v,group,rev,target])=>
  [id,v,group,rev,target,group.trim().normalize('NFC').toLocaleLowerCase('cs')]))
 const stmt=db.prepare(`WITH picked AS MATERIALIZED (
  SELECT value->>0 id,value->>1 version,value->>2 original,value->>3 rev,value->>4 target,value->>5 code
  FROM json_each(?3)
 ), eligible AS MATERIALIZED (
  SELECT d.id,p.target FROM picked p JOIN duties d ON d.id=p.id AND d.version=p.version
  JOIN duty_templates t ON t.id=d.template
  JOIN velin_groups07 g ON g.year=d.year AND g.code=p.code AND g.rev=p.rev
  WHERE d.year=?2 AND d.workgroup=p.original AND d.team IS NULL AND d.responsible IS NULL
  AND d.state IN ('open','accepted','returned')
  AND (g.lead=p.target OR EXISTS(SELECT 1 FROM json_each(g.members) WHERE value=p.target))
  AND EXISTS(SELECT 1 FROM users u JOIN velin_roles r ON r.account=u.id
   WHERE u.id=p.target AND u.active=1 AND r.year=?2 AND
   (r.role IN ('organizer','admin') OR (t.audience='crew' AND r.role IN ('crew','sport','finance'))))
 )
 UPDATE duties SET responsible=(SELECT target FROM eligible WHERE eligible.id=duties.id),
 state='open',return_reason=NULL,version=version+1
 WHERE year=?2 AND ${admin} AND ${editable} AND id IN (SELECT id FROM eligible)
 AND (SELECT count(*) FROM eligible)=json_array_length(?3)`).bind(subject,year,selection)
 const audit=db.prepare(`INSERT INTO audit_log(year,actor,action,object_id)
 SELECT ?2,u.id,'duties.assign',j.value->>0 FROM users u,json_each(?3) j
 WHERE u.subject=?1 AND changes()=json_array_length(?3)`).bind(subject,year,selection)
 const [result]=await db.batch([stmt,audit])
 return result.meta.changes
}
