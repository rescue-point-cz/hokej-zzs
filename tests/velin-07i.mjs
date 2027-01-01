// Node 24: node tests/velin-07i.mjs
// All requests go directly to the Workers handlers with an in-memory SQLite fixture.
// No live bindings, real accounts, invitation flow or outgoing requests.
import {DatabaseSync} from 'node:sqlite'
import {onRequest as api} from '../functions/api/velin/2027.js'
import {onRequest as auth} from '../functions/api/velin/auth.js'
import {setup} from '../db/consult06.mjs'
import {digest,host} from '../db/session.mjs'
import assert from 'node:assert/strict'
const sql=new DatabaseSync(':memory:')
globalThis.fetch=async()=>{throw Error('Network disabled for rehearsal')}
const db={
 prepare(q){
  const stmt=sql.prepare(q)
  let params=[]
  return {
   bind(...args){
    params=q.includes('?1')?[Object.fromEntries(args.map((a,i)=>['?'+(i+1),a]))]:args
    return this
   },
   async first(){return stmt.get(...params)},
   all(){return {results:stmt.all(...params)}},
   run(){return stmt.columns().length?this.all():{meta:stmt.run(...params)}}
  }
 },
 batch(statements){
  sql.exec('SAVEPOINT batch')
  try{
   const result=statements.map(s=>s.run())
   sql.exec('RELEASE batch')
   return result
  }catch(error){
   sql.exec('ROLLBACK TO batch; RELEASE batch')
   throw error
  }
 }
}
sql.exec(`CREATE TABLE users(id primary key,subject,active);CREATE TABLE velin_keys(account,login,review,revision,retry_after,failures);
CREATE TABLE velin_roles(account,year,role,team);CREATE TABLE velin_sessions(account,digest,expires_at);CREATE TABLE velin_names(account,year,name);
CREATE TABLE tournaments(year,edition,venue,starts,ends,phase);INSERT INTO tournaments VALUES(2027,18,1,'2027-04-19','2027-04-21','open');CREATE TABLE venues(id,city,arena);INSERT INTO venues VALUES(1,'Test','Test');
CREATE TABLE teams(id TEXT PRIMARY KEY,name TEXT NOT NULL);
INSERT INTO teams VALUES('A','Test A'),('B','Test B'),('C','Test C');
CREATE TABLE registrations(team TEXT REFERENCES teams,label TEXT,status TEXT,year INTEGER,code TEXT COLLATE NOCASE,version INTEGER DEFAULT 1,UNIQUE(year,code),UNIQUE(year,label),PRIMARY KEY(year,team));
INSERT INTO registrations(team,label,status,year,code) VALUES('A','Test A','confirmed',2027,'A'),('B','Test B','confirmed',2027,'B'),('C','Test C','pending',2027,'C');
CREATE TABLE duties(id,year,template,state DEFAULT 'open',version DEFAULT 1,responsible,team,workgroup,return_reason,checked_by,due);
CREATE TABLE duty_templates(id,label,area,parent,audience);CREATE TABLE task_templates(id,days,instructions,goal,tip);
CREATE TABLE duty_journal(year,duty,action,actor,author,body,request_id,unique(year,duty,actor,request_id));CREATE TABLE audit_log(year,actor,action,object_id);
`)
sql.exec('CREATE VIEW role_assignments AS SELECT * FROM velin_roles')
await setup(db)
for(let i=1;i<=61;i++){
sql.prepare("INSERT INTO duty_templates VALUES(?,?,'Sport',NULL,'crew')").run(i,'Test '+i)
sql.prepare("INSERT INTO duties(id,year,template) VALUES(?,2027,?)").run(String(i).padStart(32,'0'),i)}

// Simulated login and application requests.
let n=0
const cookies={},code='d'.repeat(64)
async function send(a,b,status=200,login=false){
const req=new Request(host+'/api/velin/'+(login?'auth':'2027'),{method:b?'POST':'GET',headers:{"X-Velin-Bulk":["distribute147","moveGroups146","fillGroups","groupAssign","assignMany"].includes(b?.action)?"1":"0",origin:host,cookie:cookies[a]||'','Content-Type':'application/json'},body:b?JSON.stringify(b):undefined})
const r=await (login?auth:api)({request:req,env:{VELIN_SYNC:'enabled',HOKEJ_TEST:db}})
assert.equal(r.status,status,a+' '+b?.action+' #'+n+' actual '+r.status);n++
if(login&&b.action==='login'&&status===200)cookies[a]=r.headers.get('set-cookie').split(';')[0]
return r.json()}
await send('none',null,401)
for(let a of ['admin','crew','consultant']){
sql.prepare('INSERT INTO users VALUES(?,?,1)').run(a,a)
sql.prepare("INSERT INTO velin_keys VALUES(?,?,0,'test',0,0)").run(a,await digest('login:'+code))
if(a==='consultant')sql.exec("INSERT INTO velin_consult06 VALUES('consultant',2027)")
else sql.prepare('INSERT INTO velin_roles VALUES(?,2027,?,NULL)').run(a,a)
await send(a,{action:'login',account:a,code:'b'.repeat(64)},401,true)
await send(a,{action:'login',account:a,code},200,true)}
const admin=(b,s)=>send('admin',b,s), crew=(b,s)=>send('crew',b,s)
import {onRequest as consult} from '../functions/api/velin/consult.js'
async function share(a,b,status=200){
 const request=new Request(host+'/api/velin/consult',{headers:{cookie:cookies[a],origin:host,'content-type':'application/json'},method:b?'POST':'GET',body:b?JSON.stringify({...b,account:a}):undefined})
 const r=await consult({request,env:{VELIN_SYNC:'enabled',HOKEJ_TEST:db}})
 assert.equal(r.status,status,a+' '+b?.action+' #'+n+' actual '+r.status);n++
 return r.json()
}

