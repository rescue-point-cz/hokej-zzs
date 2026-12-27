import {connect,migrate} from './local.mjs'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {timingSafeEqual,randomBytes} from 'node:crypto'
import assert from 'node:assert/strict'
import {onRequest} from '../functions/api/[[path]].js'
crypto.subtle.timingSafeEqual=timingSafeEqual
const dir=mkdtempSync(join(tmpdir(),'hokej13c-'))
try{
 migrate(dir)
 await connect(dir,async db=>{
 const token=randomBytes(32).toString('hex')
 const env={HOKEJ_TEST:db,HOKEJ_PROBE_TOKEN:token}
 async function check(path,status,method='GET',auth='',origin='',config=env,body=null){
 const headers={}
 if(auth)headers.Authorization='Bearer '+auth
 if(origin)headers.Origin=origin
 const response=await onRequest({env:config,request:new Request('https://hokej-app-test.habza.cz/api/'+path,{method,headers,body,duplex:'half'})})
 assert.equal(response.status,status)
 assert.match(response.headers.get('Cache-Control'),/no-store/)
 console.log(method,path,status)
 return response.json()
 }
 await check('probe',401,'POST')
 await check('probe',401,'GET','wrong')
 await check('probe',403,'POST',token,'https://example.org')
 await check('status',503,'GET','','',{})
 await check('teams/2027',405,'POST')
 await check('other',404)
 assert.equal((await check('status',200)).verified,false)
 await check('probe',404,'GET',token)
 const origin='https://hokej-app-test.habza.cz'
 await check('probe',400,'POST',token,origin,env,' ')
 await check('probe',400,'POST',token,origin,env,new Uint8Array([0]))
 await check('probe',400,'POST',token,origin,env,new ReadableStream({
  start(c){c.enqueue(new Uint8Array());c.enqueue(new Uint8Array([1]));c.close()}
 }))
 assert.equal((await check('status',200)).verified,false)
 const created=await check('probe',200,'POST',token,origin,env,new Uint8Array(0))
 assert.equal(created.marker,'13c-ok')
 assert.deepEqual(await check('probe',200,'GET',token),created)
 assert.deepEqual(await check('probe',200,'POST',token),created)
 assert.equal((await check('status',200)).verified,true)
 assert.deepEqual(await check('teams/2027',200),{teams:[]})
 console.log((await db.prepare('select audience,count(*) as n from duty_templates group by audience').all()).results)
 })
}finally{rmSync(dir,{recursive:true,force:true})}
