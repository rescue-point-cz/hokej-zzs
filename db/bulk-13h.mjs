import {getPlatformProxy} from 'wrangler'
import assert from 'node:assert/strict'
import {onRequest,digest} from '../functions/api/velin/2027.js'
const mf=await getPlatformProxy({configPath:'wrangler.jsonc',persist:false,remoteBindings:false})
try{
 const db=mf.env.DB
 const sql=s=>db.prepare(s).run(), one=s=>db.prepare(s).first()
 for(const s of [
 'CREATE TABLE users(id TEXT PRIMARY KEY,subject TEXT,active INT)',
 'CREATE TABLE velin_roles(account TEXT,role TEXT,year INT)',
 'CREATE TABLE velin_sessions(account TEXT,digest TEXT,expires_at INT)',
 'CREATE TABLE tournaments(year INT,phase TEXT)',
 'CREATE TABLE audit_log(year INT,actor TEXT,action TEXT,object_id TEXT)',
 'CREATE TABLE duty_templates(id TEXT,audience TEXT)',
 'CREATE TABLE duties(year INT,id TEXT PRIMARY KEY,template TEXT,version INT,responsible TEXT,workgroup TEXT,state TEXT,return_reason TEXT,team TEXT)',
 "INSERT INTO tournaments VALUES(2027,'draft')",
 "INSERT INTO duty_templates VALUES('a','crew'),('b','organizer')",
 "INSERT INTO users VALUES('rad','one',1),('petr','two',1),('jana','three',1)",
 "INSERT INTO velin_roles VALUES('rad','admin',2027),('petr','crew',2027),('jana','organizer',2027)",
 "INSERT INTO duties VALUES(2027,'1','a',1,'rad','A','returned','Opravit',null),(2027,'2','a',1,NULL,'B','open',NULL,NULL),(2027,'3','b',1,NULL,NULL,'open',NULL,NULL)"
 ])await sql(s)
 const tokens={rad:'a'.repeat(64),petr:'b'.repeat(64),jana:'c'.repeat(64)}
 for(const [id,t] of Object.entries(tokens))await db.prepare("INSERT INTO velin_sessions VALUES(?,?,unixepoch()+900)").bind(id,await digest(t)).run()
 async function post(items,account,group,expected,user='rad'){
  const origin='https://hokej-app-test.habza.cz'
  const request=new Request(origin+'/api/velin/2027',{method:'POST',headers:{origin,'Content-Type':'application/json','X-Velin-Bulk':'1',cookie:'__Host-velin='+tokens[user]},body:JSON.stringify({action:'assignMany',items,account,group})})
  const response=await onRequest({request,env:{HOKEJ_TEST:db,VELIN_SYNC:'enabled'}})
  assert.equal(response.status,expected)
  if(expected===200)assert.equal((await response.json()).saved,items.length)
 }
 const pair=[['1',1],['2',1]]
 await post(pair,'petr',null,403,'petr')
 await post([],null,'A',400)
 await post([pair[0],pair[0]],'petr','A',400)
 await post(pair,null,null,400)
 await post(pair,null,'X'.repeat(81),400)
 await post([pair[0],['2',2]],'petr',null,409)
 await post([pair[0],['3',1]],'petr',null,409)
 await post(pair,'unknown',null,409)
 for(const change of ["state='verified'","state='submitted'","state='skipped'","team='X'","year=2026"]){
  await sql("UPDATE duties SET "+change+" WHERE id='2'")
  await post(pair,'petr','Rozpočet',409)
  await sql("UPDATE duties SET state='open',team=NULL,year=2027 WHERE id='2'")
 }
 await sql("UPDATE tournaments SET phase='closed'")
 await post(pair,null,'A',409)
 await sql("UPDATE tournaments SET phase='open'")
 assert.equal((await one("SELECT sum(version) AS n FROM duties")).n,3)
 const audit=async()=>(await one('SELECT count(*) AS n FROM audit_log')).n
 assert.equal(await audit(),0)
 await post(pair,null,' Finance ',200,'jana')
 assert.deepEqual(await one("SELECT responsible,workgroup,state,return_reason FROM duties WHERE id='1'"),{responsible:'rad',workgroup:'Finance',state:'returned',return_reason:'Opravit'})
 assert.equal(await audit(),2)
 await post(pair,'rad',null,409)
 assert.equal(await audit(),2)
 await post([['1',2],['2',2]],'petr',null,200)
 assert.deepEqual(await one("SELECT responsible,workgroup,state,return_reason FROM duties WHERE id='1'"),{responsible:'petr',workgroup:'Finance',state:'open',return_reason:null})
 const large=Array.from({length:61},(_,i)=>[String(i+10).padStart(32,'0'),1])
 await sql("INSERT INTO duties VALUES "+large.map(([id])=>"(2027,'"+id+"','a',1,NULL,NULL,'open',NULL,NULL)").join(','))
 await post(large,'petr','Rozpočet',200)
 assert.equal(await audit(),65)
 assert.equal((await one("SELECT count(*) n FROM duties WHERE workgroup='Rozpočet' AND responsible='petr'")).n,61)
 console.log('PASS isolated D1 bulk, rights, conflicts, audit, 61 duties')
}finally{await mf.dispose()}
