import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,writeFileSync,rmSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import worker,{nightly} from './worker.mjs'
import {recover} from './restore.mjs'
const tmp=mkdtempSync(tmpdir()+'/velin14-')
try{
 // Run the existing isolated rehearsal and retain its in-memory database for this process.
 const src=(await import('node:fs')).readFileSync(new URL('../tests/velin-07i.mjs',import.meta.url),'utf8')
 const script=src.replaceAll("from '../","from '"+new URL('../',import.meta.url).href)
 const {sql}=await import('data:text/javascript;base64,'+Buffer.from(script+'\nexport {sql}').toString('base64'))
 sql.exec("CREATE TABLE sample(i INTEGER, r REAL,b BLOB,t TEXT,n TEXT);INSERT INTO sample VALUES(9223372036854775807,0.125,x'0100FE','Čas · 🏒',NULL)")
 sql.exec("ALTER TABLE velin_keys ADD COLUMN invite TEXT; ALTER TABLE velin_keys ADD COLUMN until_at INTEGER; UPDATE velin_keys SET invite='demo',until_at=123")
 sql.exec("CREATE TABLE counter(id INTEGER PRIMARY KEY AUTOINCREMENT);INSERT INTO counter VALUES(75);DELETE FROM counter")
 sql.exec('CREATE TABLE _cf_private(hidden TEXT)')
 const db={prepare(q){
  if(q.includes('pragma_table_xinfo')){
   const columns=sql.prepare(q).all()
   assert(!columns.some(c=>c.tbl.startsWith('_cf_')||c.tbl.startsWith('sqlite_')))
  }
  assert.match(q,/^SELECT /)
  return {all:()=>({success:true,results:sql.prepare(q).all()})}
 },batch:xs=>xs.map(x=>x.all())}
 const bucket=new Map()
 const env={TARGET:'hokej-zzs-test',HOKEJ_TEST:db,BACKUP_KEY:Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('hex'),ARCHIVE:{
  head:k=>bucket.get(k),put:async(k,b,o)=>{
   assert.equal(o.onlyIf.get('If-None-Match'),'*');assert(!bucket.has(k))
   assert.deepEqual(o.sha256,await crypto.subtle.digest('SHA-256',b))
   const obj={size:b.length,etag:'demo',customMetadata:o.customMetadata,b}
   bucket.set(k,obj);return obj
  }
 }}
 const now=Date.parse('2026-12-31T02:15Z')
 const denied={prepare(q){
  if(q.includes('pragma_table_xinfo'))throw Error('not authorized: private details')
  return db.prepare(q)
 }}
 await assert.rejects(worker.scheduled({scheduledTime:now},{...env,HOKEJ_TEST:denied}),
  {message:'Velin TEST 14a.2d D1_COLUMNS DENIED'})
 assert.equal(bucket.size,0)
 assert.equal(await nightly(env,now),'stored')
 sql.exec('DROP TABLE _cf_private')
 assert.equal(await nightly(env,now+9000000),'exists')
 assert.equal(await nightly(env,now+86400000),'stored')
 assert.equal(bucket.size,2)
 await assert.rejects(nightly({...env,TARGET:'prod'},now))
 await assert.rejects(nightly({...env,BACKUP_KEY:''},now))
 const file=tmp+'/2026-12-31.v14',out=tmp+'/new.sqlite'
 const b=bucket.get('velin-test/v1/2026-12-31.v14').b
 writeFileSync(file,b)
 await assert.rejects(recover(file,out,'00'.repeat(32)))
 const broken=b.slice();broken[24]^=1
 writeFileSync(file,broken)
 await assert.rejects(recover(file,out,env.BACKUP_KEY));assert(!existsSync(out))
 writeFileSync(file,b)
 console.log(await recover(file,out,env.BACKUP_KEY),b.length)
 await assert.rejects(recover(file,out,env.BACKUP_KEY))
 const copy=new DatabaseSync(out,{readOnly:true})
 const rows=(d,q)=>{const stmt=d.prepare(q);stmt.setReadBigInts(true);return stmt.all()}
 assert.equal(copy.prepare('SELECT seq FROM sqlite_sequence WHERE name=?').get('counter').seq,75)
 assert.equal(copy.prepare('SELECT count(*) AS n FROM velin_keys WHERE invite IS NOT NULL OR until_at IS NOT NULL').get().n,0)
 sql.exec('UPDATE velin_keys SET invite=NULL,until_at=NULL')
 const objects="SELECT type,name,sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type,name"
 assert.deepEqual(rows(sql,objects),rows(copy,objects))
 for(const t of rows(sql,objects).filter(t=>t.type==='table'&&t.name!=='velin_sessions')){
  const q='SELECT * FROM "'+t.name+'"'
  assert.deepEqual(rows(copy,q),rows(sql,q))
 }
 console.log('Schema and rows match, sessions empty. Retry, rollover, corruption, keys, target and overwrite checks passed.')
 copy.close();sql.close()
}finally{rmSync(tmp,{recursive:true,force:true})}
