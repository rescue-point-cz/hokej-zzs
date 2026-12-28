import {connect,migrate} from './local.mjs'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomBytes} from 'node:crypto'
import {createInterface} from 'node:readline'
import assert from 'node:assert/strict'
import {onRequest,digest} from '../functions/api/velin/2027.js'
const dir=mkdtempSync(join(tmpdir(),'sync-'))
try{
 migrate(dir)
 await connect(dir,async db=>{
 const env={HOKEJ_TEST:db,VELIN_SYNC:'enabled'}
 const host='https://hokej-app-test.habza.cz',sessions={}
 for(const script of ['session-13d.sql','session-13e.sql'])for(const s of readFileSync(script,'utf8').split(/;\s*\n/))if(s.trim())await db.prepare(s+';').run()
 await db.prepare("UPDATE tournaments SET phase='open' WHERE year=2027").run()
 for(const t of ['A','B']){
  await db.prepare('INSERT INTO teams VALUES (?,?)').bind(t,'Tým '+t).run()
  await db.prepare("INSERT INTO registrations(year,team,code,label,status) VALUES (2027,?,?,?,'confirmed')").bind(t,t,'Tým '+t).run()
 }
 for(const [name,role,team] of [['rad','organizer',null],['sport','sport',null],['alice','leader','A'],['bob','leader','B'],['expired','organizer',null]]){
  await db.prepare('INSERT INTO users(id,subject) VALUES (?,?)').bind(name,'mock:'+name).run()
  await db.prepare('INSERT INTO role_assignments(account,year,role,team) VALUES (?,2027,?,?)').bind(name,role,team).run()
  const token=randomBytes(32).toString('hex')
  sessions[name]='__Host-velin='+token
  await db.prepare('INSERT INTO velin_sessions VALUES (?,?,unixepoch()+?)').bind(await digest(token),name,name==='expired'?-60:600).run()
 }
 const run=async(user,body,origin=host,config=env)=>{
  const request=new Request(host+'/api/velin/2027',{method:body?'POST':'GET',headers:{cookie:sessions[user]||'',origin,'Content-Type':'application/json'},body})
  const res=await onRequest({request,env:config})
  assert.match(res.headers.get('Cache-Control'),/no-store/)
  return {status:res.status,data:await res.json()}
 }
 assert.equal((await run('rad',null,host,{})).status,404)
 assert.equal((await run('expired')).status,401)
 assert.equal((await run('anon')).status,401)
 const init='{"action":"initialize"}'
 assert.equal((await run('alice',init)).status,403)
 assert.equal((await run('rad',init,'https://example.org')).status,403)
 assert.equal((await run('rad','{"action":"initialize","subject":"fake"}')).status,400)
 assert.equal((await run('rad','x'.repeat(2049))).status,400)
 assert.equal((await run('rad')).data.items.length,0)
 if(process.argv.includes('--edition'))return (await import('./check-13e.mjs')).checkEdition(env,sessions,run)
 if(process.argv.includes('--clients'))await (await import('./auth-test.mjs')).testAuth(env,sessions,run)
 if(process.argv.includes('--clients')){await (await import('./sync-client-test.mjs')).testClients(run,async(user,body)=>{
  const request=new Request(host+'/api/velin/auth',{method:'POST',headers:{cookie:sessions[user]||'',origin:host,'Content-Type':'application/json'},body})
  const res=await (await import('../functions/api/velin/auth.js')).onRequest({request,env})
  if(res.headers.has('set-cookie'))sessions[user]=res.headers.get('set-cookie').split(';')[0]
  return res
 });return}
 console.log('READY')
 for await(const line of createInterface({input:process.stdin})){
  if(line==='exit')break
  const {user,body}=JSON.parse(line)
  console.log(JSON.stringify(await run(user,body)))
 }
 })
}finally{rmSync(dir,{recursive:true,force:true})}
