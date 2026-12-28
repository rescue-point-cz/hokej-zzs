// Run from db via node sync-test.mjs --edition. Isolated local D1 only.
import assert from 'node:assert/strict'
import {onRequest} from '../functions/api/velin/auth.js'
import {host} from './session.mjs'
export async function checkEdition(env,sessions,run){
 const db=env.HOKEJ_TEST
 const sql=s=>db.prepare(s).run()
 const rename=async(user,account,name,previous=null)=>{
  const request=new Request(host+'/api/velin/auth',{method:'POST',
   headers:{origin:host,cookie:sessions[user],'Content-Type':'application/json'},
   body:JSON.stringify({action:'rename',account,name,previous})})
  return (await onRequest({request,env})).status
 }
 assert.equal(await rename('rad','rad','Radek'),403)
 await sql("UPDATE role_assignments SET role='admin' WHERE account='rad'")
 assert.equal(await rename('rad','rad','Radek'),200)
 assert.equal(await rename('rad','sport','  Petr Černý  '),200)
 assert.equal(await rename('rad','sport','Starší změna'),409)
 assert.equal(await rename('sport','sport','Petr'),403)
 assert.equal(await rename('rad','sport','   '),400)
 assert.equal(await rename('rad','sport','x'.repeat(61)),400)
 assert.equal((await run('sport')).data.name,'Petr Černý')
 assert.equal((await run('sport')).data.account,'sport')
 assert.equal((await run('rad')).data.name,'Radek')
 assert.equal(await rename('rad','sport','Petr','Petr Černý'),200)
 assert.deepEqual((await run('sport')).data.people,[])
 assert.equal((await run('rad')).data.people.find(p=>p.id==='sport').name,'Petr')
 const post=async(user,body,status=200)=>assert.equal((await run(user,JSON.stringify(body))).status,status)
 await post('rad',{action:'initialize'})
 const {id}=(await run('rad')).data.items.find(x=>x.audience==='crew')
 const mine=async()=>(await run('sport')).data.items[0]
 const assign={action:'assign',id,account:'sport',group:'Zázemí'}
 await post('rad',{...assign,version:1})
 await post('sport',{id,version:2,action:'accepted'})
 await post('rad',{...assign,version:3,group:'Rozpočet'})
 assert.equal((await mine()).state,'accepted')
 assert.equal((await mine()).workgroup,'Rozpočet')
 await post('sport',{id,version:4,action:'submitted'})
 const back={action:'returned',id,version:5,reason:'Oprav částku.'}
 await post('sport',back,403)
 await post('rad',{...back,reason:'a'.repeat(401)},400)
 await post('rad',back)
 await post('rad',back,409)
 assert.equal((await mine()).return_reason,back.reason)
 assert.ok((await run('alice')).data.items.every(x=>x.id!==id&&!x.return_reason&&!x.workgroup))
 await post('sport',{action:'accepted',id,version:6})
 assert.equal((await mine()).return_reason,back.reason)
 await post('sport',{action:'submitted',id,version:7})
 assert.equal((await mine()).return_reason,null)
 await post('rad',{...back,version:8})
 await post('rad',{...assign,account:null,version:9})
 assert.equal((await run('rad')).data.items.find(d=>d.id===id).return_reason,null)
 assert.deepEqual((await run('sport')).data.items,[])
 assert.deepEqual((await db.prepare("PRAGMA foreign_key_check").all()).results,[])
 console.log('PASS 13e names, roles, group change, return, conflict, privacy, reassign')
}