// Staff metadata, group assignment and the review cycle.
const group='Hlavní pořadatel'
sql.prepare("UPDATE duties SET workgroup=? WHERE template<=5").run(group)
const before=()=>JSON.stringify(sql.prepare('SELECT * FROM duties ORDER BY id').all())
const snapshot=before()
{
 sql.exec("SAVEPOINT simple15; UPDATE duties SET template='g34',responsible='admin' WHERE template=1; INSERT INTO duty_templates VALUES('g34','Fotograf','Média',NULL,'crew')")
 const id=sql.prepare("SELECT id FROM duties WHERE template='g34'").get().id
 const cmd={action:'done15',account:'admin',id,version:1}
 await crew({...cmd,account:'crew'},403)
 await admin({...cmd,account:'crew'},403)
 await admin({...cmd,version:5},409)
 for(const change of ["template='g12'","template='g10'","template='g21'","state='returned'","state='submitted'","state='skipped'","responsible=NULL","responsible='crew'","team='A'",null]){
  sql.exec("SAVEPOINT restricted")
  sql.exec(change?"UPDATE duties SET "+change+" WHERE template='g34'":"UPDATE tournaments SET phase='closed'")
  const original=before()
  await admin(cmd,409)
  assert.equal(before(),original)
  sql.exec('ROLLBACK TO restricted; RELEASE restricted')
 }
 assert.equal((await admin()).items.find(d=>d.id===id).quick15,1)
 await admin(cmd)
 await admin(cmd,409)
 assert.equal(sql.prepare("SELECT count(*) n FROM audit_log WHERE action='duties.verified' AND object_id=?").get(id).n,1)
 assert.equal(sql.prepare("SELECT checked_by FROM duties WHERE state='verified' AND id=?").get(id).checked_by,'admin')
 sql.exec('ROLLBACK TO simple15; RELEASE simple15')
}
import {readFileSync} from 'node:fs'
// Test the real journal trigger and the API on a throwaway fixture.
{
 sql.exec(`SAVEPOINT assistant;
 DROP TABLE audit_log; DROP TABLE duty_journal;
 CREATE UNIQUE INDEX duty146 ON duties(year,id);
 CREATE TABLE audit_log(id INTEGER PRIMARY KEY,year,actor,action,object_id,created_at DEFAULT CURRENT_TIMESTAMP);
 UPDATE duties SET workgroup='Jiná',responsible='crew',state='returned',return_reason='Oprava',due='2027-01-03' WHERE template=1;
 UPDATE duties SET workgroup=NULL WHERE template=2;
 UPDATE duty_templates SET area='Ekonom' WHERE id IN (1,2);`)
 sql.exec(readFileSync(new URL('../db/session-13i.sql',import.meta.url),'utf8'))
 const [a,b]=sql.prepare('SELECT * FROM duties ORDER BY id LIMIT 2').all()
 const items=[[a.id,1,'Ekonomika','Jiná'],[b.id,1,'Ekonomika',null]]
 const body={action:'moveGroups146',account:'admin',items}
 const history={action:'moves146',account:'admin'}
 await crew({...body,account:'crew'},403)
 await crew({...history,account:'crew'},403)
 await admin({...body,account:'crew'},403)
 await admin({...body,items:[items[0],items[0]]},400)
 for(const change of ["version=2","workgroup='X'","state='verified'","state='submitted'","state='skipped'","team='A'","year=2026",null]){
  sql.exec('SAVEPOINT stale')
  sql.exec(change?'UPDATE duties SET '+change+' WHERE template=2':"UPDATE tournaments SET phase='closed'")
  const original=before()
  await admin(body,409)
  assert.equal(before(),original)
  assert.deepEqual((await admin(history)).events,[])
  sql.exec('ROLLBACK TO stale; RELEASE stale')
 }
 await admin({...body,items:[items[0],[b.id,1,'Sportovní úsek',null]]},409)
 assert.equal((await admin(body)).saved,2)
 await admin(body,409)
 const events=(await admin(history)).events
 assert.equal(events.length,2)
 for(const d of [a,b]){
  assert.deepEqual({...sql.prepare('SELECT * FROM duties WHERE id=?').get(d.id)},{...d,version:2,workgroup:'Ekonomika'})
  const e=events.find(e=>e.duty===d.id)
  assert.equal(e.author,'admin')
  assert.equal(e.body,'Pomocník · '+(d.workgroup||'Bez skupiny')+' → Ekonomika')
 }
 sql.exec('ROLLBACK TO assistant; RELEASE assistant')
}
const profile={action:'saveStaff',account:'admin',target:'crew',job:'Vedoucí příprav',phone:'+420 111 111 111',email:'private@example.test',rev:0}
await admin(profile)
await admin(profile,409)
await admin({action:'saveGroup',account:'admin',original:group,name:group,lead:'crew',members:['admin'],rev:0})
assert.equal(before(),snapshot)
const view=await admin()
assert.equal(view.items.length,61)
assert.equal(view.staff07[0].email,profile.email)
assert.equal(view.profiles[0].lead,'crew')
{
 sql.exec(`SAVEPOINT distribution;
 DROP TABLE audit_log; DROP TABLE duty_journal;
 CREATE UNIQUE INDEX duty147 ON duties(year,id);
 CREATE TABLE audit_log(id INTEGER PRIMARY KEY,year,actor,action,object_id,created_at DEFAULT CURRENT_TIMESTAMP);
 UPDATE duties SET workgroup='Ekonomika',state='accepted',due='2027-01-03' WHERE template=2;`)
 sql.exec(readFileSync(new URL('../db/session-13i.sql',import.meta.url),'utf8'))
 await admin({action:'saveGroup',account:'admin',original:'Ekonomika',name:'Ekonomika',lead:'admin',members:[],rev:0})
 const [a,b]=sql.prepare('SELECT * FROM duties ORDER BY id LIMIT 2').all()
 const items=[[a.id,1,group,1,'crew'],[b.id,1,'Ekonomika',1,'admin']]
 const body={action:'distribute147',account:'admin',items}
 await crew({...body,account:'crew'},403)
 await admin({...body,account:'crew'},403)
 await admin({...body,items:[]},400)
 await admin({...body,items:[items[0],items[0]]},400)
 await admin({...body,items:[items[0],[b.id,1,'Ekonomika',1,'crew']]},409)
 for(const change of ["UPDATE velin_groups07 SET rev=2","UPDATE velin_groups07 SET lead=NULL,members='[]'",
  "UPDATE duty_templates SET audience='organizer' WHERE id=1","UPDATE users SET active=0 WHERE id='crew'",
  "UPDATE tournaments SET phase='closed'",...["version=2","workgroup='X'","state='verified'","state='submitted'","state='skipped'","team='A'","responsible='crew'"].map(x=>'UPDATE duties SET '+x+' WHERE template=2')]){
  sql.exec('SAVEPOINT stale')
  sql.exec(change)
  const original=before()
  await admin(body,409)
  assert.equal(before(),original)
  assert.equal(sql.prepare('SELECT COUNT(*) n FROM duty_journal').get().n,0)
  sql.exec('ROLLBACK TO stale; RELEASE stale')
 }
 assert.equal((await admin(body)).saved,2)
 await admin(body,409)
 for(const d of [a,b]){
  const responsible=d===a?'crew':'admin'
  assert.deepEqual({...sql.prepare('SELECT * FROM duties WHERE id=?').get(d.id)},{...d,version:2,state:'open',responsible})
  assert.equal(sql.prepare("SELECT assignee FROM duty_journal WHERE duty=? AND action='assign'").get(d.id).assignee,responsible)
 }
 assert.equal(sql.prepare('SELECT COUNT(*) n FROM duty_journal').get().n,2)
 sql.exec('ROLLBACK TO distribution; RELEASE distribution')
}
const batch={action:'groupAssign',mode:'lead',target:'crew',account:'admin',rev:1,items:view.items.filter(t=>t.workgroup===group).map(t=>[t.id,t.version,t.workgroup])}
assert.equal(batch.items.length,5)
await admin(batch)
await admin(batch,409)
const assigned=await crew()
assert.equal(assigned.items.length,5)
assert(!assigned.staff07)
const {id}=assigned.items[0]
for(const t of assigned.items)await crew({action:'accepted',id:t.id,version:t.version})
await crew({action:'comment',id,version:3,account:'crew',body:'PRIVATE-JOURNAL',requestId:'d'.repeat(32)})
await crew({action:'submitted',id,version:3})
await crew({action:'verified',id,version:4},403)
await admin({action:'returned',id,version:4,reason:'PRIVATE-REASON'})
await crew({action:'accepted',id,version:5})
await crew({action:'submitted',id,version:6})
await admin({action:'verified',id,version:7})
assert.equal((await admin()).items.find(t=>t.id===id).state,'verified')
assert.equal(sql.prepare('SELECT COUNT(*) n FROM duties WHERE version=1').get().n,56)

