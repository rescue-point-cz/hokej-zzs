import {register06,setupTeams06} from '../../../db/teams06.mjs'
import {host,session,payload,cookieHash} from '../../../db/session.mjs'
import {ready,setup} from '../../../db/consult06.mjs'
const reply=(status,data=status<300?{ok:true}:{error:status})=>Response.json(data,{status,headers:{
 'Cache-Control':'private, no-store','Vary':'Cookie','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex'
}})
const valid=s=>typeof s==='string'&&s.trim()&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(s)
const rows=v=>Array.isArray(v)&&v.length<=500&&v.every(r=>Array.isArray(r)&&r.length===2&&valid(r[0])&&r[0].length<=240&&valid(r[1])&&r[1].length<=5000)
export async function onRequest({request:r,env}){
 if(r.url!==host+'/api/velin/consult'||env.VELIN_SYNC!=='enabled'||!env.HOKEJ_TEST)return reply(404)
 if(!['GET','POST'].includes(r.method))return reply(405)
 if((r.method==='POST'||r.headers.has('Origin'))&&r.headers.get('Origin')!==host)return reply(403)
 const db=env.HOKEJ_TEST,sql=(q,...v)=>db.prepare(q).bind(...v)
 try{
  const actor=await session(db,r)
  if(!actor)return reply(401)
  const id=actor.id,hash=await cookieHash(r)
  const admin=!!await sql("SELECT 1 FROM role_assignments WHERE account=? AND year=2027 AND role='admin'",id).first()
  const installed=await ready(db)
  if(!admin&&(!installed||!await sql('SELECT 1 FROM velin_consult06 WHERE account=? AND year=2027',id).first()))return reply(403)
  const b=r.method==='POST'?await payload(r,admin?262144:8192):null
  if(r.method==='POST'&&(!b||b.account!==id))return reply(400)
  const latest=installed?await db.prepare('SELECT rev,stamp,body FROM velin_plan06 ORDER BY rev DESC LIMIT 1').first():null
  const rev=latest?.rev||0,plan=latest?.body?JSON.parse(latest.body):null
  if(!b){
   const notes=installed?(await sql('SELECT id,rev,stamp,author,topic,body,state,version FROM velin_notes06 WHERE ?=1 OR author=? ORDER BY id DESC',Number(admin),id).all()).results:[]
   return reply(200,{account:id,rev,stamp:latest?.stamp,plan,notes})
  }
  if(!admin&&b.action!=='note')return reply(403)
  if(admin&&b.action==='note')return reply(403)
  const guard=`EXISTS(SELECT 1 FROM velin_sessions s JOIN users u ON u.id=s.account
   JOIN velin_access06 a ON a.account=u.id WHERE s.digest=? AND u.id=? AND s.expires_at>unixepoch()
   AND u.active=1 AND a.year=2027 AND a.role='${admin?'admin':'consultant'}')`
  const current='(SELECT COALESCE(MAX(rev),0) FROM velin_plan06)=?'
  if(b.action==='preview'||b.action==='publish'){
   if(!Array.isArray(b.local)||b.local.length!==3||!b.local.every(rows))return reply(400)
   const teams=(await db.prepare('SELECT team,label,status FROM registrations WHERE year=2027 ORDER BY label,team').all()).results
   const duties=(await db.prepare(`SELECT t.label,t.area,d.state,reg.label AS club,p.instructions,p.goal,p.tip,
    COALESCE(d.due,date(v.starts,'-'||p.days||' days')) AS due
    FROM duties d JOIN duty_templates t ON d.template=t.id JOIN tournaments v ON v.year=d.year
    LEFT JOIN task_templates p ON p.id=t.parent AND d.team IS NULL
    LEFT JOIN registrations reg ON reg.year=d.year AND reg.team=d.team WHERE d.year=2027 ORDER BY d.id`).all()).results
   const labels={open:'Čeká',accepted:'Převzato',submitted:'Ke kontrole',verified:'Ověřeno',returned:'Vráceno',skipped:'Vynecháno',confirmed:'Potvrzeno',pending:'Čeká',cancelled:'Zrušeno'}
   // Both sections use the very same duty row, including separate team instances.
   const heading=t=>[t.club,t.area,t.due||'Bez termínu',labels[t.state]||t.state].filter(Boolean).join(' · ')
   const timeline=[...duties].sort((a,b)=>(a.due||'9999-12-31').localeCompare(b.due||'9999-12-31')||a.label.localeCompare(b.label,'cs'))
    .map(t=>[t.label,[heading(t),t.instructions,t.goal&&'Cíl · '+t.goal,t.tip&&'Tip · '+t.tip].filter(Boolean).join('\n')])
   const register=await register06(db,teams)
   const extra=b.action==='preview'?b.local[2]:b.local[2].slice(register.finance.length)
   const snapshot=[timeline,register.plan,[...register.finance,...extra],teams.map(t=>[t.label,labels[t.status]||t.status]),duties.map(t=>[t.label,heading(t)])]
   if(!snapshot.every(rows))return reply(400)
   if(b.action==='preview')return reply(200,{account:id,rev,plan:snapshot,teamRev:register.rev})
   if((b.teamRev??0)!==register.rev)return reply(409)
   if(JSON.stringify(snapshot.slice(0,3))!==JSON.stringify(b.local)||b.rev!==rev||JSON.stringify(snapshot.slice(3))!==JSON.stringify(b.shared))return reply(409)
   if(!installed)await setup(db)
   await setupTeams06(db)
   const saved=await sql(`INSERT INTO velin_plan06(rev,stamp,author,body) SELECT ?,unixepoch(),?,? WHERE ${guard} AND ${current}
    AND (SELECT COALESCE(MAX(rev),0) FROM velin_teams06)=?`,rev+1,id,JSON.stringify(snapshot),hash,id,rev,register.rev).run()
   return reply(saved.meta.changes?201:409)
  }
  if(!installed)return reply(409)
  if(b.action==='withdraw'&&plan&&b.rev===rev){
   const saved=await sql(`INSERT INTO velin_plan06(rev,stamp,author,body) SELECT ?,unixepoch(),?,NULL WHERE ${guard} AND ${current}`,rev+1,id,hash,id,rev).run()
   return reply(saved.meta.changes?200:409)
  }
  if(b.action==='note'){
   if(!plan||b.rev!==rev)return reply(409)
   const {section,index,body,request}=b
   if(!Number.isInteger(section)||!plan[section]||!Number.isInteger(index)||index< -1||
    index>=plan[section].length||!valid(body)||body.length>1200||typeof request!=='string'||!/^[a-f0-9-]{36}$/.test(request))return reply(400)
   const topic=['Harmonogram a návody','Týmy v plánu','Finance','Přihlášené týmy','Společné úkoly'][section]+(index<0?'':' · '+plan[section][index][0])
   const saved=await sql(`INSERT INTO velin_notes06(rev,stamp,author,topic,body,request)
    SELECT ?,unixepoch(),?,?,?,? WHERE ${guard} AND ${current} ON CONFLICT(author,request) DO NOTHING`,rev,id,topic,body.trim(),request,hash,id,rev).run()
   return reply(saved.meta.changes?201:409)
  }
  if(b.action==='state'&&[b.id,b.version,b.state].every(Number.isSafeInteger)&&b.state>=0&&b.state<=3){
   const saved=await sql(`UPDATE velin_notes06 SET state=?,version=version+1 WHERE id=? AND version=? AND ${guard}`,b.state,b.id,b.version,hash,id).run()
   return reply(saved.meta.changes?200:409)
  }
  return reply(400)
 }catch{return reply(503)}
}
