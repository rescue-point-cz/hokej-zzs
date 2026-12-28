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
 const post=async(user,b,status=200)=>{
  if(['comment','detail'].includes(b.action))b={account:user,...b}
  const r=await run(user,JSON.stringify(b))
  assert.equal(r.status,status,JSON.stringify([user,b,r]))
  return r.data
 }
 const sql=s=>db.prepare(s).run()
 await sql("INSERT INTO velin_names VALUES(2027,'rad','Radek'),(2027,'sport','Petr')")
 await post('rad',{action:'initialize'})
 const all=(await run('rad')).data.items
 const [x,y,z]=all.filter(d=>d.audience==='crew')
 const id=x.id,team=all.find(d=>d.team==='A').id
 const detail=(user='rad',duty=id,status=200,before=null)=>post(user,{action:'detail',id:duty,before},status)
 const note=(version,body,duty=id)=>({action:'comment',id:duty,version,body,requestId:randomBytes(16).toString('hex')})
 const act=(user,action,version,extra={})=>post(user,{action,id,version,...extra})
 await act('rad','assign',1,{account:'sport',group:'Organizace'})
 await act('sport','accepted',2)
 await act('sport','submitted',3)
 await act('rad','returned',4,{reason:'Původní důvod'})
 const migrateJournal=async()=>{
  const statements=readFileSync('session-13i.sql','utf8').trim().split(/;\s*\n(?=CREATE|INSERT|--)/)
  await db.batch(statements.map(s=>db.prepare(s.trim())))
 }
 await migrateJournal()
 await migrateJournal()
 if(process.argv.includes('--browser')){
  console.log('READY '+id)
  for await(const line of createInterface({input:process.stdin})){
   if(line==='exit')break
   const {user,body}=JSON.parse(line)
   console.log(JSON.stringify(await run(user,body)))
  }
  return
 }
 const before=await detail('sport')
 assert.equal(before.events.length,4)
 assert.equal(before.events[0].body,'Původní důvod')
 assert.equal(before.owner,'Petr')
 assert.ok(before.instructions&&before.goal)
 await detail('expired',id,401)
 await detail('sport',y.id,404)
 await detail('alice',id,404)
 await detail('bob',team,404)
 const td=await detail('alice',team)
 assert.ok(td.instructions&&!td.goal)
 await post('bob',note(1,'ne',team),409)
 await post('alice',note(1,'Ano',team))
 assert.equal((await detail('rad',team)).events[0].author,'alice')
 await post('sport',note(4,'zastaralé'),409)
 await post('sport',note(5,'   '),400)
 await post('sport',note(5,'x'.repeat(401)),400)
 await post('sport',{...note(5,'test'),author:'rad'},400)
 const b=note(5,'  <b>Led</b> 🏒  ')
 await post('sport',b)
 await post('sport',b)
 await post('sport',{...b,body:'jiný'},409)
 const a=await detail()
 assert.equal(a.events.length,5)
 assert.equal(a.events[0].body,'<b>Led</b> 🏒')
 assert.equal(a.events[0].author,'Petr')
 assert.equal(a.version,5)
 await act('sport','accepted',5)
 await act('sport','submitted',6)
 await act('rad','returned',7,{reason:'Druhý důvod'})
 await act('sport','accepted',8)
 await act('sport','submitted',9)
 await act('rad','verified',10)
 await post('sport',note(11,'po uzavření'),409)
 const closed=await detail('sport')
 assert.equal(closed.canComment,0)
 assert.deepEqual(closed.events.filter(e=>e.action==='returned').map(e=>e.body),['Druhý důvod','Původní důvod'])
 const bulk=async(account,version)=>{
  const body=JSON.stringify({action:'assignMany',items:[[y.id,version],[z.id,version]],account,group:'Sekretariát'})
  const request=new Request(host+'/api/velin/2027',{method:'POST',headers:{cookie:sessions.rad,origin:host,'X-Velin-Bulk':'1','Content-Type':'application/json'},body})
  assert.equal((await onRequest({request,env})).status,200)
 }
 await bulk('sport',1)
 for(const d of [y,z])assert.equal((await detail('sport',d.id)).events[0].assignee,'Petr')
 for(let i=0;i<31;i++)await post('sport',note(2,'zpráva '+i,y.id))
 const page=await detail('sport',y.id)
 assert.ok(page.more&&page.events.length===30)
 assert.equal((await detail('sport',y.id,200,page.events.at(-1).id)).events.length,2)
 await bulk('rad',2)
 await detail('sport',y.id,404)
 await post('sport',note(3,'po předání',y.id),409)
 assert.equal((await detail('rad',y.id)).events[0].assignee,'Radek')
 await sql("UPDATE tournaments SET phase='archive' WHERE year=2027")
 await post('rad',note(3,'archiv',y.id),409)
 assert.equal((await detail('rad',y.id)).canComment,0)
 assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM audit_log WHERE action='duties.comment'").first()).n,33)
 assert.equal((await db.prepare('PRAGMA foreign_key_check').all()).results.length,0)
 console.log('PASS 13i D1 journal, permissions, history, bulk, expiry, pagination, replay')
 })
}finally{rmSync(dir,{recursive:true,force:true})}