// Two teams share a hotel. A financial change invalidates an earlier preview.
const afterTasks=before()
const rows=view.teamPlan.rows
for(let rev=0;rev<2;rev++)await admin({action:'saveTeam',account:'admin',rev,row:{...rows[rev],beds:10,players:15,lodging:'assigned',contact:'PRIVATE-CONTACT',billing:'PRIVATE-BILLING'}})
const lodging={action:'saveLodging',rev:2,account:'admin',providers:[['Hotel',19]],allocation:[['reg:A',0,true,false],['reg:B',0,false,false]]}
await admin(lodging,422)
lodging.providers[0][1]=20
await admin(lodging)
const preview=()=>share('admin',{action:'preview',local:[[],[],[]]})
const publish=(v,status)=>share('admin',{action:'publish',teamRev:v.teamRev,rev:v.rev,local:v.plan.slice(0,3),shared:v.plan.slice(3)},status)
const stale=await preview()
const entry={id:'',kind:'expense',task:id,party:'host',team:'',date:'',label:'Led',plan:5000000,actual:5500000,note:'PRIVATE-LEDGER'}
await admin({action:'saveFinance',account:'admin',entry,rev:3})
const plan=(await admin()).teamPlan
assert.equal(plan.rows.filter(t=>t.hotel==='Hotel').length,2)
assert.equal(plan.economy.actual.expense,5500000)
await publish(stale,409)
assert.equal((await share('consultant')).plan,null)
const v=await preview()
assert.equal(v.plan[0].length,61)
assert(v.plan[2].length>0)

