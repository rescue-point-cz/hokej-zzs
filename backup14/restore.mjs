// Node 24, trusted authenticated snapshots only, local recovery into a NEW file.
import {DatabaseSync,backup} from 'node:sqlite'
import {readFileSync,openSync,closeSync,unlinkSync} from 'node:fs'
import {basename} from 'node:path'
import {pathToFileURL} from 'node:url'
import {key14} from './worker.mjs'
import assert from 'node:assert/strict'
const q=n=>'"'+n.replaceAll('"','""')+'"'
function value(s){
 if(s==='n')return null
 const v=s.slice(1)
 if(s[0]==='i')return BigInt(v)
 if(s[0]==='b'&&/^(?:[a-f0-9]{2})*$/i.test(v))return Buffer.from(v,'hex')
 if(s[0]==='r'&&Number.isFinite(Number(v)))return Number(v)
 if(s[0]==='t')return v
 throw Error('Unsupported value')
}
export async function recover(file,out,hex){
 const name=basename(file)
 assert.match(name,/^\d{4}-\d\d-\d\d\.v14$/)
 const raw=readFileSync(file)
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:raw.subarray(0,12),additionalData:Buffer.from('velin-test/v1/'+name)},await key14(hex),raw.subarray(12))
 const {format,day,catalog,data,tasks,sequences}=JSON.parse(Buffer.from(plain).toString())
 assert.equal(format,'velin-test-1');assert.equal(day+'.v14',name)
 const db=new DatabaseSync(':memory:',{enableForeignKeyConstraints:false})
 try{
  db.exec('PRAGMA trusted_schema=OFF;BEGIN')
  for(const t of catalog.filter(t=>t.type==='table'))db.exec(t.sql)
  for(const {name,names,rows} of data){
   const insert=db.prepare('INSERT INTO '+q(name)+'('+names.map(q)+') VALUES('+names.map(()=>'?')+')')
   for(const row of rows)insert.run(...JSON.parse(row).map(value))
   assert.equal(db.prepare('SELECT count(*) AS n FROM '+q(name)).get().n,rows.length)
  }
  for(const {name,seq} of sequences){
   assert(data.some(t=>t.name===name))
   db.prepare('DELETE FROM sqlite_sequence WHERE name=?').run(name)
   db.prepare('INSERT INTO sqlite_sequence(name,seq) VALUES (?,?)').run(name,BigInt(seq))
  }
  for(const kind of ['index','view','trigger'])for(const t of catalog.filter(t=>t.type===kind))db.exec(t.sql)
  db.exec('COMMIT;PRAGMA foreign_keys=ON')
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
  assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0)
  assert.equal(db.prepare('SELECT count(*) AS n FROM duties WHERE year=2027').get().n,tasks)
  assert.equal(db.prepare('SELECT count(*) AS n FROM velin_sessions').get().n,0)
  closeSync(openSync(out,'wx',0o600))
  try{await backup(db,out)}catch(e){unlinkSync(out);throw e}
  return {day,tables:data.length,tasks}
 }finally{db.close()}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 try{console.log(await recover(process.argv[2],process.argv[3],readFileSync(0,'utf8').trim()))}
 catch{console.error('Obnova selhala. Ověř soubor, datum, klíč a nepoužitou cestu výstupu.');process.exitCode=1}
}
