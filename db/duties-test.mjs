import {readFileSync} from 'node:fs'
import {connect,migrate} from './local.mjs'
import {initialize,list,assign,advance} from './duties.mjs'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const dir=mkdtempSync(join(tmpdir(),'duties-'))
let n=0
function eq(a,b){assert.deepEqual(a,b);n++}
try{
 migrate(dir)
 await connect(dir,async db=>{
 for(const script of ['session-13d.sql','session-13e.sql'])for(const s of readFileSync(script,'utf8').split(/;\s*\n/))if(s.trim())await db.prepare(s+';').run()
 const sql=s=>db.prepare(s).run()
 await sql("INSERT INTO users(id,subject) VALUES ('o','org'),('s','staff'),('x','alice'),('y','bob')")
 await sql("INSERT INTO role_assignments(account,year,role) VALUES ('o',2027,'organizer'),('s',2027,'sport')")
 for(let i=1;i<=10;i++){
  await sql("INSERT INTO teams VALUES ('t"+i+"','Team "+i+"')")
  await sql("INSERT INTO registrations(year,team,code,label,status) VALUES (2027,'t"+i+"','T"+i+"','Team "+i+"','"+(i<=8?'confirmed':'pending')+"')")
 }
 await sql("INSERT INTO role_assignments(account,year,role,team) VALUES ('x',2027,'leader','t1'),('y',2027,'leader','t2')")
 const init=(actor='org')=>initialize(db,actor,2027)
 const see=actor=>list(db,actor,2027)
 const act=(actor,d,v,state)=>advance(db,actor,2027,d.id,v,state)
 eq(await init('alice'),0)
 eq(await init(),109)
 eq(await init(),0)
 eq((await see('org')).length,109)
 eq(await see('alice'),[])
 eq(await see('unknown'),[])
 await sql("UPDATE tournaments SET phase='open' WHERE year=2027")
 const rows=await see('alice')
 eq(rows.length,6)
 eq(rows.every(d=>d.team==='t1'),true)
 const d=rows[0]
 eq(await act('bob',d,1,'accepted'),0)
 eq(await act('alice',d,1,'accepted'),1)
 eq(await act('alice',d,1,'submitted'),0)
 eq(await act('alice',d,2,'submitted'),1)
 eq(await act('alice',d,3,'verified'),0)
 eq(await act('org',d,3,'returned'),1)
 eq(await act('alice',d,4,'accepted'),1)
 eq(await act('alice',d,5,'submitted'),1)
 eq(await act('org',d,6,'verified'),1)
 const all=await see('org'),crew=all.find(x=>x.audience==='crew'),main=all.find(x=>x.audience==='organizer')
 eq(await assign(db,'org',2027,main.id,1,'s'),0)
 eq(await assign(db,'org',2027,crew.id,1,'x'),0)
 eq(await assign(db,'org',2027,crew.id,1,'s','Led'),1)
 eq((await see('staff')).map(x=>x.workgroup),['Led'])
 eq(await act('staff',crew,2,'accepted'),1)
 await sql("UPDATE registrations SET status='confirmed' WHERE team='t9'")
 eq(await init(),6)
 eq((await see('org')).length,115)
 eq((await see('staff'))[0].state,'accepted')
 eq((await see('alice')).find(x=>x.id===d.id).state,'verified')
 await sql("UPDATE users SET active=0 WHERE id='s'")
 eq(await see('staff'),[])
 eq(await act('staff',crew,3,'submitted'),0)
 await sql("UPDATE registrations SET status='withdrawn' WHERE team='t1'")
 eq(await see('alice'),[])
 await sql("UPDATE tournaments SET phase='archive' WHERE year=2027")
 eq(await act('org',crew,3,'submitted'),0)
 eq(await init(),0)
 eq((await db.prepare("SELECT count(*) n FROM audit_log").first()).n,10)
 eq((await db.prepare("PRAGMA foreign_key_check").all()).results,[])
 console.log('PASS',n)
 })
}finally{rmSync(dir,{recursive:true,force:true})}