// Consultant visibility, discussion, chronicle, withdrawal and logout.
const privateFields=/PRIVATE-|private@example|111 111 111|Vedoucí příprav/
assert.doesNotMatch(JSON.stringify(v),privateFields)
assert.equal(v.plan[2].some(row=>row[0].includes('Led')),true)
await publish(v,201)
assert.deepEqual((await share('consultant')).plan,v.plan)
assert.doesNotMatch(JSON.stringify(await send('consultant')),privateFields)
await send('consultant',profile,403)
await share('crew',null,403)
await share('consultant',{action:'note',rev:1,section:2,index:0,body:'Kontrola částky',request:crypto.randomUUID()},201)
const [thread]=(await share('admin')).notes
await share('admin',{action:'reply',id:thread.id,version:1,body:'Ověřeno'})
await share('admin',{action:'decision',id:thread.id,version:2,body:'Souhlasí'})
await share('consultant',{action:'lesson',rev:1,thread:thread.id,event:3,year:2027,area:'Finance',title:'Led',tip:'Ověřit částku',problem:'',success:'',solution:'',venue:'Test',request:crypto.randomUUID()})
const book={action:'book',rev:1}
assert.equal((await share('admin',book)).lessons.length,1)
await share('admin',{action:'withdraw',rev:1})
assert.equal((await share('consultant')).plan,null)
await share('consultant',book,409)
assert.equal(before(),afterTasks)
// 08a: planning, registration and application approval must leave duties and accounts intact.
const usersBefore=sql.prepare('SELECT * FROM users').all()
const initial=(await admin()).teamPlan
assert.equal(initial.history.length,13)
const row={...initial.blank,id:'',label:'HC Ústecký kraj',history:'ustecky',status:'asked',lead:'Test',contact:'PRIVATE-LEAD',deputy:'Model',deputyContact:'PRIVATE-DEPUTY',beds:3,lodging:'assigned'}
await admin({action:'saveTeam',account:'admin',row,rev:initial.rev})
const pending=(await admin()).teamPlan
const candidate=pending.rows.find(t=>t.history===row.history)
assert.equal(candidate.deputyContact,row.deputyContact)
const payment={id:'',kind:'fee',team:candidate.id,party:'host',date:'',label:'Záloha',plan:null,actual:100000,note:'PRIVATE-PAYMENT'}
await admin({action:'saveFinance',account:'admin',entry:payment,rev:pending.rev})
const submit={action:'registerTeam',account:'admin',id:candidate.id,status:candidate.status,label:row.label,code:'ULK',rev:pending.rev+1}
await crew({...submit,account:'crew'},403)
await send('consultant',submit,403)
await admin({...submit,code:'ABCDE'},400)
await admin({...submit,code:'A'},422)
sql.exec("UPDATE tournaments SET phase='archive'")
await admin(submit,409)
assert.equal(sql.prepare('SELECT count(*) n FROM teams').get().n,3)
sql.exec("UPDATE tournaments SET phase='open'")
await admin(submit)
await admin(submit,409)
const registered=await admin()
const linked=registered.teamPlan.rows.find(t=>t.history===row.history)
assert.equal(linked.status,'talk')
assert.equal(registered.teamPlan.rows.length,pending.rows.length)
assert.equal(registered.teamPlan.economy.expected,initial.economy.expected)
assert.equal(registered.teams.find(t=>t.code==='ULK').status,'pending')
const approval={...submit,action:'confirmTeam',id:linked.id,status:linked.status,rev:registered.teamPlan.rev}
await admin(approval)
await admin(approval,409)
const approved=await admin()
assert.equal(approved.teams.find(t=>t.code==='ULK').status,'confirmed')
assert.equal(approved.teamPlan.economy.expected,initial.economy.expected+initial.rate*100)
assert.equal(approved.teamPlan.rows.find(t=>t.id===linked.id).beds,3)
assert.doesNotMatch(JSON.stringify(await preview()),privateFields)
assert.deepEqual(sql.prepare('SELECT * FROM users').all(),usersBefore)
assert.equal(before(),afterTasks)
assert.equal(sql.prepare('SELECT count(*) n FROM teams').get().n,4)
assert.equal(approved.teamPlan.ledger.find(e=>e.kind==='fee').team,linked.id)
sql.exec("UPDATE registrations SET status='withdrawn' WHERE code='ULK'")
assert.equal((await admin()).teamPlan.rows.find(t=>t.id===linked.id).status,'out')
assert.equal((await preview()).plan[3].find(r=>r[0]===row.label)[1],'Odstoupil')
// 08b: two leaders and a pending team, all isolated from the organizer's private fields.
for(const team of ['A','B','C']){
 const user='lead'+team.toLowerCase()
 sql.prepare('INSERT INTO users VALUES(?,?,1)').run(user,user)
 sql.prepare("INSERT INTO velin_keys VALUES(?,?,0,'test',0,0)").run(user,await digest('login:'+code))
 sql.prepare("INSERT INTO velin_roles VALUES(?,2027,'leader',?)").run(user,team)
 await send(user,{action:'login',account:user,code},200,true)
}
const leadA=await send('leada')
assert.equal(leadA.myTeams.length,1)
assert.equal(leadA.myTeams[0].id,'reg:A')
assert.equal(leadA.myTeams[0].fee.due,1800000)
assert.equal(leadA.myTeams[0].locked,true)
assert.doesNotMatch(JSON.stringify(leadA),/PRIVATE-|Test B|Test C|Hotel|ledger|billing/)
assert.equal(leadA.teamPlan,undefined)
assert.deepEqual((await send('leadc')).myTeams,[])
const update={action:'saveMyTeam',id:'reg:A',account:'leada',rev:leadA.myTeams[0].rev,
 contacts:{captain:'Test 08b',captainContact:'test@example.test',alternate:'Model',alternateContact:'model@example.test'},
 players:16,beds:10,meals:31,lodging:'assigned'}
