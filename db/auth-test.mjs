import vm from 'node:vm'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {onRequest} from '../functions/api/velin/auth.js'
import {host} from './session.mjs'
export async function testAuth(env,sessions,run){
 const db=env.HOKEJ_TEST
 const sql=(q,...v)=>db.prepare(q).bind(...v)
 let n=0
 async function post(action,fields={},expected=200,user='',origin=host,ip=''){
  const request=new Request(host+'/api/velin/auth',{method:'POST',headers:{origin,cookie:sessions[user]||'','Content-Type':'application/json','CF-Connecting-IP':ip},body:JSON.stringify({action,...fields})})
  const res=await onRequest({request,env})
  assert.match(res.headers.get('Cache-Control'),/no-store/)
  assert.equal(res.status,expected,action+' '+res.status+' expected '+expected)
  n++
  const header=res.headers.get('set-cookie')
  if(header){
   assert.match(header,/^__Host-velin=.*; Secure; HttpOnly; SameSite=Strict; Path=\/; Max-Age=/)
   assert.ok(!header.includes('Domain'))
   if(action==='login'||action==='join')assert.match(header,/Max-Age=1800$/)
   else assert.match(header,/Max-Age=0$/)
  }
  return {...await res.json(),cookie:header?.split(';')[0]}
 }
 const account='admin',ui={name:{value:account}}
 const document={getElementById:id=>ui[id]??={}}
 vm.runInNewContext(readFileSync('Prvni-spravce.html','utf8').split('<script>')[1].split('</script>')[0],{document,crypto,location:{protocol:'file:'},TextEncoder})
 await ui.go.onclick()
 const code=ui.code.value
 for(const field of ['first','second','third']){
  assert.ok(!ui[field].value.includes(code))
  assert.equal(Object.values(await sql(ui[field].value).first())[0],account)
 }
 assert.equal(await sql(ui.third.value).first(),null)
 await post('activate',{account,code},403,'','https://other.invalid')
 await post('login',{account,code},401)
 const {key}=await post('activate',{account,code})
 assert.match(key,/^[a-f0-9]{64}$/)
 await post('activate',{account,code},401)
 await post('login',{account,code:key,role:'admin'},401)
 sessions.admin=(await post('login',{account,code:key})).cookie
 assert.equal((await run('admin')).data.manager,true)
 await post('accounts',{},401)
 await post('accounts',{},403,'rad')
 await post('accounts',{},403,'alice')
 const manage=(a,b,status)=>post(a,b,status,'admin')
 const who={account:'staff'},staff={...who,role:'crew',team:null}
 await manage('invite',{...staff,role:'admin'},400)
 await manage('invite',{...staff,role:'leader',team:'missing'},400)
 await manage('invite',{...staff,team:'A'},400)
 await manage('reset',{account},400)
 const {invite}=await manage('invite',staff,201)
 await manage('invite',{...staff,role:'organizer'},409)
 const activate={...who,code:invite}
 const {key:k}=await post('activate',activate)
 await post('activate',activate,401)
 const login={...who,code:k}
 sessions.pc=(await post('login',login)).cookie
 sessions.phone=(await post('login',login)).cookie
 assert.notEqual(sessions.phone,sessions.pc)
 assert.deepEqual((await run('pc')).data.roles,['crew'])
 await post('invite',staff,403,'pc')
 const accounts=await manage('accounts',{})
 assert.ok(accounts.accounts.every(a=>Object.keys(a).sort().join()==='account,active,locked_until,name,revision,role,state,team,until_at'))
 await post('logout',{},200,'phone')
 assert.equal((await run('phone')).status,401)
 assert.equal((await run('pc')).status,200)
 sessions.phone=(await post('login',login)).cookie
 await post('logoutAll',{},200,'pc')
 for(const u of ['pc','phone'])assert.equal((await run(u)).status,401)
 sessions.pc=(await post('login',login)).cookie
 const reset=await manage('reset',who)
 await post('login',login,401)
 assert.equal((await run('pc')).status,401)
 await sql("UPDATE velin_keys SET until_at=unixepoch()-1 WHERE account='staff'").run()
 await post('activate',{...who,code:reset.invite},401)
 const next=await manage('reset',who)
 const fresh=await post('activate',{...who,code:next.invite})
 login.code=fresh.key
 sessions.pc=(await post('login',login)).cookie
 await manage('disable',who)
 assert.equal((await run('pc')).status,401)
 await post('login',login,401)
 const leader=await manage('invite',{account:'cap',role:'leader',team:'A'},201)
 const cap=await post('activate',{account:'cap',code:leader.invite})
 sessions.cap=(await post('login',{account:'cap',code:cap.key})).cookie
 assert.deepEqual((await run('cap')).data.roles,['leader'])
 for(let i=0;i<21;i++)await post('login',{},i===20?429:401,'',host,'192.0.2.1')
 assert.equal((await sql("SELECT count(*) n FROM audit_log WHERE action LIKE 'auth.%'").first()).n,5)
 ui.recover.checked=true
 await ui.go.onclick()
 assert.equal((await sql(ui.first.value).first()).account,account)
 assert.equal((await run('admin')).status,401)
 await post('login',{account,code:key},401)
 const recovery={account,code:ui.code.value}
 const race=await Promise.all([1,2].map(()=>onRequest({env,request:new Request(host+'/api/velin/auth',{method:'POST',headers:{origin:host,'Content-Type':'application/json'},body:JSON.stringify({action:'activate',...recovery})})})))
 assert.deepEqual(race.map(r=>r.status).sort(),[200,401])
 const recovered=await race.find(r=>r.ok).json()
 sessions.admin=(await post('login',{account,code:recovered.key})).cookie
 assert.equal((await run('admin')).data.manager,true)
 const info=await post('salt',{})
 assert.match(info.salt,/^[0-9a-f]{64}$/)
 const member={account:'marek'},creds={...member,code:'1'.repeat(64)}
 const link=await manage('invite',{...member,role:'leader',team:'B'},201)
 const input={...creds,invite:link.invite}
 const preview={...member,invite:link.invite}
 assert.equal((await post('preview',preview)).team,'Tým B')
 assert.equal((await post('preview',preview)).role,'leader')
 await post('join',input,409,'admin')
 await post('join',{...input,account:'cap'},410)
 await post('join',{...input,role:'admin'},400)
 sessions.marek=(await post('join',input)).cookie
 await post('preview',preview,410)
 assert.deepEqual((await run('marek')).data.roles,['leader'])
 await post('join',input,410)
 await post('join',input,403,'','https://invalid.test')
 for(let i=0;i<8;i++)await post('login',{...member,code:'2'.repeat(64)},401)
 await post('login',creds,401)
 await post('unlock',member,403,'rad')
 await manage('unlock',member)
 await post('login',creds)
 const replacement=await manage('reset',member)
 assert.equal((await run('marek')).status,401)
 await post('login',creds,401)
 await sql("UPDATE velin_keys SET until_at=unixepoch()-1 WHERE account='marek'").run()
 await post('join',{...creds,invite:replacement.invite},410)
 assert.equal((await manage('accounts',{})).accounts.find(a=>a.account==='marek').state,'expired')
 const review={account:'reviewed'}
 const ticket=await manage('invite',{...review,role:'crew',team:null,review:true},201)
 const cr={...review,code:'3'.repeat(64)}
 await post('activate',{...review,code:ticket.invite},401)
 const result=await post('join',{...cr,invite:ticket.invite},202)
 assert.ok(result.waiting&&!result.cookie)
 assert.ok((await post('login',cr,202)).waiting)
 const pending=(await manage('accounts',{})).accounts.find(a=>a.account===review.account)
 assert.equal(pending.state,'review')
 const accept={...review,revision:pending.revision}
 await post('approve',accept,403,'rad')
 await manage('approve',{...review,revision:'old'},409)
 await manage('approve',accept)
 await manage('approve',accept,409)
 await post('login',cr)
 const newer=await manage('reset',review)
 await post('join',{...cr,invite:newer.invite},202)
 await manage('approve',accept,409)
 console.log('PASS optional admin approval, old approval rejected after reset, no premature sessions')
 console.log('PASS invitation, automatic sign-in, expiry, anti-replay, lockout and unlock')
 console.log('PASS admin recovery, concurrent activation, previous sessions revoked')
 console.log('PASS auth',n,'HTTP checks including throttle, revocation, invitations and role boundaries')
}
