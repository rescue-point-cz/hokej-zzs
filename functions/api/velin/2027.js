import {practice23} from '../../../db/practice23.mjs'
import {save22} from '../../../db/center22.mjs'
import {publish11,visible11} from '../../../db/broadcast11.mjs'
import {read11,record11} from '../../../db/reports11.mjs'
import {transition10,readSchedule10,saveSchedule10} from '../../../db/schedule10.mjs'
import {groupView,saveGroup} from '../../../db/groupProfiles07.mjs'
import {archive09} from '../../../db/archive09.mjs'
import {history06,sheets09,saveSheet09,register06,save06,register08,leaderView08,saveLeader08} from '../../../db/teams06.mjs'
import {ready} from '../../../db/consult06.mjs'
import {initialize,list,done15,advance,assign,assignMany,distribute147,fillGroups,moves146,dutyDetail,commentDuty} from '../../../db/duties.mjs'
const origin='https://hokej-app-test.habza.cz'
const year=2027
const reply=(status,data={error:status})=>Response.json(data,{status,headers:{
 'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Vary':'Cookie','X-Robots-Tag':'noindex'
}})
import {session,payload,cookieHash,digest} from '../../../db/session.mjs'
export {digest} from '../../../db/session.mjs'
export async function onRequest({request:r,env}){
 if(r.url!==origin+'/api/velin/2027'||env.VELIN_SYNC!=='enabled')return reply(404)
 if(!['GET','POST'].includes(r.method))return reply(405)
 if((r.method==='POST'||r.headers.has('Origin'))&&r.headers.get('Origin')!==origin)return reply(403)
 const db=env.HOKEJ_TEST
 try{
  const bulk=r.headers.get('X-Velin-Bulk')==='1'
  const actor=await session(db,r)
  if(!actor)return reply(401)
  const roles=(await db.prepare('SELECT role FROM velin_roles WHERE account=? AND year=?').bind(actor.id,year).all()).results
  if(!roles.length){
   if(r.method!=='GET'||!await ready(db)||!await db.prepare('SELECT 1 FROM velin_consult06 WHERE account=? AND year=2027').bind(actor.id).first())return reply(403)
   roles.push({role:'consultant'})
  }
  const manager=roles.some(x=>['admin','organizer'].includes(x.role))
  const scorer=manager||roles.some(x=>x.role==='sport')
  const leader=roles.some(r=>r.role==='leader')
  const args=[db,actor.subject,year]
  if(r.method==='POST'){
   const b=await payload(r,bulk?24576:manager?65536:leader?24576:2048)
   if(!bulk&&!['saveGroup','saveLodging','saveTeam','saveSheet','saveSchedule','lockSchedule'].includes(b?.action)&&new TextEncoder().encode(JSON.stringify(b)).length>2048)return reply(400)
   if(!b||typeof b.action!=='string'||bulk!==['assignMany','fillGroups','moveGroups146','distribute147','groupAssign'].includes(b.action))return reply(400)
   const exact=(...keys)=>Object.keys(b).sort().join('|')===['action',...keys].sort().join('|')&&keys.every(k=>Object.hasOwn(b,k))
   if(b.action==='practice23'){
    if((env.WEB22_TEST??'enabled')!=='enabled'||!roles.some(x=>x.role==='admin')||b.account!==actor.id)return reply(403)
    return await practice23(db,b,await cookieHash(r),reply)
   }
   if(b.action==='web22'){
    if((env.WEB22_TEST??'enabled')!=='enabled')return reply(404)
    if(!roles.some(x=>x.role==='admin')||b.account!==actor.id)return reply(403)
    if(!exact('account','rev','version','phase','release','no','minute'))return reply(400)
    const result=await save22(db,actor,await cookieHash(r),b)
    return result===200?reply(200,{saved:true}):reply(result)
   }
   if(b.action==='broadcast11'){
    if(!roles.some(x=>x.role==='admin')||b.account!==actor.id)return reply(403)
    if(!exact('account','rev','enabled'))return reply(400)
    const result=await publish11(db,b,await cookieHash(r))
    return result===200?reply(200,{enabled:b.enabled}):reply(result)
   }
   if(b.action==='record11'){
    if(!scorer||b.account!==actor.id)return reply(403)
    if(!exact('account','rev','game','v','op',...((['event','order','advance','setClock','pad13'].includes(b.op)||(['home+','away+','end'].includes(b.op)&&Object.hasOwn(b,'event')))?['event']:[])))return reply(400)
    const result=await record11(db,b,await readSchedule10(db),await cookieHash(r),roles.some(x=>x.role==='admin'))
    return typeof result==='number'?reply(result):reply(200,{record:result})
   }
   if(b.action==='readArchive09'){
    if(!(manager||leader)||b.account!==actor.id)return reply(403)
    if(!exact('account','id')||typeof b.id!=='string'||!b.id.startsWith('reg:'))return reply(400)
    const team=b.id.slice(4)
    if(!await db.prepare(`SELECT 1 FROM registrations r JOIN tournaments t ON t.year=r.year
      WHERE r.year=2027 AND r.team=? AND r.status='confirmed' AND t.phase='open'
      AND (?=1 OR EXISTS(SELECT 1 FROM velin_roles a WHERE a.year=r.year AND a.team=r.team AND a.role='leader' AND a.account=?))`)
      .bind(team,manager?1:0,actor.id).first())return reply(403)
    return reply(200,{clubs:history06.map(({key,label})=>({key,label,years:archive09[key]}))})
   }
   if(b.action==='protocol10'){
    if(!manager||b.account!==actor.id)return reply(403)
    if(!exact('account','rev')||!Number.isSafeInteger(b.rev)||b.rev<1)return reply(400)
    if(!await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='velin_schedule_events10'").first())return reply(404)
    const row=await db.prepare("SELECT snapshot FROM velin_schedule_events10 WHERE year=2027 AND rev=? AND operation='lockSchedule'").bind(b.rev).first()
    if(!row)return reply(404)
    const {lock,...plan}=JSON.parse(row.snapshot)
    return reply(200,{plan,lock})
   }
   if(['lockSchedule','unlockSchedule'].includes(b.action)){
    if(!roles.some(r=>r.role==='admin')||b.account!==actor.id)return reply(403)
    if(b.action==='lockSchedule'?!exact('account','rev','teams','starts'):!exact('account','rev','reason'))return reply(400)
    const result=await transition10(db,b,await cookieHash(r))
    return result===200?reply(200,{saved:true}):reply(result)
   }
   if(b.action==='saveSchedule'){
    if(!manager||b.account!==actor.id)return reply(403)
    if(!exact('account','plan','rev'))return reply(400)
    const result=await saveSchedule10(db,b,await cookieHash(r))
    return result===200?reply(200,{saved:true}):reply(result)
   }
   if(b.action==='saveSheet'){
    if(!(manager||leader)||b.account!==actor.id)return reply(403)
    if(!exact('account','rev','version','id','op','players','note'))return reply(400)
    const result=await saveSheet09(db,actor,await cookieHash(r),b,manager)
    return result===200?reply(200,{saved:true}):reply(result)
   }
   if(b.action==='saveMyTeam'){
    if(!leader||b.account!==actor.id)return reply(403)
    if(!exact('account','rev','id','contacts','lodging','beds','meals','players'))return reply(400)
    const result=await saveLeader08(db,actor,await cookieHash(r),b)
    return result===200?reply(200,{saved:true}):reply(result)
   }
   if(b.action==='saveStaff'){
    if(!manager||b.account!==actor.id)return reply(403)
    if(!exact('account','target','job','phone','email','rev'))return reply(400)
    const result=await saveStaff07(db,b,await cookieHash(r))
    return result===200?reply(200,{saved:true}):reply(result)
   }
   if(b.action==='saveGroup'){
    if(!manager||b.account!==actor.id)return reply(403)
    if(!exact('account','original','name','lead','members','rev'))return reply(400)
    const result=await saveGroup(db,b,await cookieHash(r))
    return result===200?reply(200,{saved:true}):reply(result)
   }
   if(['saveFinance','removeFinance'].includes(b.action)){
    if(!manager||b.account!==actor.id)return reply(403)
    if(!exact('account','rev',b.action==='saveFinance'?'entry':'id'))return reply(400)
    const result=await save06(db,actor,await cookieHash(r),b)
    return result===200?reply(200,{saved:true}):reply(result)
   }
   if(b.action==='saveLodging'){
    if(!manager||b.account!==actor.id)return reply(403)
    if(!exact('account','rev','providers','allocation'))return reply(400)
    const result=await save06(db,actor,await cookieHash(r),b)
    return result===200?reply(200,{saved:true}):reply(result)
   }
   if(b.action==='registerTeam'||b.action==='confirmTeam'){
    if(!manager||b.account!==actor.id)return reply(403)
    if(!exact('account','rev','id','code','label','status'))return reply(400)
    const result=await register08(db,actor,await cookieHash(r),b)
    return result===200?reply(200,{saved:true}):reply(result)
   }
   if(b.action==='saveTeam'){
    if(!manager||b.account!==actor.id)return reply(403)
    if(!exact('account','rev','row')&&!exact('account','rev','rate')&&!exact('account','rev','row','link'))return reply(400)
    const result=await save06(db,actor,await cookieHash(r),b)
    return result===200?reply(200,{saved:true}):reply(result)
   }
   if(b.action==='initialize'&&exact()){
    if(!manager)return reply(403)
    return reply(200,{added:await initialize(...args)})
   }
   if(b.action==='distribute147'){
    if(!manager||b.account!==actor.id)return reply(403)
    const {items}=b
    const valid=(v,max)=>typeof v==='string'&&v.trim()&&v.length<=max
    const revision=v=>Number.isSafeInteger(v)&&v>0
    if(!exact('items','account')||!Array.isArray(items)||!items.length||items.length>100||
     items.some(x=>!Array.isArray(x)||x.length!==5||!valid(x[0],128)||!revision(x[1])||
      !valid(x[2],80)||!revision(x[3])||!valid(x[4],128))||
     new Set(items.map(x=>x[0])).size!==items.length)return reply(400)
    if(!await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='velin_groups07'").first())return reply(409)
    const saved=await distribute147(...args,items)
    return saved===items.length?reply(200,{saved}):reply(409)
   }
   if(b.action==='moves146'){
    if(!manager||b.account!==actor.id)return reply(403)
    if(!exact('account'))return reply(400)
    return reply(200,{events:await moves146(db,year)})
   }
   if(b.action==='fillGroups'||b.action==='moveGroups146'){
    const move=b.action==='moveGroups146'
    if(!manager||b.account!==actor.id)return reply(403)
    const {items}=b
    if(!exact('items','account')||!Array.isArray(items)||!items.length||items.length>100||
       items.some(x=>!Array.isArray(x)||x.length!==(move?4:3)||
        (move&&x[3]!==null&&(typeof x[3]!=='string'||x[3].length>80))||typeof x[0]!=='string'||!x[0]||x[0].length>128||
        !Number.isSafeInteger(x[1])||x[1]<1||typeof x[2]!=='string'||x[2].length>80)||
       new Set(items.map(x=>x[0])).size!==items.length)return reply(400)
    const saved=await fillGroups(...args,items,move)
    return saved===items.length?reply(200,{saved}):reply(409)
   }
   if(b.action==='groupAssign'){
    if(!manager||b.account!==actor.id)return reply(403)
    const {items,target,mode,rev}=b
    if(!exact('items','account','target','mode','rev')||!Array.isArray(items)||!items.length||items.length>100||
       !['single','lead'].includes(mode)||(mode==='single'&&items.length!==1)||
       typeof target!=='string'||!target||target.length>128||!Number.isSafeInteger(rev)||rev<1||
       items.some(x=>!Array.isArray(x)||x.length!==3||typeof x[0]!=='string'||!x[0]||x[0].length>128||
        !Number.isSafeInteger(x[1])||x[1]<1||typeof x[2]!=='string'||!x[2].trim()||x[2].length>80)||
       new Set(items.map(x=>x[0])).size!==items.length)return reply(400)
    const keys=new Set(items.map(x=>x[2].trim().normalize('NFC').toLocaleLowerCase('cs')))
    if(keys.size!==1)return reply(400)
    if(!await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='velin_groups07'").first())return reply(409)
    const saved=await assignMany(...args,items,target,null,{code:[...keys][0],rev,mode})
    return saved===items.length?reply(200,{saved}):reply(409)
   }
   if(b.action==='assignMany'){
    if(!manager)return reply(403)
    const {items,account,group}=b
    if(!exact('items','account','group')||!Array.isArray(items)||!items.length||items.length>100||
       items.some(x=>!Array.isArray(x)||x.length!==2||typeof x[0]!=='string'||!x[0]||x[0].length>128||
         !Number.isSafeInteger(x[1])||x[1]<1)||new Set(items.map(x=>x[0])).size!==items.length||
       (account===null&&group===null)||
       (account!==null&&(typeof account!=='string'||!account.trim()||account.length>128))||
       (group!==null&&(typeof group!=='string'||!group.trim()||group.length>80||group.includes('\0'))))return reply(400)
    const saved=await assignMany(...args,items,account,group)
    return saved===items.length?reply(200,{saved}):reply(409)
   }
   if(['detail','comment'].includes(b.action)&&b.account!==actor.id)return reply(403)
   if(b.action==='detail'&&exact('id','before','account')){
    if(typeof b.id!=='string'||!b.id||b.id.length>128||
       (b.before!==null&&(!Number.isSafeInteger(b.before)||b.before<1)))return reply(400)
    const detail=await dutyDetail(...args,b.id,b.before)
    return detail?reply(200,detail):reply(404)
   }
   if(typeof b.id!=='string'||!b.id||b.id.length>128||!Number.isSafeInteger(b.version)||b.version<1)return reply(400)
   if(b.action==='comment'&&exact('id','version','body','requestId','account')){
    if(typeof b.body!=='string'||!b.body.trim()||b.body.length>400||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(b.body)||
       typeof b.requestId!=='string'||!/^[a-f0-9]{32}$/.test(b.requestId))return reply(400)
    return await commentDuty(...args,b.id,b.version,b.body.trim(),b.requestId)?reply(200,{saved:true}):reply(409)
   }
   let changed
   if(b.action==='done15'){
    if(!manager||b.account!==actor.id)return reply(403)
    if(!exact('id','version','account'))return reply(400)
    changed=await done15(...args,b.id,b.version)
   }else if(b.action==='assign'&&exact('id','version','account','group')){
    if(!manager)return reply(403)
    if(b.account!==null&&(typeof b.account!=='string'||!b.account||b.account.length>128))return reply(400)
    if(b.group!==null&&(typeof b.group!=='string'||!b.group.trim()||b.group.length>80))return reply(400)
    changed=await assign(...args,b.id,b.version,b.account,b.group)
   }else if(['accepted','submitted','returned','verified'].includes(b.action)&&(exact('id','version')||
     (b.action==='returned'&&exact('id','version','reason')))){
    if(!manager&&['returned','verified'].includes(b.action))return reply(403)
    if(b.reason!==undefined&&(typeof b.reason!=='string'||b.reason.length>400||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(b.reason)))return reply(400)
    changed=await advance(...args,b.id,b.version,b.action,b.reason?.trim()||null)
   }else return reply(400)
   return changed===1?reply(200,{saved:true}):reply(409)
  }
  const tournament=await db.prepare('SELECT year,edition,city,arena,starts,ends,phase FROM tournaments JOIN venues ON venue=id WHERE year=?').bind(year).first()
  if(!tournament)return reply(404)
  const people=manager?(await db.prepare(`SELECT DISTINCT u.id,a.role,n.name FROM users u JOIN velin_roles a ON a.account=u.id LEFT JOIN velin_names n ON n.account=u.id AND n.year=a.year
    WHERE a.year=? AND u.active=1 AND a.role<>'leader' ORDER BY u.id`).bind(year).all()).results:[]
  const teams=manager?(await db.prepare(`SELECT team,label,status,code FROM registrations WHERE year=? ORDER BY label,team`).bind(year).all()).results:[]
  const name=await db.prepare('SELECT name FROM velin_names WHERE year=? AND account=?').bind(year,actor.id).first().then(row=>row?.name??null)
  // Only for the TEST client. Separate from the bearer token and database lookup hash.
  const workspace=r.headers.get('X-Velin-Workspace')==='05d'
   ?{workspaceKey:await digest('velin/workspace/2027/v1:'+await cookieHash(r))}:{}
  const items=roles[0].role==='consultant'?[]:await list(...args)
  const groupData=await groupView(db,items,manager)
  const schedule10=scorer?await readSchedule10(db):null
  return reply(200,{...workspace,web22Test:(env.WEB22_TEST??'enabled')==='enabled',...(scorer?{desk11:await read11(db,schedule10),live11:!!schedule10?.lock&&await visible11(db,schedule10.rev)}:{}),...(manager||leader?{sheets:await sheets09(db,actor,manager)}:{}),...groupData,...(leader?{myTeams:await leaderView08(db,actor.id)}:{}),...(manager?{schedule10,staff07:await roster07(db),teamPlan:await register06(db,teams)}:{}),account:actor.id,name,expires:actor.expires_at,roles:roles.map(r=>r.role),manager,tournament,people,teams,items})
 }catch{return reply(503)}
}
async function roster07(db){
 if(!await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='velin_staff07'").first())return []
 return (await db.prepare(`SELECT target,job,phone,email,rev FROM velin_staff07 c WHERE year=2027
 AND EXISTS(SELECT 1 FROM users u JOIN velin_roles r ON u.id=r.account WHERE u.active=1 AND u.id=c.target
 AND r.year=2027 AND r.role IN ('admin','organizer','crew','sport','finance')) ORDER BY target`).all()).results
}
async function saveStaff07(db,b,hash){
 const {target,job,phone,email,rev}=b
 const valid=(s,n)=>typeof s==='string'&&s.length<=n&&s.trim()===s&&!/[\x00-\x1f\x7f]/.test(s)
 if(!valid(target,128)||!target||!valid(job,80)||!valid(phone,28)||!valid(email,160)||
   !Number.isSafeInteger(rev)||rev<0||
   (phone&&!/^\+?[0-9]{6,15}$/.test(phone.replace(/[ ()-]/g,'')))||
   (email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))return 400
 // Only an explicit save creates private, year-specific contact data.
 await db.prepare(`CREATE TABLE IF NOT EXISTS velin_staff07(
 year INTEGER,target TEXT,job TEXT,phone TEXT,email TEXT,rev INTEGER,author TEXT,stamp INTEGER,
 PRIMARY KEY(year,target))`).run()
 const saved=await db.prepare(`INSERT INTO velin_staff07(year,target,job,phone,email,rev,author,stamp)
 SELECT 2027,?,?,?,?,?,?,unixepoch()
 WHERE COALESCE((SELECT rev FROM velin_staff07 WHERE year=2027 AND target=?),0)=?
 AND EXISTS(SELECT 1 FROM tournaments WHERE year=2027 AND phase IN ('open','draft'))
 AND EXISTS(SELECT 1 FROM users u JOIN velin_sessions s ON s.account=u.id JOIN velin_roles r ON r.account=u.id
 WHERE s.digest=? AND s.expires_at>unixepoch() AND u.active=1 AND u.id=? AND r.year=2027 AND r.role IN ('organizer','admin'))
 AND EXISTS(SELECT 1 FROM users u JOIN velin_roles r ON u.id=r.account WHERE u.active=1 AND u.id=? AND r.year=2027
 AND r.role IN ('admin','organizer','crew','sport','finance'))
 ON CONFLICT(year,target) DO UPDATE SET job=excluded.job,phone=excluded.phone,email=excluded.email,
 rev=excluded.rev,author=excluded.author,stamp=excluded.stamp`)
 .bind(target,job,phone,email,rev+1,b.account,target,rev,hash,b.account,target).run()
 return saved.meta.changes===1?200:409
}