await send('leada',{...update,id:'reg:B'},403)
await send('leadb',{...update,account:'leadb'},403)
await send('leadc',{...update,account:'leadc',id:'reg:C'},403)
await send('leada',{...update,fee:0},400)
await send('leada',{...update,contacts:{...update.contacts,billing:'x'}},400)
await send('leada',{...update,beds:12},409)
await send('leada',{...update,meals:-5},400)
await send('leada',update)
await send('leada',update,409)
const after=(await admin()).teamPlan
const teamA=after.rows.find(t=>t.id==='reg:A')
assert.equal(teamA.captain,'Test 08b')
assert.equal(teamA.meals,31)
assert.equal(teamA.billing,'PRIVATE-BILLING')
assert.equal(after.rows.find(t=>t.id==='reg:B').captain,'')
assert.doesNotMatch(JSON.stringify(await send('leadb')),/Test 08b|model@example/)
assert.doesNotMatch(JSON.stringify(await preview()),/Test 08b|model@example/)
// Named rosters, role separation, revision checks and locked review.
const archiveReq={action:'readArchive09',account:'leada',id:'reg:A'}
const clubs09=(await send('leada',archiveReq)).clubs
assert.equal(clubs09.length,13)
const seasons09=clubs09.flatMap(c=>Object.values(c.years))
assert.equal(seasons09.length,43)
assert.equal(seasons09.flat().length,658)
assert.equal(new Set(seasons09.flat().map(x=>x[0])).size,283)
assert.ok(seasons09.flat().every(([id,name,num,pos])=>id&&name&&(num===null||Number.isInteger(num)&&num>=0&&num<=99)&&['','G','D','F'].includes(pos)))
await send('leadb',{...archiveReq,account:'leadb'},403)
await send('leadc',{...archiveReq,account:'leadc',id:'reg:C'},403)
await send('crew',{...archiveReq,account:'crew'},403)
await admin({...archiveReq,account:'admin'})
const lineup=[{name:'Player09',num:1,pos:'G',captain:false},{name:'Player10',num:7,pos:'D',captain:true}]
let rev09=after.rev,v09=0
await admin({action:'saveTeam',account:'admin',rev:rev09,row:{...teamA,roster:'approved'}},409)
async function rosterTest(user,op,players=[],note='',status=200,extra={}){
 await send(user,{action:'saveSheet',id:'reg:A',account:user,rev:rev09,version:v09,op,players,note,...extra},status)
 if(status===200){rev09++;v09++}
}
await rosterTest('leadb','draft',lineup,'',403)
await rosterTest('leadc','draft',lineup,'',403,{id:'reg:C'})
await rosterTest('crew','draft',lineup,'',403)
await rosterTest('leada','submit',[],'',400)
await rosterTest('leada','draft',[lineup[0],lineup[0]],'',400)
await rosterTest('leada','draft',[{...lineup[0],captain:true},lineup[1]],'',400)
await rosterTest('leada','draft',[{...lineup[0],pos:'K'}],'',400)
const incomplete09=lineup.map(x=>({...x,num:null,pos:''}))
await rosterTest('leada','draft',incomplete09)
assert.deepEqual((await send('leada')).sheets[0].players,incomplete09)
await rosterTest('leada','submit',incomplete09,'',400)
await rosterTest('leada','submit',[{...lineup[0],pos:''}],'',400)
await rosterTest('leada','submit',[{...lineup[0],num:null}],'',400)
await rosterTest('leada','draft',lineup)
assert.deepEqual((await send('leada')).sheets[0].players,lineup)
assert.deepEqual((await send('leadb')).sheets,[])
assert.doesNotMatch(JSON.stringify(await preview()),/Player09/)
await rosterTest('leada','submit',lineup,'',409,{version:0})
await rosterTest('leada','submit',lineup)
await rosterTest('leada','approve',[],'',403)
await rosterTest('leada','draft',lineup,'',409)
await rosterTest('admin','return',[],'',400)
await rosterTest('admin','return',[],'Oprav číslo')
assert.equal((await send('leada')).sheets[0].note,'Oprav číslo')
await rosterTest('leada','submit',lineup)
await rosterTest('admin','approve')
const reviewed=await admin()
assert.equal(reviewed.sheets[0].state,'approved')
const signed=reviewed.teamPlan.rows.find(t=>t.id==='reg:A')
assert.equal(signed.roster,'approved')
assert.equal(signed.players,16)
await admin({action:'saveTeam',account:'admin',rev:rev09,row:{...signed,roster:'waiting'}},409)
await rosterTest('leada','submit',lineup,'',409)
await rosterTest('admin','return',[],'Oprava po schválení')
sql.exec("UPDATE tournaments SET phase='archive'")
await rosterTest('leada','draft',lineup,'',409)
await send('leada',{...update,rev:rev09},409)
sql.exec("UPDATE tournaments SET phase='open'; UPDATE registrations SET status='withdrawn' WHERE code='A'")
assert.deepEqual((await send('leada')).myTeams,[])
assert.deepEqual((await send('leada')).sheets,[])
await send('leada',archiveReq,403)
await send('leada',{...update,rev:after.rev},403)
sql.exec("UPDATE registrations SET status='confirmed' WHERE code IN ('A','C')")
for(const id of 'DEFGHIJKL'){
 sql.prepare("INSERT INTO teams VALUES(?,?)").run(id,'Test '+id)
 sql.prepare("INSERT INTO registrations(team,label,status,year,code) VALUES(?,?,'confirmed',2027,?)").run(id,'Test '+id,id)
}
const schedulePlan={groups:3,seeds:[...'ABCDEFGHIJKL'],game:50,ice:15,rest:60,days:[11,11,8].map((count,i)=>({start:i?480:540,count,after:0,pause:0}))}
const save10={action:'saveSchedule',account:'admin',plan:schedulePlan,rev:0}
assert.equal((await admin()).schedule10,null)
await crew({...save10,account:'crew'},403)
await send('leada',{...save10,account:'leada'},403)
await admin({...save10,plan:{...schedulePlan,seeds:[...'ABCDEFGHIJKK']}},400)
await admin({...save10,plan:{...schedulePlan,seeds:[...'ABCDEFGHIJKZ']}},409)
await admin({...save10,plan:{...schedulePlan,game:120}},400)
await admin(save10)
await admin(save10,409)
assert.deepEqual((await admin()).schedule10,{rev:1,plan:schedulePlan})
assert.equal((await crew()).schedule10,undefined)
assert.equal((await send('leada')).schedule10,undefined)
sql.exec("UPDATE tournaments SET phase='archive'")
await admin({...save10,rev:1},409)
sql.exec("UPDATE tournaments SET phase='open'; UPDATE registrations SET status='withdrawn' WHERE code='D'")
await admin({...save10,rev:1},409)
assert.equal((await admin()).schedule10.rev,1)
sql.exec("UPDATE registrations SET status='confirmed' WHERE code='D'")
const lock10={action:'lockSchedule',account:'admin',rev:1,starts:'2027-04-19',teams:schedulePlan.seeds.map(id=>({id,label:'Test '+id}))}
await admin(lock10,409)
const drawn={...schedulePlan,draw:{mode:'pots',order:schedulePlan.seeds}}
import {preset12} from '../db/score11.mjs'
import {standings11 as rank12} from '../db/standings11.mjs'
sql.exec('SAVEPOINT rules12')
const profile12={...preset12('clean'),sn:'all',mvp:false}
const save12=rules=>({...save10,rev:1,plan:{...drawn,rules}})
for(const fields of [{win:1},{minutes:19},{clock:'bad'},{snWin:1},{keeper:0},{other:'x'}])
 await admin(save12({...profile12,...fields}),400)
