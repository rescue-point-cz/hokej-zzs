import {ready,setup} from '../../../db/consult06.mjs'
import {cookieHash,cookieName,digest,host,payload,random,session} from '../../../db/session.mjs'
const lifetime=1800
const reply=(status,data={error:status},token)=>Response.json(data,{status,headers:{
 'Cache-Control':'private, no-store','Vary':'Cookie','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex',
 ...(token!==undefined?{'Set-Cookie':cookieName+'='+token+'; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age='+(token?lifetime:0)}:{})
}})
const accountName=id=>typeof id==='string'&&/^[a-z][a-z0-9_-]{2,31}$/.test(id)
const attempts=new Map()
function limited(ip){
 if(!ip)return false
 const minute=Math.floor(Date.now()/60000)
 if(attempts.size>=4096)for(const [k,v] of attempts)if(v.minute!==minute)attempts.delete(k)
 if(attempts.size>=4096&&!attempts.has(ip))return true
 if(attempts.get(ip)?.minute!==minute)attempts.set(ip,{minute,count:0})
 return ++attempts.get(ip).count>20
}
export async function onRequest({request:r,env}){
 if(r.url!==host+'/api/velin/auth'||env.VELIN_SYNC!=='enabled')return reply(404)
 if(r.method!=='POST')return reply(405)
 if(r.headers.get('Origin')!==host)return reply(403)
 const b=await payload(r)
 if(!b||typeof b.action!=='string')return reply(400)
 const exact=(...keys)=>Object.keys(b).length===keys.length+1&&keys.every(k=>Object.hasOwn(b,k))
 const db=env.HOKEJ_TEST
 try{
  let extended=false
  const sql=(q,...v)=>db.prepare(extended?q.replaceAll('velin_roles','velin_access06'):q).bind(...v)
  const old=await cookieHash(r)
  if(b.action==='logout'&&exact()){
   if(old)await sql('DELETE FROM velin_sessions WHERE digest=?',old).run()
   return reply(200,{signedOut:true},'')
  }
  if(b.action==='salt'&&exact()){
   const row=await sql('SELECT salt FROM velin_config WHERE id=1').first()
   return reply(200,{salt:row.salt})
  }
  if(['preview','join','login','activate'].includes(b.action))extended=await ready(db)
  if(b.action==='preview'&&exact('account','invite')){
   if(limited(r.headers.get('CF-Connecting-IP')))return reply(429)
   if(!accountName(b.account)||typeof b.invite!=='string'||!/^[a-f0-9]{64}$/.test(b.invite))return reply(410)
   const card=await sql(`SELECT a.role,r.label AS team,k.review FROM velin_keys k
     JOIN users u ON u.id=k.account JOIN velin_roles a ON a.account=u.id
     LEFT JOIN registrations r ON r.year=a.year AND r.team=a.team
     WHERE a.year=2027 AND k.account=? AND k.invite=? AND k.until_at>unixepoch() AND u.active=1
     AND a.role<>'admin' AND (a.role<>'leader' OR r.status='confirmed')`,b.account,await digest('activate:'+b.invite)).first()
   return card?reply(200,card):reply(410)
  }
  if(b.action==='join'){
   if(limited(r.headers.get('CF-Connecting-IP')))return reply(429)
   const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
   if(!exact('account','invite','code')||!accountName(b.account)||!hex(b.invite)||!hex(b.code))return reply(400)
   if(old&&await session(db,r))return reply(409)
   const token=random()
   const [accepted,,opened,ticket]=await db.batch([
    sql(`UPDATE velin_keys SET login=?,invite=NULL,until_at=NULL,failures=0,retry_after=0
     WHERE account=? AND invite=? AND until_at>unixepoch() AND login IS NULL
     AND EXISTS(SELECT 1 FROM users u JOIN velin_roles a ON u.id=a.account
       WHERE u.id=velin_keys.account AND u.active=1 AND a.year=2027
       AND (a.role<>'leader' OR EXISTS(SELECT 1 FROM registrations r WHERE r.year=a.year AND r.team=a.team AND r.status='confirmed')))
     AND NOT EXISTS(SELECT 1 FROM velin_roles WHERE account=velin_keys.account AND role='admin')`,
     await digest('login:'+b.code),b.account,await digest('activate:'+b.invite)),
    sql("INSERT INTO audit_log(year,actor,action,object_id) SELECT 2027,?,'auth.join',? WHERE changes()=1",b.account,b.account),
    sql('INSERT INTO velin_sessions(digest,account,expires_at) SELECT ?,account,unixepoch()+? FROM velin_keys WHERE changes()=1 AND account=? AND review=0',await digest(token),lifetime,b.account),
    sql('SELECT substr(revision,1,6) AS check_id FROM velin_keys WHERE account=?',b.account)
   ])
   if(!accepted.meta.changes)return reply(410)
   return opened.meta.changes?reply(200,{signedIn:true},token):reply(202,{waiting:true,check:ticket.results[0].check_id})
  }
  if(['login','activate'].includes(b.action)){
   if(limited(r.headers.get('CF-Connecting-IP')))return reply(429)
   if(!exact('account','code')||!accountName(b.account)||typeof b.code!=='string'||!/^[a-f0-9]{64}$/.test(b.code))return reply(401)
   const activating=b.action==='activate',token=random(),hash=await digest(token)
   const code=await digest(b.action+':'+b.code)
   const allowed=`account=? AND EXISTS(SELECT 1 FROM users u JOIN velin_roles a ON u.id=a.account
    WHERE u.id=velin_keys.account AND u.active=1 AND a.year=2027)`
   if(activating){
    const secret=random()
    const result=await sql(`UPDATE velin_keys SET login=?,invite=NULL,until_at=NULL,failures=0,retry_after=0
     WHERE invite=? AND review=0 AND until_at>unixepoch() AND ${allowed}`,await digest('login:'+secret),code,b.account).run()
    return result.meta.changes===1?reply(200,{key:secret}):reply(401)
   }
   // The primary login also works before the first opt-in, without a migration.
   const configured=await sql("SELECT 1 FROM sqlite_master WHERE type='table' AND name='velin_password143'").first()
   const matches=configured?`(login=? OR EXISTS(
     SELECT 1 FROM velin_password143 p JOIN role_assignments a ON a.account=p.account
     WHERE p.account=velin_keys.account AND p.original=velin_keys.login AND p.revision=velin_keys.revision
       AND p.verifier=? AND a.year=2027 AND a.role='admin'))`:'login=?'
   const values=configured?[code,code]:[code]
   const [created,,,waiting]=await db.batch([
    sql(`INSERT INTO velin_sessions(digest,account,expires_at) SELECT ?,account,unixepoch()+?
      FROM velin_keys WHERE review=0 AND ${matches} AND retry_after<=unixepoch() AND ${allowed}`,hash,lifetime,...values,b.account),
    sql('DELETE FROM velin_sessions WHERE (digest=? OR expires_at<=unixepoch()) AND changes()=1',old),
    sql(`UPDATE velin_keys SET
      failures=CASE WHEN ${matches} OR failures>=7 THEN 0 ELSE failures+1 END,
      retry_after=CASE WHEN NOT (${matches}) AND failures>=7 THEN unixepoch()+300 ELSE 0 END
      WHERE account=? AND login IS NOT NULL AND retry_after<=unixepoch() AND (NOT (${matches}) OR failures>0)`,...values,...values,b.account,...values),
    sql('SELECT substr(revision,1,6) AS check_id FROM velin_keys WHERE account=? AND login=? AND review=1 AND retry_after<=unixepoch()',b.account,code)
   ])
   if(waiting.results.length)return reply(202,{waiting:true,check:waiting.results[0].check_id})
   return created.meta.changes===1?reply(200,{signedIn:true},token):reply(401)
  }
  const actor=await session(db,r)
  if(!actor)return reply(401)
  if(b.action==='logoutAll'&&exact()){
   await sql('DELETE FROM velin_sessions WHERE account=?',actor.id).run()
   return reply(200,{signedOut:true},'')
  }
  const admin=`EXISTS(SELECT 1 FROM role_assignments a JOIN users u ON a.account=u.id
   JOIN velin_sessions s ON s.account=u.id WHERE s.digest=? AND s.expires_at>unixepoch()
   AND u.active=1 AND a.role='admin' AND a.year=2027)`
  if(!await sql('SELECT 1 WHERE '+admin,old).first())return reply(403)
  if(b.action==='password143'){
   if(!exact('account','original','proof')||b.account!==actor.id||
     ![b.original,b.proof].every(x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x))||b.original===b.proof)return reply(400)
   if(limited(r.headers.get('CF-Connecting-IP')))return reply(429)
   const original=await digest('login:'+b.original),verifier=await digest('login:'+b.proof)
   const valid=`account=? AND login=? AND review=0 AND retry_after<=unixepoch() AND ${admin}
    AND EXISTS(SELECT 1 FROM velin_sessions WHERE digest=? AND account=velin_keys.account)`
   const args=[actor.id,original,old,old]
   if(!await sql('SELECT 1 FROM velin_keys WHERE '+valid,...args).first())return reply(403)
   await db.prepare(`CREATE TABLE IF NOT EXISTS velin_password143(
    account TEXT PRIMARY KEY REFERENCES users(id),original TEXT NOT NULL,revision TEXT NOT NULL,verifier TEXT NOT NULL)`).run()
   const [saved]=await db.batch([
    sql(`INSERT INTO velin_password143(account,original,revision,verifier)
     SELECT account,login,revision,? FROM velin_keys WHERE ${valid}
     ON CONFLICT(account) DO UPDATE SET original=excluded.original,revision=excluded.revision,verifier=excluded.verifier`,verifier,...args),
    sql("INSERT INTO audit_log(year,actor,action,object_id) SELECT 2027,?,'auth.password143',? WHERE changes()=1",actor.id,actor.id),
    sql("DELETE FROM velin_sessions WHERE account=? AND digest<>? AND changes()=1",actor.id,old)
   ])
   return saved.meta.changes===1?reply(200,{saved:true}):reply(409)
  }
  extended=await ready(db)
  if(b.action==='accounts'&&exact()){
   const accounts=(await sql(`SELECT a.account,a.role,a.team,u.active,n.name,
    CASE WHEN k.login IS NOT NULL AND k.review=1 THEN 'review' WHEN k.login IS NOT NULL THEN 'active' WHEN k.until_at>unixepoch() THEN 'pending' WHEN k.invite IS NOT NULL THEN 'expired' ELSE 'inactive' END AS state,k.until_at,CASE WHEN k.review=1 AND k.login IS NOT NULL THEN k.revision END AS revision,
    CASE WHEN k.retry_after>unixepoch() THEN k.retry_after END AS locked_until
    FROM velin_roles a JOIN users u ON u.id=a.account LEFT JOIN velin_keys k ON k.account=a.account LEFT JOIN velin_names n ON n.year=a.year AND n.account=a.account
    WHERE a.year=2027 AND ${admin} ORDER BY a.account`,old).all()).results
   return reply(200,{accounts})
  }
  const id=b.account
  if(b.action==='rename'&&exact('account','name','previous')){
   if(!accountName(id)||typeof b.name!=='string'||(b.previous!==null&&typeof b.previous!=='string'))return reply(400)
   const name=b.name.trim().normalize('NFC')
   if(!name||name.length>60||/[\p{Cc}\p{Cf}]/u.test(name))return reply(400)
   const [result]=await db.batch([
    sql(`INSERT INTO velin_names(year,account,name)
     SELECT 2027,?,? WHERE ${admin} AND EXISTS(SELECT 1 FROM velin_roles WHERE year=2027 AND account=?)
     AND (SELECT name FROM velin_names WHERE year=2027 AND account=?) IS ?
     ON CONFLICT(year,account) DO UPDATE SET name=excluded.name`,id,name,old,id,id,b.previous),
    sql("INSERT INTO audit_log(year,actor,action,object_id) SELECT 2027,?,'auth.rename',? WHERE changes()=1",actor.id,id)])
   return result.meta.changes===1?reply(200,{renamed:true}):reply(409)
  }
  if(!accountName(id)||id===actor.id)return reply(400)
  const invite=random(),hashed=await digest('activate:'+invite)
  const audit=sql(`INSERT INTO audit_log(year,actor,action,object_id) SELECT 2027,?,?,? WHERE changes()=1`,actor.id,'auth.'+b.action,id)
  if(b.action==='approve'&&exact('account','revision')){
   if(typeof b.revision!=='string')return reply(400)
   const [approved]=await db.batch([
    sql(`UPDATE velin_keys SET review=0 WHERE account=? AND revision=? AND review=1 AND login IS NOT NULL AND ${admin}
     AND EXISTS(SELECT 1 FROM velin_roles a JOIN users u ON a.account=u.id WHERE u.active=1 AND a.account=? AND a.year=2027
     AND (a.role<>'leader' OR EXISTS(SELECT 1 FROM registrations r WHERE r.year=a.year AND r.team=a.team AND r.status='confirmed')))
     AND NOT EXISTS(SELECT 1 FROM velin_roles WHERE account=? AND (year<>2027 OR role='admin'))`,id,b.revision,old,id,id),audit])
   return approved.meta.changes===1?reply(200,{approved:true}):reply(409)
  }
  if(b.action==='unlock'&&exact('account')){
   const [unlocked]=await db.batch([
    sql(`UPDATE velin_keys SET failures=0,retry_after=0 WHERE account=? AND retry_after>unixepoch() AND ${admin}
     AND EXISTS(SELECT 1 FROM velin_roles WHERE account=? AND year=2027)
     AND NOT EXISTS(SELECT 1 FROM velin_roles WHERE account=? AND (year<>2027 OR role='admin'))`,id,old,id,id),audit])
   return unlocked.meta.changes===1?reply(200,{unlocked:true}):reply(409)
  }
  if(b.action==='invite'&&(exact('account','role','team')||exact('account','role','team','review')&&typeof b.review==='boolean')){
   if(!['organizer','crew','sport','finance','leader','consultant'].includes(b.role))return reply(400)
   if(b.role==='leader'){
    if(typeof b.team!=='string'||!await sql("SELECT 1 FROM registrations WHERE year=2027 AND team=? AND status='confirmed'",b.team).first())return reply(400)
   }else if(b.team!==null)return reply(400)
   if(b.role==='consultant'){
    if(!extended)await setup(db)
    b.review=true
   }
   const sub='local:'+crypto.randomUUID()
   const [created]=await db.batch([
    sql(`INSERT INTO users(id,subject) SELECT ?,? WHERE ${admin} ON CONFLICT(id) DO NOTHING`,id,sub,old),
    b.role==='consultant'?sql('INSERT INTO velin_consult06(account,year) SELECT ?,2027 WHERE changes()=1',id):
    b.role==='crew'?sql('INSERT INTO velin_crew SELECT ?,2027 WHERE changes()=1',id):
    sql('INSERT INTO role_assignments(account,year,role,team) SELECT ?,2027,?,? WHERE changes()=1',id,b.role,b.team),
    sql('INSERT INTO velin_keys(account,invite,until_at,review,review_policy) SELECT ?,?,unixepoch()+86400,?,? WHERE changes()=1',id,hashed,Number(b.review===true),Number(b.review===true)),audit])
   return created.meta.changes===1?reply(201,{invite}):reply(409)
  }
  if(['disable','reset'].includes(b.action)&&exact('account')){
   // This version may manage only dedicated non-admin accounts for this edition.
   const reset=b.action==='reset'
   const [changed]=await db.batch([
    sql(`UPDATE velin_keys SET review=review_policy,revision=lower(hex(randomblob(16))),failures=0,retry_after=0,login=NULL,invite=?,until_at=CASE WHEN ?=1 THEN unixepoch()+86400 END
     WHERE account=? AND EXISTS(SELECT 1 FROM users WHERE id=velin_keys.account AND subject LIKE 'local:%') AND ${admin} AND EXISTS(SELECT 1 FROM velin_roles WHERE account=? AND year=2027)
     AND NOT EXISTS(SELECT 1 FROM velin_roles WHERE account=? AND (year<>2027 OR role='admin'))`,
     reset?hashed:null,Number(reset),id,old,id,id),
    sql('UPDATE users SET active=? WHERE id=? AND changes()=1',Number(reset),id),audit,
    sql('DELETE FROM velin_sessions WHERE account=? AND changes()=1',id)])
   return changed.meta.changes===1?reply(200,reset?{invite}:{disabled:true}):reply(409)
  }
  return reply(400)
 }catch{return reply(503)}
}
