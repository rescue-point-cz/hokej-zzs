import {host,payload,cookieHash} from '../../../db/session.mjs'
const year=2027, web='https://hokej-test.habza.cz'
const reply=(status,data={error:status},publicRead=false)=>Response.json(data,{status,headers:{
 'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex','Vary':'Origin, Cookie',
 ...(publicRead?{'Access-Control-Allow-Origin':web}:{})
}})
const owner=`EXISTS(SELECT 1 FROM velin_sessions s JOIN users u ON u.id=s.account
 JOIN role_assignments a ON a.account=u.id JOIN tournaments t ON t.year=a.year
 WHERE s.digest=? AND u.id=? AND s.expires_at>unixepoch() AND u.active=1
 AND a.role='admin' AND a.year=? AND t.phase IN ('draft','open'))`
const eligible=`FROM velin_roles a JOIN users u ON u.id=a.account
 JOIN registrations r ON r.year=a.year AND r.team=a.team
 JOIN velin_keys k ON k.account=a.account
 WHERE a.year=? AND a.role='leader' AND r.status='confirmed' AND u.active=1
 AND k.login IS NOT NULL AND k.review=0 AND COALESCE(k.retry_after,0)<=unixepoch()`
const table='web_organizer_versions'
export async function onRequest({request:r,env}){
 if(r.url!==host+'/api/velin/organizer'||env.VELIN_SYNC!=='enabled'||!env.HOKEJ_TEST)return reply(404)
 const db=env.HOKEJ_TEST
 const sql=(q,...args)=>db.prepare(q).bind(...args)
 try{
  if(r.method==='GET'){
   if(!env.WEB_ORGANIZER_OWNER)return reply(200,{year,contact:null},true)
   const contact=await sql('SELECT name,phone,email FROM '+table+' WHERE year=? ORDER BY revision DESC LIMIT 1',year).first()
   return reply(200,{year,contact:contact??null},true)
  }
  if(r.method!=='POST')return reply(405)
  if(r.headers.get('Origin')!==host)return reply(403)
  const id=env.WEB_ORGANIZER_OWNER,hash=await cookieHash(r)
  if(!id||!hash||!await sql('SELECT 1 WHERE '+owner,hash,id,year).first())return reply(403)
  const b=await payload(r)
  if(!b||b.year!==year)return reply(400)
  if(b.action==='list'){
   const current=await sql('SELECT revision,leader,name,phone,email FROM '+table+' WHERE year=? ORDER BY revision DESC LIMIT 1',year).first()
   const rows=await sql(`SELECT DISTINCT a.account ${eligible}`,year).all()
   const contacts=await sql(`SELECT v.leader,v.name,v.phone,v.email FROM ${table} v WHERE v.year=? AND v.leader IS NOT NULL AND v.revision=(SELECT max(revision) FROM ${table} WHERE year=v.year AND leader=v.leader)`,year).all()
   return reply(200,{year,current,leaders:rows.results.map(x=>x.account),contacts:contacts.results})
  }
  if(b.action!=='publish'||b.confirmed!==true||!Number.isSafeInteger(b.revision)||b.revision<0||
    (b.leader!==null&&(typeof b.leader!=='string'||!b.leader))||
    ![b.name,b.phone,b.email].every(x=>typeof x==='string'))return reply(400)
  const name=b.name.trim().normalize('NFC'),phone=b.phone.replace(/ /g,''),email=b.email.trim()
  if(!/^[\p{L}][\p{L}\p{M} .,’'\-]{1,79}$/u.test(name)||!/^\+[1-9]\d{7,14}$/.test(phone)||
    email.length>150||!/^[-a-zA-Z0-9._+]+@[-a-zA-Z0-9]+(?:\.[-a-zA-Z0-9]+)*\.[a-zA-Z]{2,}$/.test(email))return reply(400)
  // Jediný zápis znovu ověří oprávnění, aktuální revizi i stav vedoucího.
  const result=await sql(`INSERT INTO ${table}(year,revision,leader,name,phone,email,actor)
   SELECT ?,?,?,?,?,?,? WHERE ${owner}
   AND COALESCE((SELECT max(revision) FROM ${table} WHERE year=?),0)=?
   AND (? IS NULL OR EXISTS(SELECT 1 ${eligible} AND a.account=?))`,
   year,b.revision+1,b.leader,name,phone,email,id,hash,id,year,year,b.revision,b.leader,year,b.leader).run()
  return result.meta.changes===1?reply(200,{revision:b.revision+1}):reply(409)
 }catch{return reply(503)}
}