await admin(save12(profile12))
assert.deepEqual((await admin()).schedule10.plan.rules,profile12)
await admin({...lock10,rev:2})
assert.deepEqual((await admin()).desk11.rules,profile12)
await admin({...save12(preset12()),rev:3},409)
const test12=(op,v,event,status=200)=>admin({action:'record11',account:'admin',game:1,rev:3,v,op,event},status)
await test12('start',0)
await test12('setClock',1,'12:01',400)
await test12('pause',1)
await test12('next',2)
await test12('pause',3)
await test12('next',4)
await test12('pause',5)
await test12('next',6,undefined,400)
await test12('end',6,undefined,400)
await test12('end',6,'other',400)
sql.exec('SAVEPOINT sn13a')
const end13a=value=>({op:'end',value,id:'a'.repeat(32),at:Date.now()})
await test12('pad13',6,end13a(null),400)
await test12('pad13',6,end13a('other'),400)
const finished13a=(await test12('pad13',6,end13a('away'))).record
assert.equal(finished13a.sn,'away')
assert.equal(finished13a.away,0)
assert.equal(finished13a.finished,7)
sql.exec('ROLLBACK TO sn13a; RELEASE sn13a')
await test12('end',6,'away')
const desk12=(await admin()).desk11
assert.equal(desk12.records[1].sn,'away')
assert.equal(desk12.records[1].away,0)
const standings12=rank12(desk12.games,desk12.records,[],desk12.rules)
assert.equal(standings12.groups[0].rows[0].id,desk12.games[0].pair[1])
assert.equal(standings12.groups[0].rows[0].points,2)
assert.equal(standings12.groups[0].rows[1].points,1)
await test12('reopen',7)
assert.equal((await admin()).desk11.records[1].sn,undefined)
await test12('home+',8,'01:45')
await test12('end',9,'away',400)
await test12('end',9)
assert.equal(rank12(desk12.games,(await admin()).desk11.records,[],profile12).groups[0].rows[0].points,3)
assert.equal(before(),afterTasks)
sql.exec('ROLLBACK TO rules12; RELEASE rules12')
await admin({...save10,rev:1,plan:drawn})
await admin(lock10,409)
lock10.rev=2
sql.exec("INSERT INTO velin_roles VALUES('crew',2027,'organizer',NULL)")
await crew({...lock10,account:'crew'},403)
sql.exec("DELETE FROM velin_roles WHERE account='crew' AND role='organizer'")
await crew({...lock10,account:'crew'},403)
await send('leada',{...lock10,account:'leada'},403)
await admin({...lock10,teams:[]},400)
await admin({...lock10,starts:'2027-04-20'},409)
await admin({...lock10,teams:lock10.teams.map(t=>({...t,label:'Wrong'}))},409)
sql.exec("UPDATE registrations SET status='withdrawn' WHERE code='D'")
await admin(lock10,409)
sql.exec("UPDATE registrations SET status='confirmed' WHERE code='D'")
await admin(lock10)
await admin(lock10,409)
const frozen=(await admin()).schedule10
assert.equal(frozen.rev,3)
assert.equal(frozen.lock.schedule.games.length,30)
assert.equal(frozen.lock.by,'admin')
await admin({...save10,rev:3},409)
assert.equal((await crew()).schedule10,undefined)
const unlock10={action:'unlockSchedule',rev:3,account:'admin',reason:'Change rink hours'}
await admin({...unlock10,reason:' '},400)
await crew({...unlock10,account:'crew'},403)
sql.exec("UPDATE tournaments SET phase='archive'")
await admin(unlock10,409)
sql.exec("UPDATE tournaments SET phase='open'; UPDATE registrations SET label='Updated' WHERE team='D'")
assert.deepEqual((await admin()).schedule10,frozen)
await admin(unlock10)
await admin(unlock10,409)
await admin({...save10,rev:4,plan:drawn})
const corrected=(await admin()).schedule10
assert.equal(corrected.lock,undefined)
assert.equal(corrected.events[0].reason,unlock10.reason)
assert.equal(corrected.events.length,2)
const protocol={action:'protocol10',rev:3,account:'admin'}
assert.deepEqual((await admin(protocol)).lock,frozen.lock)
await admin({...protocol,rev:4},404)
await crew({...protocol,account:'crew'},403)
await send('leada',{...protocol,account:'leada'},403)
await send('consultant',{...protocol,account:'consultant'},403)
await admin({...lock10,rev:5,teams:lock10.teams.map(t=>t.id==='D'?{...t,label:'Updated'}:t)})
assert.equal((await admin()).schedule10.rev,6)
assert.deepEqual((await admin(protocol)).lock,frozen.lock)
assert.deepEqual(JSON.parse(sql.prepare("SELECT snapshot FROM velin_schedule_events10 WHERE rev=3").get().snapshot).lock,frozen.lock)
assert.equal(before(),afterTasks)
const cmd11=(op,v,extra={})=>({action:'record11',account:'admin',game:1,rev:6,v,op,...extra})
assert.equal((await crew()).desk11,undefined)
await crew(cmd11('start',0,{account:'crew'}),403)
await send('leada',cmd11('start',0,{account:'leada'}),403)
await admin(cmd11('start',0,{rev:3}),409)
await admin(cmd11('start',0,{game:19}),400)
await admin(cmd11('start',0,{home:7}),400)
await admin(cmd11('home+',0),400)
sql.exec("INSERT INTO velin_roles VALUES('crew',2027,'sport',NULL)")
const sport11=await crew()
assert.equal(sport11.desk11.games.length,30)
assert.equal(sport11.schedule10,undefined)
await crew(cmd11('start',0,{account:'crew'}))
await admin(cmd11('start',0),409)
await admin(cmd11('start',0,{game:2}),409)
await admin(cmd11('home-',1),400)
await admin(cmd11('home+',1))
await admin(cmd11('away+',1),409)
await admin(cmd11('pause',2))
await admin(cmd11('next',3))
await admin(cmd11('away+',4))
await admin(cmd11('away-',5))
await admin(cmd11('end',6))
await admin(cmd11('home+',7),400)
await crew(cmd11('reopen',7,{account:'crew'}),403)
await admin({...unlock10,rev:6},409)
const result11=(await admin()).desk11.records[1]
assert.deepEqual([result11.home,result11.away,result11.state,result11.period],[1,0,'final',2])
await admin(cmd11('reopen',7))
await admin(cmd11('resume',8))
await admin(cmd11('pause',9))
await admin(cmd11('next',10))
await admin(cmd11('pause',11))
await admin(cmd11('next',12),400)
await admin(cmd11('end',12))
sql.exec("UPDATE tournaments SET phase='archive'")
await admin(cmd11('start',0,{game:2}),409)
sql.exec("UPDATE tournaments SET phase='open'")
assert.equal(sql.prepare('SELECT count(*) n FROM velin_reports11').get().n,13)
assert.equal(before(),afterTasks)
const event11=(v,event,status=200)=>admin(cmd11('event',v,{game:2,event}),status)
const [left11,right11]=frozen.lock.schedule.games[1].pair
const sheet11=(team,state)=>sql.prepare('INSERT OR REPLACE INTO velin_rosters09 VALUES(?,1,?)').run(team,JSON.stringify({state,note:'PRIVATE',players:[...lineup,{name:'Zero',num:0,pos:'F'},{name:'Two',num:2,pos:'F'}]}))
sheet11(left11,'approved');sheet11(right11,'sent')
const open11=(await admin(cmd11('start',0,{game:2}))).record
sql.exec('SAVEPOINT padtest')
const tablet=(v,value,status=200)=>admin(cmd11('pad13',v,{game:2,event:{id:String(v).padStart(32,'0'),op:'event',value,at:Date.now()}}),status)
const goal13={kind:'goal',side:'home',id:0,player:0,time:'04:59',assists:[7,2],confirmed:true}
await tablet(1,{...goal13,assists:[0]},400)
await tablet(1,{...goal13,side:'away'},400)
const p13=(await tablet(1,goal13)).record
assert.equal(p13.home,1)
assert.equal(p13.events[0].player,0)
assert.equal(p13.v,2)
await tablet(1,goal13,409)
const correction=(await tablet(2,{...goal13,id:2,player:7,assists:[]})).record
assert.equal(correction.home,1)
assert.equal(correction.events[0].player,7)
assert.equal((await tablet(3,{kind:'delete',id:2})).record.home,0)
const transition13=(v,op,value=null,status=200)=>admin(cmd11('pad13',v,{game:2,event:{id:String(v).padStart(32,'0'),op,value,at:Date.now()}}),status)
await transition13(4,'end',null,400)
await transition13(4,'pause')
await transition13(5,'end',null,400)
await transition13(5,'next')
await transition13(6,'pause')
await transition13(7,'next')
await transition13(8,'pause')
sql.exec('SAVEPOINT verify13b')
await tablet(9,goal13)
await tablet(10,{...goal13,confirmed:false})
const old13=(await tablet(11,{...goal13,time:'02:10',confirmed:false})).record
await transition13(12,'verifyTimes',3,400)
const verified13=(await transition13(12,'verifyTimes',2)).record
assert.deepEqual(verified13.events,old13.events.map(e=>({...e,confirmed:true})))
assert.equal(verified13.home,3)
await transition13(12,'verifyTimes',2,409)
await transition13(13,'verifyTimes',0,400)
await transition13(13,'end')
await transition13(14,'verifyTimes',2,400)
sql.exec('ROLLBACK TO verify13b; RELEASE verify13b')
await transition13(9,'end','home',400)
assert.equal((await transition13(9,'end')).record.finished,10)
await transition13(9,'end',null,409)
await transition13(10,'resume',null,400)
sql.exec('ROLLBACK TO padtest; RELEASE padtest')
assert.equal(open11.squads[1].length,0)
assert.equal(open11.squads[0].length,4)
assert(!JSON.stringify(open11).includes('PRIVATE'))
sheet11(left11,'returned')
const goal11={side:'home',id:2,kind:'goal',time:'04:59',player:0,assists:[7,2]}
await admin(cmd11('home+',1,{game:2}))
for(const bad of [{side:'away'},{player:33},{assists:[7,7]},{assists:[0]},{assists:[1,2,7]},{assists:[99]},{time:'04:61'},{id:0},{period:99}])await event11(2,{...goal11,...bad},400)
assert.equal((await event11(2,goal11)).record.home,1)
await event11(2,goal11,409)
const goalie11={kind:'keeper',side:'home',player:1,time:'05:00',id:0}
await event11(3,{...goalie11,player:7},400)
await event11(3,goalie11)
await event11(4,{...goalie11,player:null})
const pen11={...goalie11,kind:'penalty',minutes:2,reason:'Hákování',player:7}
await event11(5,{...pen11,minutes:-1},400)
await event11(5,{...pen11,reason:''},400)
await event11(5,{...pen11,side:'away'},400)
await event11(5,pen11)
await event11(6,{...pen11,id:6,minutes:5})
await event11(7,{...pen11,side:'away',player:null})
const saved11=(await crew()).desk11.records[2]
assert.equal(saved11.events[3].minutes,5)
assert.equal(saved11.events[0].player,0)
assert.equal(saved11.home,1)
await admin(cmd11('end',8,{game:2}))
await event11(9,goal11,400)
await admin(cmd11('reopen',9,{game:2}))
assert.equal((await event11(10,{kind:'delete',id:2})).record.home,0)
await event11(11,{kind:'delete',id:2},400)
await admin(cmd11('end',11,{game:2}))
assert.equal(before(),afterTasks)
import {standings11,decision11} from '../db/standings11.mjs'
import {plan10 as fixture11} from '../db/draw10.mjs'
for(const groups of [2,3])for(let n=3;n<=6;n++){
 const seeds=Array.from({length:n*groups},(_,i)=>'t'+i)
 const total=seeds.length*(groups+n-2)/2,day=Math.round(total/3)
 const {games}=fixture11({groups,seeds,game:20,rest:10,ice:5,days:[day,day,total-2*day].map(count=>({count,start:360,after:0,pause:0}))})
 const records={}
 const report=extras=>standings11(games,records,extras)
 const end=g=>{
  const [a,b]=g.pair.map(id=>seeds.indexOf(id))
  records[g.no]={state:'final',home:a<b?3:1,away:a<b?1:3,v:1}
 }
 assert(!report().settled)
 games.filter(g=>!g.rank).forEach(end)
 const stage=report()
 assert(stage.settled&&!stage.complete)
 assert.equal(stage.groups[0].rows[0].points,(n-1)*2)
 assert.equal(stage.groups[0].rows[0].gf,(n-1)*3)
 assert(!report([{id:'t0',rule:'pending'}]).settled)
 assert.equal(report([{id:'t0',rule:'exclude'}]).groups[0].rows[0].n,n-2)
 assert(!report([{id:'t0',rule:'include'}]).games.some(g=>g.rank&&g.pair.includes('t0')))
 stage.games.filter(g=>g.rank).forEach(end)
 assert(report().complete)
 assert.deepEqual(report().bands.flatMap(t=>t.rows.map(x=>x.id)),seeds)
 records[1].state='pause'
 assert(!report().settled)
 assert(report().games.filter(g=>g.rank).every(g=>g.blocked))
}
const chart11=async()=>{
 const x=(await admin()).desk11
 return standings11(x.games,x.records,x.extras)
}
const action11=(game,op,v,event,status=200)=>admin(cmd11(op,v,{game,event}),status)
for(let game=3;game<=18;game++){
 await action11(game,'start',0)
 await action11(game,'end',1)
}
const resolve11=async t=>{
 const v=(await admin()).desk11.records[t.anchor].v
 const event={token:t.token,order:t.rows.map(x=>x.block),reason:'Modelový los'}
 await action11(t.anchor,'order',v,event,400)
 event.order=t.rows.map((x,i)=>i)
 await crew(cmd11('order',v,{game:t.anchor,account:'crew',event}),403)
 await action11(t.anchor,'order',v,event)
}
assert(!(await chart11()).settled)
for(const t of (await chart11()).groups)if(t.tie)await resolve11(t)
assert((await chart11()).settled)
await action11(3,'reopen',3)
assert(!(await chart11()).settled)
await action11(3,'end',4)
assert((await chart11()).groups[2].tie)
await resolve11((await chart11()).groups[2])
const advancing11=await chart11()
assert(advancing11.settled)
await action11(19,'advance',0,['A','A'],409)
for(const g of advancing11.games.filter(g=>g.rank)){
 await action11(g.no,'advance',0,g.pair)
 await action11(g.no,'end',1)
}
await action11(3,'reopen',6,undefined,409)
for(const t of (await chart11()).bands)await resolve11(t)
assert((await chart11()).complete)
assert.equal(before(),afterTasks)
import {onRequest as live11api} from '../functions/api/zive-2027.js'
async function get11e(method='GET',expected=200){
 const req=new Request(host+'/api/zive-2027',{method})
 const response=await live11api({request:req,env:{VELIN_SYNC:'enabled',HOKEJ_TEST:db}})
 assert.equal(response.status,expected)
 assert.equal(response.headers.get('Cache-Control'),'no-store')
 return (await response.json()).view
}
assert.equal(await get11e(),null)
await get11e('POST',405)
const cast11={action:'broadcast11',account:'admin',enabled:true,rev:6}
await crew({...cast11,account:'crew'},403)
await admin({...cast11,rev:5},409)
await admin({...cast11,enabled:'yes'},400)
await admin(cast11)
assert((await admin()).live11)
const view11=await get11e()
assert(view11.complete)
assert.equal(view11.games.length,30)
assert.equal(view11.bands.length,4)
assert(!/PRIVATE|Player09|Modelový los|admin|Zero|squads|reason|assists|captain|account|billing|author|duty|actor|contact|decision|player|records/.test(JSON.stringify(view11)))
assert.deepEqual(Object.keys(view11.games[0]).sort(),['day','goals','no','pair','period','phase','score','start','state'])
sql.exec("UPDATE tournaments SET phase='archive'")
assert.equal(await get11e(),null)
sql.exec("UPDATE tournaments SET phase='open'")
await admin({...cast11,enabled:false})
assert.equal(await get11e(),null)
assert.equal(before(),afterTasks)
await send('admin',{action:'logoutAll'},200,true)
await admin(null,401)
console.log(n,'requests passed on isolated SQLite')
import {step11,elapsed11,format11} from '../db/score11.mjs'
import {stats11} from '../db/stats11.mjs'
{
 const roster=[{name:'G',num:1,pos:'G'},{name:'D',num:0,pos:'D'},{name:'F',num:4,pos:'F'}]
 const game={no:1,pair:['a','b']}
 let state=step11(null,'start',true,null,[roster,roster],1000)
 const tick=(op,now,event)=>{state=step11(state,op,true,event,undefined,now);assert(state)}
 tick('stopClock',71500)
 assert.equal(format11(elapsed11(state,111111)),'01:10')
 assert.equal(step11(state,'setClock',true,'02:60'),null)
 tick('setClock',80000,'04:23')
 tick('runClock',82000)
 tick('event',83000,{id:0,kind:'keeper',player:1,time:'04:24',side:'away'})
 tick('home+',85000)
 assert.equal(state.events[1].captured,'04:26')
 const goal={kind:'goal',id:state.v,player:0,assists:[4],side:'home',time:'04:25',confirmed:true}
 assert.equal(step11(state,'event',true,{...goal,time:''}),null)
 tick('event',87000,goal)
 assert.equal(state.events[1].captured,'04:26')
 assert(state.events[1].confirmed)
 tick('pause',90000)
 assert.equal(format11(elapsed11(state,190000)),'04:31')
 tick('next',200000)
 assert.equal(format11(elapsed11(state,200400)),'00:00')
 tick('event',201000,{id:0,kind:'keeper',player:null,time:'00:01',side:'away'})
 tick('home+',202900,'00:02')
 tick('away+',203000)
 tick('event',204000,{id:0,kind:'penalty',side:'home',player:4,time:'00:04',reason:'Test',minutes:2})
 tick('end',205000)
 const report=()=>stats11([game],{1:state})
 const {summary,players,keepers}=report()
 assert.deepEqual(summary,{games:1,goals:3,unknown:2,unconfirmed:2,empty:1,noKeeper:1,teamMinutes:0})
 assert.equal(players[0].num,0)
 assert.equal(players[1].assists,1)
 assert.equal(players[1].minutes,2)
 assert.equal(keepers[0].against,1)
 assert.equal(keepers[0].appearances,1)
 assert.equal(stats11([game],{1:state},'a').summary.goals,2)
 tick('reopen',206000)
 assert.equal(report().summary.games,0)
 tick('event',207000,{id:goal.id,kind:'delete'})
 tick('end',208000)
 assert.equal(report().keepers[0].against,0)
 assert.equal(report().players[0].points,0)
}
