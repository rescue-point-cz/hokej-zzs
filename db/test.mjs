import {DatabaseSync} from 'node:sqlite'
import {readdirSync} from 'node:fs'
import {connect,migrate} from './local.mjs'
import {plan,importLocal} from './import.mjs'
import {submit,roster} from './access.mjs'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const dir=mkdtempSync(join(tmpdir(),'hokej13-'))
let n=0
function ok(label,actual,expected){assert.deepEqual(actual,expected,label);console.log(++n,'OK',label)}
try{
 migrate(dir)
 migrate(dir)
 await connect(dir,async db=>{
 const sql=s=>db.prepare(s).run(), one=s=>db.prepare(s).first().then(r=>Object.values(r)[0])
 const count=t=>one('SELECT count(*) FROM '+t)
 async function denied(label,fn,reason=/constraint|invalid match side|existing events/i){await assert.rejects(fn,reason);ok(label,true,true)}
 ok('migrations twice',await count('d1_migrations'),6)
 ok('2025',await one('SELECT city FROM venues JOIN tournaments ON venue=id WHERE year=2025'),'Klášterec nad Ohří')
 ok('templates',await count('task_templates'),61)
 ok('no demo accounts',await count('users'),0)
 const key='hokej-zzs-11b-demo-2027-v1'
 const demo={[key]:{start:'2027-04-19',version:2,teams:['A','B','C'].map(code=>({name:'Team '+code,code,yes:true,paid:true,players:10,roster:2,beds:15,food:55})),
 tasks:JSON.parse(readFileSync('guide.json')).map(([days,name,owner,how,goal,tip],i)=>({days,name,owner,how,goal,tip,done:i<8})),entries:[{name:'Ice',kind:2,estimate:55500}]},
 'hokej-zzs-local-teams-v1':[{name:'Team A',year:2027,leader:'internal',status:'confirmed'}],
 'hokej-zzs-local-years-v1':[{year:2025,city:'Chomutov'}],'hokej-zzs-prep-checklist-v1':{x:true}}
 const bad=structuredClone(demo);bad[key].teams[0].yes=false
 assert.throws(()=>plan(bad),/Conflicting/);ok('conflict before writing',await count('imports'),0)
 const invalid=structuredClone(demo);invalid[key].entries[0].estimate=-1
 await denied('invalid amount',()=>importLocal(db,invalid))
 ok('rollback',await count('teams'),0)
 const review=await importLocal(db,demo)
 ok('local correction',review[0].city,'Klášterec nad Ohří')
 ok('completed tasks',await count('tasks WHERE stage=3'),8)
 ok('remaining tasks',await count('tasks WHERE stage=0'),53)
 ok('beds',await one('SELECT sum(beds) FROM accommodation_orders'),45)
 ok('meals',await one('SELECT sum(portions) FROM meal_orders'),165)
 ok('pending payments',await count("payments WHERE state='unverified'"),3)
 ok('costs in halers',await one('SELECT sum(estimate) FROM costs'),55500)
 await denied('duplicate import',()=>importLocal(db,demo))
 await sql("INSERT INTO users VALUES('l','issuer:leader',1),('o','issuer:organizer',1)")
 await sql("INSERT INTO role_assignments VALUES(1,'l',2027,'leader','2027-A'),(2,'o',2027,'organizer',NULL)")
 await denied('no player login role',()=>sql("INSERT INTO role_assignments VALUES(3,'l',2027,'player',NULL)"))
 await denied('no global leader',()=>sql("INSERT INTO role_assignments VALUES(3,'l',2027,'leader',NULL)"))
 await denied('wrong year',()=>sql("INSERT INTO role_assignments VALUES(3,'l',2026,'leader','2027-A')"))
 await sql("INSERT INTO players VALUES('p','Hidden Name'),('q','Team B Secret')")
 await sql("INSERT INTO roster_entries VALUES(2027,'2027-A','p',12,'F',1),(2027,'2027-B','q',12,'G',1)")
 await denied('duplicate jersey',()=>sql("INSERT INTO roster_entries VALUES(2027,'2027-A','q',12,'G',1)"))
 await sql("UPDATE tournaments SET phase='open',published=1 WHERE year=2027")
 const duty="INSERT INTO duties(year,id,template,team,responsible) VALUES(2027,'a','roster','2027-A','l')"
 await denied("foreign duty",()=>sql(duty.replace("2027-A","2027-B")),/invalid assignment/)
 await sql(duty)
 await denied("self verification",()=>sql("UPDATE duties SET state='verified',checked_by='l'"),/invalid assignment/)
 await sql("UPDATE duties SET state='verified',checked_by='o'")
 ok("organizer verification",await count("duties WHERE state='verified'"),1)
 const read=(team,year=2027)=>roster(db,'issuer:leader',year,'2027-'+team)
 ok('own roster',(await read('A')).length,1)
 ok('another roster',await read('B'),[])
 ok('other year',await read('A',2026),[])
 await sql("UPDATE users SET active=0 WHERE id='l'")
 ok('inactive',await read('A'),[])
 await sql("UPDATE users SET active=1 WHERE id='l'")
 const send=t=>submit(db,'issuer:leader',2027,'2027-'+t,1)
 ok('foreign submit',await send('B'),false)
 ok('own submit',await send('A'),true)
 ok('stale version',await send('A'),false)
 ok('audit',await count('audit_log'),1)
 ok('teams private',await count('public_teams'),0)
 await sql("UPDATE registrations SET published=1,roster=2 WHERE team IN ('2027-A','2027-B')")
 await sql("INSERT INTO matches(year,id,home,away,state,home_score,away_score) VALUES(2027,'m','2027-A','2027-B','final',1,0)")
 const goal="INSERT INTO match_events VALUES(2027,'m','e','2027-A','p','goal',22)"
 await denied('wrong team player',()=>sql(goal.replace("'p'","'q'")))
 await denied('third team',()=>sql(goal.replace("'2027-A','p'","'2027-C',NULL")))
 await sql(goal)
 ok('default cards',await count('public_cards'),0)
 ok('default stats',await count('public_stats'),0)
 const grant=`INSERT INTO publications VALUES(2027,'2027-A','p','stats','Alias','consent','ref','v1','o',unixepoch()-100,unixepoch()+500,NULL)`
 await denied('missing evidence',()=>sql(grant.replace("'ref'","''")))
 await denied('leader cannot approve publication',()=>sql(grant.replace("'o'","'l'")),/invalid reviewer/)
 await sql(grant)
 ok('unpublished match',await count('public_stats'),0)
 await sql('UPDATE matches SET published=1')
 ok('only public fields',await db.prepare('SELECT * FROM public_stats').first(),{year:2027,team:'Team A',display_name:'Alias',goals:1,assists:0})
 ok('stats do not imply card',await count('public_cards'),0)
 await sql(grant.replace("'stats'","'card'"))
 ok('limited card',await db.prepare('SELECT * FROM public_cards').first(),{year:2027,team:'Team A',display_name:'Alias',jersey:12,position:'F'})
 await sql("UPDATE publications SET revoked_at=unixepoch() WHERE purpose='card'")
 ok('revoked card',await count('public_cards'),0)
 ok('stats independent',await count('public_stats'),1)
 await sql("UPDATE publications SET expires_at=unixepoch()-1 WHERE purpose='stats'")
 ok('expired stats',await count('public_stats'),0)
 await sql('UPDATE tournaments SET published=0')
 ok('unpublish match',await count('public_matches'),0)
 ok('foreign keys',(await db.prepare('PRAGMA foreign_key_check').all()).results,[])
 await sql("WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM n WHERE i<198) INSERT INTO players SELECT 'test'||i,'Synthetic '||i FROM n")
 ok('200 players',await count('players'),200)
 ok('only leader and organizer accounts',await count('users'),2)
 ok('no player data by default',await count('public_cards'),0)
 await sql("INSERT INTO role_assignments VALUES(4,'l',2027,'leader','2027-B')")
 await sql("UPDATE registrations SET roster=0 WHERE team='2027-B'")
 ok('explicit grant B',(await read('B')).length,1)
 await sql("UPDATE tournaments SET phase='archive' WHERE year=2027")
 ok('archive blocks submission',await send('B'),false)
 ok('archive blocks leader roster',await read('A'),[])

 })
 const root=join(dir,'v3','d1','miniflare-D1DatabaseObject')
 const file=readdirSync(root).find(f=>/^[0-9a-f]{64}\.sqlite$/.test(f))
 const local=new DatabaseSync(join(root,file),{readOnly:true})
 try{ok('SQLite integrity on closed emulator file',local.prepare('PRAGMA integrity_check').get().integrity_check,'ok')}finally{local.close()}
 console.log('PASS',n)
} finally {rmSync(dir,{recursive:true,force:true})}
