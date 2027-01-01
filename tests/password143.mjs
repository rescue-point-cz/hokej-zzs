// Node 24: node tests/password143.mjs
// All requests go directly to the Workers handlers with an in-memory SQLite fixture.
// No live bindings, real accounts, invitation flow or outgoing requests.
import {DatabaseSync} from 'node:sqlite'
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
const req=new Request(host+'/api/velin/'+(login?'auth':'2027'),{method:b?'POST':'GET',headers:{"X-Velin-Bulk":["fillGroups","groupAssign","assignMany"].includes(b?.action)?"1":"0",origin:host,cookie:cookies[a]||'','Content-Type':'application/json'},body:b?JSON.stringify(b):undefined})
const r=await auth({request:req,env:{VELIN_SYNC:'enabled',HOKEJ_TEST:db}})
assert.equal(r.status,status,a+' '+b?.action+' #'+n+' actual '+r.status);n++
if(login&&b.action==='login'&&status===200)cookies[a]=r.headers.get('set-cookie').split(';')[0]
return r.json()}
for(let a of ['admin','crew','consultant']){
sql.prepare('INSERT INTO users VALUES(?,?,1)').run(a,a)
sql.prepare("INSERT INTO velin_keys VALUES(?,?,0,'test',0,0)").run(a,await digest('login:'+code))
if(a==='consultant')sql.exec("INSERT INTO velin_consult06 VALUES('consultant',2027)")
else sql.prepare('INSERT INTO velin_roles VALUES(?,2027,?,NULL)').run(a,a)
await send(a,{action:'login',account:a,code:'b'.repeat(64)},401,true)
await send(a,{action:'login',account:a,code},200,true)}
const proof='e'.repeat(64),next='f'.repeat(64)
const change={action:'password143',account:'admin',original:code,proof}
const set=(body={},s=200,a='admin')=>send(a,{...change,...body},s,true)
const login=(v,s=200,a='admin')=>send(a,{action:'login',account:a,code:v},s,true)
await set({},401,'none')
await set({account:'crew'},403,'crew')
await set({account:'crew'},400)
await set({proof:'short'},400)
await set({proof:code},400)
await set({original:next},403)
await login(proof,401)
cookies.other=cookies.admin
delete cookies.admin
await login(code)
await set()
await set({},401,'other')
await login(proof)
await login(code)
await set({proof:next})
await login(proof,401)
await login(next)
await login(code)
await login(code,200,'crew')
await login(next,401,'crew')
await login(code,200,'consultant')
for(let i=0;i<8;i++)await login(proof,401)
await login(next,401)
await login(code,401)
sql.exec("UPDATE velin_keys SET retry_after=0 WHERE account='admin'")
await login(next)
sql.exec("UPDATE velin_roles SET role='crew' WHERE account='admin'")
await login(next,401)
sql.exec("UPDATE velin_roles SET role='admin' WHERE account='admin';UPDATE velin_keys SET revision='new' WHERE account='admin'")
await login(next,401)
await login(code)
assert.equal(sql.prepare("SELECT login FROM velin_keys WHERE account='admin'").get().login,await digest('login:'+code))
assert.equal(sql.prepare("SELECT count(*) n FROM audit_log WHERE action='auth.password143'").get().n,2)
console.log(n,'requests passed')
